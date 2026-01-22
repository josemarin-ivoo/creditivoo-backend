import {
  DiditKycService,
  CreateSessionRequest,
  IdVerificationRequest,
  FaceMatchRequest,
} from "@lib/integrations/didit";
import { KycRepository } from "./kyc.repository";
import { S3KycService } from "@lib/services/s3-kyc.service";
import prisma from "../../prisma/client";
import axios from "axios";
import moment from "moment-timezone";

const diditService = new DiditKycService();

export type KycErrorType =
  | "already_verified"
  | "pending_verification"
  | "in_review"
  | "declined"
  | "user_not_found"
  | "unknown_error";

export interface CreateKycSessionResult {
  success: boolean;
  message: string;
  sessionId?: string;
  verificationUrl?: string;
  sessionToken?: string;
  sessionNumber?: number;
  status?: string;
  kyc_error_type?: KycErrorType;
}

export interface KycStatusResult {
  success: boolean;
  message: string;
  isVerified: boolean;
  status: string;
  decision?: string;
  decisionReason?: string;
}

export class KycService {
  /**
   * Create a new KYC verification session
   */
  static async createKycSession(
    userId: number,
    email?: string,
    phone?: string,
    tenantId?: number | null,
    branchId?: number | null
  ): Promise<CreateKycSessionResult> {
    try {
      // Verify user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return {
          success: false,
          message: "User not found",
          kyc_error_type: "user_not_found",
        };
      }

      // Check if user already has a KYC verification
      const existingKyc = await KycRepository.getKycByUserId(userId);

      if (existingKyc) {
        // Check if already verified
        if (existingKyc.isVerified) {
          return {
            success: false,
            message: "Su cuenta ya ha sido verificada",
            kyc_error_type: "already_verified",
          };
        }

        // Check if verification is in progress
        const status = existingKyc.status?.toUpperCase() || "";
        if (status === "PENDING" || status === "IN_PROGRESS") {
          return {
            success: false,
            message: "Ya existe una verificación en progreso",
            kyc_error_type: "pending_verification",
            sessionId: existingKyc.verificationId || undefined,
            verificationUrl: (existingKyc.metadata as any)?.url,
            status: existingKyc.status || undefined,
          };
        }

        if (status === "IN_REVIEW") {
          return {
            success: false,
            message: "Tu verificación está en revisión",
            kyc_error_type: "in_review",
            sessionId: existingKyc.verificationId || undefined,
            verificationUrl: (existingKyc.metadata as any)?.url,
            status: existingKyc.status || undefined,
          };
        }

        // If declined, allow creating a new session (delete old one will happen below)
      }

      // Prepare contact details
      const contactDetails: any = {};
      if (email || user.email) {
        contactDetails.email = email || user.email;
      }
      if (phone || user.phone) {
        contactDetails.phone = phone || user.phone;
      }

      // Get workflow ID from environment or use default
      const workflowId = process.env.DIDIT_WORKFLOW_ID || "default";

      // Prepare callback URL if configured
      const callbackUrl = process.env.DIDIT_WEBHOOK_URL;

      // Create session request
      const sessionRequest: CreateSessionRequest = {
        workflow_id: workflowId,
        vendor_data: userId.toString(),
        contact_details:
          Object.keys(contactDetails).length > 0 ? contactDetails : undefined,
        ...(callbackUrl && { callback: callbackUrl }),
      };

      // Create session with Didit
      const diditResponse = await diditService.createSession(sessionRequest);

      // Save KYC verification record
      if (existingKyc) {
        // Delete old record and create new one (since verificationId is unique and userId is unique)
        await prisma.kycVerification.delete({
          where: { userId },
        });
      }

      // Create new record
      await KycRepository.createKycVerification(
        userId,
        diditResponse.session_id,
        tenantId,
        branchId,
        {
          url: diditResponse.url,
          session_token: diditResponse.session_token,
          session_number: diditResponse.session_number,
          workflow_id: diditResponse.workflow_id,
          status: diditResponse.status,
        }
      );

      return {
        success: true,
        message: "KYC verification session created successfully",
        sessionId: diditResponse.session_id,
        verificationUrl: diditResponse.url,
        sessionToken: diditResponse.session_token,
        sessionNumber: diditResponse.session_number,
        status: diditResponse.status,
      };
    } catch (error: any) {
      console.error("Error creating KYC session:", error);

      // Check if it's a Didit API error
      if (
        error.message?.includes("already") ||
        error.message?.includes("exist")
      ) {
        return {
          success: false,
          message: error.message || "Error al crear la sesión",
          kyc_error_type: "pending_verification",
        };
      }

      return {
        success: false,
        message: error.message || "Error desconocido al crear la sesión",
        kyc_error_type: "unknown_error",
      };
    }
  }

  /**
   * Check KYC verification status
   */
  static async checkKycStatus(userId: number): Promise<KycStatusResult> {
    try {
      // Get KYC verification record
      const kycRecord = await KycRepository.getKycByUserId(userId);

      if (!kycRecord) {
        return {
          success: false,
          message: "No KYC verification found for this user",
          isVerified: false,
          status: "NOT_STARTED",
        };
      }

      // If already verified, return cached status
      if (kycRecord.isVerified) {
        return {
          success: true,
          message: "User is KYC verified",
          isVerified: true,
          status: kycRecord.status || "APPROVED",
          decision: (kycRecord.verificationData as any)?.decision,
          decisionReason: (kycRecord.verificationData as any)?.decision_reason,
        };
      }

      // Fetch latest status from Didit
      try {
        if (!kycRecord.verificationId) {
          // No verification ID means no session was created (using standalone API)
          return {
            success: true,
            message: "KYC status retrieved from cache",
            isVerified: kycRecord.isVerified,
            status: kycRecord.status || "PENDING",
            decision: (kycRecord.verificationData as any)?.decision,
            decisionReason: (kycRecord.verificationData as any)
              ?.decision_reason,
          };
        }

        const diditResponse = await diditService.getSessionDecision(
          kycRecord.verificationId
        );
        console.log("🔍 [CHECK_KYC_STATUS] Didit response:", diditResponse);

        // Update local record with latest status
        const isVerified =
          diditResponse.decision === "APPROVED" ||
          diditResponse.status === "APPROVED";
        await KycRepository.updateKycStatus(
          kycRecord.verificationId,
          diditResponse.status,
          isVerified,
          {
            decision: diditResponse.decision,
            decision_reason: diditResponse.decision_reason,
            ...diditResponse,
          }
        );

        return {
          success: true,
          message: "KYC status retrieved successfully",
          isVerified,
          status: diditResponse.status,
          decision: diditResponse.decision,
          decisionReason: diditResponse.decision_reason,
        };
      } catch (diditError: any) {
        // If Didit API fails, return cached status
        console.error("Error fetching from Didit:", diditError);
        return {
          success: true,
          message: "KYC status retrieved from cache",
          isVerified: kycRecord.isVerified,
          status: kycRecord.status || "PENDING",
          decision: (kycRecord.verificationData as any)?.decision,
          decisionReason: (kycRecord.verificationData as any)?.decision_reason,
        };
      }
    } catch (error: any) {
      console.error("Error checking KYC status:", error);
      throw new Error(
        `Failed to check KYC status: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Process webhook from Didit
   * Updates KYC verification status and user status when verified
   * Based on Didit's official documentation: https://docs.didit.me/reference/webhooks
   */
  static async processWebhook(
    rawBody: string,
    payload: any,
    signature: string,
    timestamp: string
  ): Promise<void> {
    console.log("🔄 [PROCESS] Starting webhook processing...");

    try {
      // Always verify webhook signature and timestamp
      console.log("🔐 [PROCESS] Verifying signature...");
      const isValid = diditService.verifyWebhookSignature(
        rawBody,
        signature,
        timestamp
      );
      if (!isValid) {
        console.error("❌ [PROCESS] Signature verification failed");
        throw new Error("Invalid webhook signature or stale timestamp");
      }
      console.log("✅ [PROCESS] Signature verified successfully");

      const sessionId = payload.session_id;
      console.log("🔍 [PROCESS] Looking up KYC record:", {
        session_id: sessionId,
        has_session_id: !!sessionId,
      });

      if (!sessionId) {
        console.error("❌ [PROCESS] Missing session_id in payload");
        throw new Error("Missing session_id in webhook payload");
      }

      // Find KYC record by verification ID
      console.log("📊 [PROCESS] Querying database for KYC record...");
      const kycRecord = await KycRepository.getKycByVerificationId(sessionId);
      if (!kycRecord) {
        console.warn("⚠️ [PROCESS] KYC record not found", {
          session_id: sessionId,
          searched_verification_id: sessionId,
        });
        return;
      }

      console.log("✅ [PROCESS] KYC record found:", {
        kyc_id: kycRecord.id,
        user_id: kycRecord.userId,
        current_status: kycRecord.status,
        current_is_verified: kycRecord.isVerified,
        created_at: kycRecord.createdAt,
        updated_at: kycRecord.updatedAt,
      });

      // Map Didit status to our internal status
      // According to Didit docs: https://docs.didit.me/reference/webhooks
      // Status can be: "Not Started", "In Progress", "In Review", "Approved", "Declined", "Abandoned"
      const diditStatus = payload.status || "UNKNOWN";
      const webhookType = payload.webhook_type || "status.updated";

      console.log("📋 [PROCESS] Extracting payload data:", {
        didit_status: diditStatus,
        webhook_type: webhookType,
        has_decision: !!payload.decision,
        vendor_data: payload.vendor_data,
        workflow_id: payload.workflow_id,
      });

      // decision is an object when status is "Approved" or "Declined"
      const decisionObject = payload.decision || null;
      const decisionStatus = decisionObject?.status || null;

      if (decisionObject) {
        console.log("📄 [PROCESS] Decision object found:", {
          decision_status: decisionStatus,
          has_id_verification: !!decisionObject.id_verification,
          has_reviews: !!decisionObject.reviews,
          reviews_count: decisionObject.reviews?.length || 0,
        });
      }

      // Determine internal status based on Didit response
      let internalStatus = "PENDING";
      if (diditStatus === "Approved") {
        internalStatus = "APPROVED";
      } else if (diditStatus === "Declined") {
        internalStatus = "REJECTED";
      } else if (diditStatus === "In Review") {
        internalStatus = "MANUAL_REVIEW";
      } else if (diditStatus === "In Progress") {
        internalStatus = "IN_PROGRESS";
      } else if (diditStatus === "Abandoned") {
        internalStatus = "ABANDONED";
      } else if (diditStatus === "Not Started") {
        internalStatus = "NOT_STARTED";
      }

      console.log("🔄 [PROCESS] Status mapping:", {
        didit_status: diditStatus,
        internal_status: internalStatus,
        previous_status: kycRecord.status,
        status_changed: kycRecord.status !== internalStatus,
      });

      // Determine if verified based on status
      // Only "Approved" status means verified
      const isVerified = diditStatus === "Approved";

      console.log("✅ [PROCESS] Verification status:", {
        is_verified: isVerified,
        previous_is_verified: kycRecord.isVerified,
        verification_changed: kycRecord.isVerified !== isVerified,
      });

      // Update KYC record with full decision object if available
      const verificationData: any = {
        didit_status: diditStatus,
        webhook_type: webhookType,
        vendor_data: payload.vendor_data,
        workflow_id: payload.workflow_id,
        timestamp: payload.timestamp || payload.created_at,
        ...payload,
      };

      // Include full decision object if present (contains detailed verification results)
      if (decisionObject) {
        verificationData.decision = decisionObject;
        verificationData.decision_status = decisionStatus;
      }

      console.log("💾 [PROCESS] Updating KYC record in database...");
      console.log("📝 [PROCESS] Update data:", {
        verification_id: sessionId,
        new_status: internalStatus,
        new_is_verified: isVerified,
        verification_data_keys: Object.keys(verificationData),
        has_metadata: !!payload.metadata,
      });

      const updatedKyc = await KycRepository.updateKycStatus(
        sessionId,
        internalStatus,
        isVerified,
        verificationData,
        payload.metadata
      );

      console.log("✅ [PROCESS] KYC record updated:", {
        kyc_id: updatedKyc.id,
        new_status: updatedKyc.status,
        new_is_verified: updatedKyc.isVerified,
        verified_at: updatedKyc.verifiedAt,
        updated_at: updatedKyc.updatedAt,
      });

      // If verification is approved, update user status
      if (isVerified && kycRecord.userId) {
        try {
          // Update user status to REGISTERED if it was DRAFT
          const user = await prisma.user.findUnique({
            where: { id: kycRecord.userId },
          });

          if (user && user.status === "DRAFT") {
            await prisma.user.update({
              where: { id: kycRecord.userId },
              data: {
                status: "REGISTERED",
              },
            });
            console.log(
              `User ${kycRecord.userId} status updated to REGISTERED after KYC approval`
            );
          }
        } catch (userUpdateError: any) {
          console.error(
            `Error updating user status: ${userUpdateError.message}`
          );
          // Don't throw - webhook processing should continue even if user update fails
        }
      }

      console.log(
        `KYC webhook processed: session_id=${sessionId}, webhook_type=${webhookType}, didit_status=${diditStatus}, internal_status=${internalStatus}, verified=${isVerified}, user_id=${kycRecord.userId}`
      );
    } catch (error: any) {
      console.error("Error processing KYC webhook:", error);
      throw new Error(
        `Failed to process webhook: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Verify KYC documents with Didit (synchronous)
   * Uses ID Verification and Face Match Standalone APIs
   */
  static async verifyKycDocuments(userId: number): Promise<{
    success: boolean;
    message: string;
    isVerified: boolean;
    idVerificationResult?: any;
    faceMatchResult?: any;
    status?: string;
  }> {
    try {
      // Use transaction to prevent race conditions (atomic check and update)
      // We only use transaction for the initial check and status update, not for the entire process
      // (because Didit API calls can take 30-60 seconds, and we don't want to hold a transaction that long)
      const kyc = await prisma.$transaction(async (tx: any) => {
        // Get KYC record - transaction ensures atomic read
        const kycRecord = await tx.kycVerification.findUnique({
          where: { userId },
        });

        if (!kycRecord) {
          throw new Error(
            "KYC verification record not found. Please upload documents first."
          );
        }

        // Validate that all documents are uploaded
        if (
          !kycRecord.documentFrontS3Key ||
          !kycRecord.documentBackS3Key ||
          !kycRecord.selfieS3Key
        ) {
          throw new Error(
            "Missing documents. Please upload document front, document back, and selfie."
          );
        }

        if (kycRecord.uploadStatus !== "complete") {
          throw new Error(
            "Not all documents have been uploaded. Upload status: " +
              kycRecord.uploadStatus
          );
        }

        // Check if already verified
        if (kycRecord.isVerified) {
          return {
            kyc: kycRecord,
            shouldReturn: true,
            result: {
              success: true,
              message: "KYC already verified",
              isVerified: true,
              idVerificationResult: kycRecord.idVerificationResult as any,
              faceMatchResult: kycRecord.faceMatchResult as any,
              status: kycRecord.status || "APPROVED",
            },
          };
        }

        // Check if verification is already in progress (prevent duplicate submissions)
        // This check is now atomic within the transaction
        const hasBeenSentToDidit = !!(
          kycRecord.idVerificationId || kycRecord.faceMatchId
        );
        if (hasBeenSentToDidit) {
          console.warn(
            `[KYC_VERIFY] ⚠️ Verification already in progress for user ${userId}`,
            {
              idVerificationId: kycRecord.idVerificationId,
              faceMatchId: kycRecord.faceMatchId,
              status: kycRecord.status,
            }
          );

          return {
            kyc: kycRecord,
            shouldReturn: true,
            result: {
              success: true,
              message:
                "Verification already in progress. Please wait for the current verification to complete.",
              isVerified: false,
              idVerificationResult: kycRecord.idVerificationResult as any,
              faceMatchResult: kycRecord.faceMatchResult as any,
              status: kycRecord.status || "PENDING",
            },
          };
        }

        // Mark as "in progress" by setting status BEFORE sending to Didit
        // This prevents other concurrent requests from starting verification
        await tx.kycVerification.update({
          where: { userId },
          data: {
            status: "IN_PROGRESS",
            updatedAt: new Date(),
          },
        });

        console.log(
          `[KYC_VERIFY] Starting verification for user ${userId} (status set to IN_PROGRESS)`
        );

        return {
          kyc: kycRecord,
          shouldReturn: false,
        };
      });

      // If transaction returned early (already verified or in progress), return the result
      if (kyc.shouldReturn) {
        return kyc.result!;
      }

      // Continue with verification outside of transaction (Didit API calls can take 30-60 seconds)
      const kycRecord = kyc.kyc;

      // Download images from S3 as Buffers
      const documentFrontBuffer = await S3KycService.getFileAsBuffer(
        kycRecord.documentFrontS3Key!
      );
      const documentBackBuffer = await S3KycService.getFileAsBuffer(
        kycRecord.documentBackS3Key!
      );
      const selfieBuffer = await S3KycService.getFileAsBuffer(
        kycRecord.selfieS3Key!
      );

      // Get mimetypes from S3 keys
      const documentFrontMimetype = S3KycService.getMimetypeFromKey(
        kycRecord.documentFrontS3Key!
      );
      const documentBackMimetype = S3KycService.getMimetypeFromKey(
        kycRecord.documentBackS3Key!
      );
      const selfieMimetype = S3KycService.getMimetypeFromKey(
        kycRecord.selfieS3Key!
      );

      console.log(`[KYC_VERIFY] Images downloaded from S3`);

      // Step 1: ID Verification
      console.log(`[KYC_VERIFY] Calling Didit ID Verification API...`);
      const idVerificationRequest: IdVerificationRequest = {
        front_image: documentFrontBuffer,
        back_image: documentBackBuffer,
        front_image_mimetype: documentFrontMimetype,
        back_image_mimetype: documentBackMimetype,
      };

      let idVerificationResult;
      try {
        idVerificationResult = await diditService.verifyIdDocument(
          idVerificationRequest
        );
        console.log(`[KYC_VERIFY] ✅ ID Verification API call successful:`, {
          request_id: idVerificationResult.request_id,
          status: idVerificationResult.id_verification?.status,
          full_result: JSON.stringify(idVerificationResult, null, 2),
        });
      } catch (error: any) {
        console.error(`[KYC_VERIFY] ❌ ID Verification API call failed:`, {
          error_message: error.message,
          error_stack: error.stack,
          user_id: userId,
        });
        throw error; // Re-throw to be caught by outer try-catch
      }

      // Check if ID verification was successful
      const idVerificationStatus = idVerificationResult.id_verification?.status;
      console.log(`[KYC_VERIFY] ID Verification status check:`, {
        status: idVerificationStatus,
        is_approved: idVerificationStatus === "Approved",
        full_id_verification: JSON.stringify(
          idVerificationResult.id_verification,
          null,
          2
        ),
      });

      if (idVerificationStatus !== "Approved") {
        console.warn(`[KYC_VERIFY] ⚠️ ID Verification NOT approved:`, {
          status: idVerificationStatus,
          request_id: idVerificationResult.request_id,
          id_verification_details: idVerificationResult.id_verification,
          full_response: JSON.stringify(idVerificationResult, null, 2),
        });

        // Update record with ID verification result
        await KycRepository.updateKycVerificationResults(userId, {
          idVerificationResult,
          idVerificationId: idVerificationResult.request_id,
          status: idVerificationStatus || "DECLINED",
          isVerified: false,
        });

        return {
          success: false,
          message: `Document verification failed. Status: ${idVerificationStatus || "DECLINED"}`,
          isVerified: false,
          idVerificationResult,
          status: idVerificationStatus || "DECLINED",
        };
      }

      // Extract portrait image from document (face image)
      // Didit returns portrait_image as either a URL or base64 string
      const portraitImage =
        idVerificationResult.id_verification?.portrait_image;
      if (!portraitImage) {
        throw new Error(
          "Portrait image not extracted from document. Please ensure the document image is clear."
        );
      }

      console.log(`[KYC_VERIFY] Portrait image format check:`, {
        is_url:
          portraitImage.startsWith("http://") ||
          portraitImage.startsWith("https://"),
        length: portraitImage.length,
        preview: portraitImage.substring(0, 100),
      });

      // Convert portrait image to Buffer (handle both URL and base64)
      let documentFaceImageBuffer: Buffer;
      try {
        // Check if portrait_image is a URL or base64
        if (
          portraitImage.startsWith("http://") ||
          portraitImage.startsWith("https://")
        ) {
          // It's a URL - download it
          console.log(
            `[KYC_VERIFY] Downloading portrait image from URL: ${portraitImage.substring(0, 100)}...`
          );
          const imageResponse = await axios.get(portraitImage, {
            responseType: "arraybuffer",
            timeout: 30000, // 30 seconds timeout
          });
          documentFaceImageBuffer = Buffer.from(imageResponse.data);
          console.log(
            `[KYC_VERIFY] ✅ Portrait image downloaded successfully (${documentFaceImageBuffer.length} bytes)`
          );
        } else {
          // It's base64 - convert directly
          console.log(`[KYC_VERIFY] Converting portrait image from base64...`);
          documentFaceImageBuffer = Buffer.from(portraitImage, "base64");
          console.log(
            `[KYC_VERIFY] ✅ Portrait image converted from base64 (${documentFaceImageBuffer.length} bytes)`
          );
        }
      } catch (error: any) {
        console.error(`[KYC_VERIFY] ❌ Error processing portrait image:`, {
          error_message: error.message,
          error_stack: error.stack,
          portrait_image_type: portraitImage.startsWith("http")
            ? "URL"
            : "base64",
          portrait_image_preview: portraitImage.substring(0, 200),
        });
        throw new Error(
          `Unable to process portrait image from Didit. ${error.message || "Unknown error"}`
        );
      }

      // Step 2: Face Match
      console.log(`[KYC_VERIFY] Calling Didit Face Match API...`);
      const faceMatchRequest: FaceMatchRequest = {
        reference_image: documentFaceImageBuffer, // Face extracted from document (as Buffer)
        probe_image: selfieBuffer, // User's selfie (as Buffer)
        reference_image_mimetype: "image/jpeg", // Face image from Didit is typically JPEG
        probe_image_mimetype: selfieMimetype,
      };

      let faceMatchResult;
      try {
        faceMatchResult = await diditService.matchFaces(faceMatchRequest);
        console.log(`[KYC_VERIFY] ✅ Face Match API call successful:`, {
          request_id: faceMatchResult.request_id,
          status: faceMatchResult.face_match?.status,
          score: faceMatchResult.face_match?.score,
          full_result: JSON.stringify(faceMatchResult, null, 2),
        });
      } catch (error: any) {
        console.error(`[KYC_VERIFY] ❌ Face Match API call failed:`, {
          error_message: error.message,
          error_stack: error.stack,
          user_id: userId,
        });
        throw error; // Re-throw to be caught by outer try-catch
      }

      // Determine final verification status
      // Both ID verification and face match must be successful
      const faceMatchStatus = faceMatchResult.face_match?.status;
      const faceMatchScore = faceMatchResult.face_match?.score || 0;

      console.log(`[KYC_VERIFY] Face Match status check:`, {
        status: faceMatchStatus,
        score: faceMatchScore,
        is_approved: faceMatchStatus === "Approved",
        score_meets_threshold: faceMatchScore >= 70,
        full_face_match: JSON.stringify(faceMatchResult.face_match, null, 2),
      });

      // ID verification must be "Approved" and Face Match must be "Approved" with score >= 70
      const isVerified =
        idVerificationStatus === "Approved" &&
        faceMatchStatus === "Approved" &&
        faceMatchScore >= 70;

      const finalStatus = isVerified ? "APPROVED" : "DECLINED";

      console.log(`[KYC_VERIFY] Final verification decision:`, {
        is_verified: isVerified,
        final_status: finalStatus,
        id_verification_status: idVerificationStatus,
        face_match_status: faceMatchStatus,
        face_match_score: faceMatchScore,
        decision_reason: !isVerified
          ? {
              id_verification_approved: idVerificationStatus === "Approved",
              face_match_approved: faceMatchStatus === "Approved",
              face_match_score_ok: faceMatchScore >= 70,
            }
          : "All checks passed",
      });

      // Update record with both results
      await KycRepository.updateKycVerificationResults(userId, {
        idVerificationResult,
        faceMatchResult,
        idVerificationId: idVerificationResult.request_id,
        faceMatchId: faceMatchResult.request_id,
        isVerified,
        status: finalStatus,
        verificationData: {
          idVerification: idVerificationResult,
          faceMatch: faceMatchResult,
          verifiedAt: new Date().toISOString(),
        },
      });

      console.log(
        `[KYC_VERIFY] Verification completed. Status: ${finalStatus}, Verified: ${isVerified}`
      );

      // If verification is successful, extract and update user information
      if (isVerified && idVerificationResult?.id_verification) {
        const idVerification = idVerificationResult.id_verification;
        const documentNumber = idVerification.document_number;
        const firstName = idVerification.first_name;
        const lastName = idVerification.last_name;
        const dateOfBirth = idVerification.date_of_birth; // Format: "1995-02-15" (YYYY-MM-DD)
        const gender = idVerification.gender; // Format: "M" or "F"

        console.log(
          `[KYC_VERIFY] Extracting user information from verification:`,
          {
            documentNumber,
            firstName,
            lastName,
            dateOfBirth,
            gender,
            userId,
          }
        );

        // Prepare update data
        const updateData: any = {};

        // Extract and validate document number
        if (documentNumber) {
          // Check if another user already has this document number
          const existingUserWithDocument = await prisma.user.findFirst({
            where: {
              document: documentNumber,
              id: {
                not: userId, // Exclude current user
              },
            },
            select: {
              id: true,
              email: true,
            },
          });

          if (existingUserWithDocument) {
            console.error(
              `[KYC_VERIFY] Document number already exists for another user:`,
              {
                documentNumber,
                existingUserId: existingUserWithDocument.id,
                existingUserEmail: existingUserWithDocument.email,
                currentUserId: userId,
              }
            );

            throw new Error(
              `El número de documento ${documentNumber} ya está registrado por otro usuario. Por favor, contacta al soporte si crees que esto es un error.`
            );
          }

          updateData.document = documentNumber;
        }

        // Extract and update name (first_name)
        if (firstName) {
          updateData.name = firstName;
        }

        // Extract and update lastname (last_name)
        if (lastName) {
          updateData.lastname = lastName;
        }

        // Extract and update date of birth
        if (dateOfBirth) {
          try {
            // Parse date from "YYYY-MM-DD" format and set to Venezuela timezone (America/Caracas)
            // This ensures the date is stored correctly in the database
            const dobDate = moment
              .tz(dateOfBirth, "YYYY-MM-DD", "America/Caracas")
              .toDate();

            if (!isNaN(dobDate.getTime())) {
              updateData.dob = dobDate;
              console.log(
                `[KYC_VERIFY] Date of birth parsed and set to Venezuela timezone:`,
                {
                  original: dateOfBirth,
                  parsed: dobDate.toISOString(),
                  timezone: "America/Caracas",
                }
              );
            } else {
              console.warn(
                `[KYC_VERIFY] Invalid date_of_birth format: ${dateOfBirth}`
              );
            }
          } catch (dateError: any) {
            console.error(`[KYC_VERIFY] Error parsing date_of_birth:`, {
              dateOfBirth,
              error: dateError.message,
            });
          }
        }

        // Extract and update gender
        if (gender) {
          // Map Didit gender format to our format
          // Didit returns "M" or "F", we store as string
          // Could also map to "male", "female", "other" if needed
          const genderMap: Record<string, string> = {
            M: "male",
            F: "female",
            MALE: "male",
            FEMALE: "female",
          };

          const normalizedGender = genderMap[gender.toUpperCase()] || gender;
          updateData.gender = normalizedGender;
        }

        // Update user with extracted information
        if (Object.keys(updateData).length > 0) {
          try {
            await prisma.user.update({
              where: { id: userId },
              data: updateData,
            });

            console.log(
              `[KYC_VERIFY] ✅ User information updated successfully:`,
              {
                userId,
                updatedFields: Object.keys(updateData),
                documentNumber: updateData.document,
                name: updateData.name,
                lastname: updateData.lastname,
                dob: updateData.dob,
                gender: updateData.gender,
              }
            );
          } catch (updateError: any) {
            console.error(`[KYC_VERIFY] ❌ Error updating user information:`, {
              userId,
              updateData,
              error: updateError.message,
            });
            // Don't throw - verification was successful, user update is secondary
            // But log the error for investigation
          }
        } else {
          console.warn(
            `[KYC_VERIFY] ⚠️ No user information to update from verification:`,
            {
              userId,
              hasDocumentNumber: !!documentNumber,
              hasFirstName: !!firstName,
              hasLastName: !!lastName,
              hasDateOfBirth: !!dateOfBirth,
              hasGender: !!gender,
            }
          );
        }
      }

      return {
        success: true,
        message: isVerified
          ? "KYC verification successful"
          : "KYC verification failed. Documents or face match did not pass verification.",
        isVerified,
        idVerificationResult,
        faceMatchResult,
        status: finalStatus,
      };
    } catch (error: any) {
      console.error("[KYC_VERIFY] ❌ Error verifying KYC documents:", {
        error_message: error.message,
        error_stack: error.stack,
        user_id: userId,
        error_name: error.name,
        error_code: error.code,
        // If it's an axios error, log the full response
        ...(error.response && {
          didit_status_code: error.response.status,
          didit_status_text: error.response.statusText,
          didit_error_data: error.response.data,
          didit_full_error: JSON.stringify(error.response.data, null, 2),
        }),
        // If it's a request error (no response)
        ...(error.request && {
          request_error: true,
          request_config: error.config,
        }),
      });

      // Update status to FAILED if verification was started but failed
      try {
        await KycRepository.updateKycVerificationResults(userId, {
          status: "FAILED",
          isVerified: false,
        });
        console.log(`[KYC_VERIFY] Status updated to FAILED for user ${userId}`);
      } catch (updateError: any) {
        console.error(
          `[KYC_VERIFY] Failed to update status to FAILED:`,
          updateError
        );
      }

      throw new Error(
        `Failed to verify KYC documents: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Reset KYC verification to allow user to retry
   * This clears all uploaded documents and verification results,
   * allowing the user to start the KYC process again
   */
  static async resetKyc(
    userId: number,
    deleteS3Files: boolean = false
  ): Promise<{
    success: boolean;
    message: string;
  }> {
    try {
      const kyc = await KycRepository.getKycByUserId(userId);

      if (!kyc) {
        return {
          success: false,
          message: "No KYC verification found for this user",
        };
      }

      // Check if already verified - don't allow reset if verified
      if (kyc.isVerified) {
        return {
          success: false,
          message:
            "Cannot reset a verified KYC. Please contact support if you need to update your verification.",
        };
      }

      // If deleteS3Files is true, delete files from S3
      if (deleteS3Files) {
        const filesToDelete: string[] = [];

        if (kyc.documentFrontS3Key) {
          filesToDelete.push(kyc.documentFrontS3Key);
        }
        if (kyc.documentBackS3Key) {
          filesToDelete.push(kyc.documentBackS3Key);
        }
        if (kyc.selfieS3Key) {
          filesToDelete.push(kyc.selfieS3Key);
        }

        // Delete files from S3 in parallel
        await Promise.all(
          filesToDelete.map((key) =>
            S3KycService.deleteKycDocument(key).catch((error) => {
              console.warn(`Failed to delete S3 file ${key}:`, error);
              // Continue even if deletion fails
            })
          )
        );
      }

      // Reset KYC record
      await KycRepository.resetKycVerification(userId, deleteS3Files);

      return {
        success: true,
        message:
          "KYC verification reset successfully. You can now upload new documents and try again.",
      };
    } catch (error: any) {
      console.error("Error resetting KYC:", error);
      throw new Error(
        `Failed to reset KYC verification: ${error.message || "Unknown error"}`
      );
    }
  }
}
