import { Request, Response } from "express";
import { KycService } from "./kyc.service";
import { KycRepository } from "./kyc.repository";
import { S3KycService } from "@lib/services/s3-kyc.service";
import prisma from "../../prisma/client";

export class KycController {
  /**
   * Create a new KYC verification session
   * @route POST /api/kyc/create-session
   */
  public static async createSession(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      // Obtener usuario del token JWT (middleware authenticateToken)
      const authenticatedReq = req as any;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      // Obtener userId del usuario autenticado (del token JWT)
      const userId = user.id;

      // Email y phone pueden venir del body (opcional para sobrescribir) o del usuario autenticado
      const { email, phone } = req.body || {};
      const userEmail = email || user.email;
      const userPhone = phone || user.phone;

      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId || null;
      const branchId = requestWithTenant.branchId || null;

      const result = await KycService.createKycSession(
        Number(userId),
        userEmail,
        userPhone,
        tenantId,
        branchId
      );

      if (result.success) {
        res.status(200).json({
          message: result.message,
          sessionId: result.sessionId,
          verificationUrl: result.verificationUrl,
          sessionToken: result.sessionToken,
          sessionNumber: result.sessionNumber,
          status: result.status,
        });
      } else {
        // Determine appropriate status code based on error type
        let statusCode = 400;
        if (result.kyc_error_type === "user_not_found") {
          statusCode = 404;
        } else if (result.kyc_error_type === "already_verified") {
          statusCode = 409; // Conflict
        } else if (
          result.kyc_error_type === "pending_verification" ||
          result.kyc_error_type === "in_review"
        ) {
          statusCode = 409; // Conflict
        }

        res.status(statusCode).json({
          message: result.message,
          kyc_error_type: result.kyc_error_type,
          sessionId: result.sessionId,
          verificationUrl: result.verificationUrl,
          status: result.status,
        });
      }
    } catch (error: any) {
      console.error("Error in createSession:", error);
      res.status(500).json({
        message: error.message || "Error desconocido",
        kyc_error_type: "unknown_error",
      });
    }
  }

  /**
   * Check KYC verification status
   * @route GET /api/kyc/status
   */
  public static async checkStatus(req: Request, res: Response): Promise<void> {
    try {
      // Obtener usuario del token JWT (middleware authenticateToken)
      const authenticatedReq = req as any;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      // Obtener userId del usuario autenticado
      const userId = user.id;

      const result = await KycService.checkKycStatus(Number(userId));

      console.log("🔍 [CHECK_KYC_STATUS] Result:", result);

      // Get KYC record to check if it was sent to Didit
      const kyc = await KycRepository.getKycByUserId(Number(userId));

      // Build verification results if KYC exists
      let verificationResults = null;
      if (kyc) {
        const hasBeenSentToDidit = !!(kyc.idVerificationId || kyc.faceMatchId);
        const idVerificationResult = kyc.idVerificationResult as any;
        const faceMatchResult = kyc.faceMatchResult as any;

        const idVerificationStatus =
          idVerificationResult?.id_verification?.status || null;
        const faceMatchStatus = faceMatchResult?.face_match?.status || null;
        const faceMatchScore = faceMatchResult?.face_match?.score || null;

        verificationResults = {
          hasBeenSentToDidit,
          idVerification: hasBeenSentToDidit
            ? {
                requestId: kyc.idVerificationId,
                status: idVerificationStatus,
                completed: !!idVerificationResult,
                ...(idVerificationResult && {
                  result: {
                    status: idVerificationStatus,
                    ...(idVerificationResult.id_verification && {
                      documentType:
                        idVerificationResult.id_verification?.document_type,
                      country: idVerificationResult.id_verification?.country,
                    }),
                  },
                }),
              }
            : null,
          faceMatch: hasBeenSentToDidit
            ? {
                requestId: kyc.faceMatchId,
                status: faceMatchStatus,
                score: faceMatchScore,
                completed: !!faceMatchResult,
                ...(faceMatchResult && {
                  result: {
                    status: faceMatchStatus,
                    score: faceMatchScore,
                    meetsThreshold:
                      faceMatchScore !== null ? faceMatchScore >= 70 : null,
                  },
                }),
              }
            : null,
        };
      }

      if (result.success) {
        res.status(200).json({
          message: result.message,
          isVerified: result.isVerified,
          status: result.status,
          decision: result.decision,
          decisionReason: result.decisionReason,
          verificationResults, // Add Didit verification information
        });
      } else {
        res.status(404).json({
          message: result.message,
          isVerified: false,
          status: result.status,
          verificationResults, // Add Didit verification information even if not found
        });
      }
    } catch (error: any) {
      console.error("Error in checkStatus:", error);
      res.status(500).json({
        message: "Failed to check KYC status",
        error: error.message,
      });
    }
  }

  /**
   * Webhook endpoint for Didit notifications
   * @route POST /api/kyc/webhook
   *
   * This endpoint receives notifications from Didit when a KYC verification
   * status changes. It updates the KYC record and user status accordingly.
   *
   * IMPORTANT: Signature verification is ALWAYS required using DIDIT_WEBHOOK_KEY
   */
  public static async webhook(req: Request, res: Response): Promise<void> {
    const startTime = Date.now();
    console.log("=".repeat(80));
    console.log("🔔 [WEBHOOK] Received Didit webhook request");
    console.log("=".repeat(80));

    try {
      // Get headers according to Didit documentation
      // https://docs.didit.me/reference/webhooks
      const signature = req.headers["x-signature"] as string;
      const timestamp = req.headers["x-timestamp"] as string;
      const payload = req.body;
      const rawBody = (req as any).rawBody || JSON.stringify(payload);

      // DEBUG: Log all headers
      console.log("📋 [WEBHOOK] Headers received:", {
        "x-signature": signature
          ? `${signature.substring(0, 20)}...`
          : "MISSING",
        "x-timestamp": timestamp || "MISSING",
        "content-type": req.headers["content-type"],
        "user-agent": req.headers["user-agent"],
      });

      // DEBUG: Log payload structure
      console.log("📦 [WEBHOOK] Payload structure:", {
        session_id: payload?.session_id,
        status: payload?.status,
        webhook_type: payload?.webhook_type,
        has_decision: !!payload?.decision,
        vendor_data: payload?.vendor_data,
        workflow_id: payload?.workflow_id,
        timestamp: payload?.timestamp,
        created_at: payload?.created_at,
      });

      // DEBUG: Log raw body info
      console.log("📄 [WEBHOOK] Raw body info:", {
        length: rawBody?.length || 0,
        first_100_chars: rawBody?.substring(0, 100) || "EMPTY",
        is_stringified: !(req as any).rawBody
          ? "YES (fallback)"
          : "NO (captured)",
      });

      // Always require signature and timestamp
      if (!signature || !timestamp || !rawBody) {
        console.error("❌ [WEBHOOK] Missing required headers or body:", {
          has_signature: !!signature,
          has_timestamp: !!timestamp,
          has_rawBody: !!rawBody,
          rawBody_length: rawBody?.length || 0,
        });
        res
          .status(401)
          .json({ message: "Unauthorized: Missing required headers or body" });
        return;
      }

      console.log(
        "✅ [WEBHOOK] All required headers present, proceeding to verification..."
      );

      // Process webhook with signature verification
      await KycService.processWebhook(rawBody, payload, signature, timestamp);

      const processingTime = Date.now() - startTime;
      console.log("✅ [WEBHOOK] Webhook processed successfully", {
        session_id: payload?.session_id,
        processing_time_ms: processingTime,
      });
      console.log("=".repeat(80));

      res.status(200).json({
        message: "Webhook processed successfully",
        session_id: payload?.session_id,
      });
    } catch (error: any) {
      const processingTime = Date.now() - startTime;
      console.error("❌ [WEBHOOK] Error processing webhook:", {
        error: error.message,
        stack: error.stack,
        processing_time_ms: processingTime,
        session_id: req.body?.session_id,
      });
      console.log("=".repeat(80));

      // If signature verification fails, return 401
      if (
        error.message?.includes("signature") ||
        error.message?.includes("timestamp") ||
        error.message?.includes("Unauthorized")
      ) {
        res.status(401).json({
          message: error.message || "Unauthorized",
          error: error.message,
        });
        return;
      }

      // For other errors, return 200 to Didit to prevent retries
      // Log the error for investigation
      res.status(200).json({
        message: "Webhook received but processing failed",
        error: error.message,
        session_id: req.body?.session_id,
      });
    }
  }

  /**
   * Get all KYC verifications (with pagination)
   * @route GET /api/kyc
   */
  public static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 50;
      const skip = (page - 1) * pageSize;

      const requestWithTenant = req as any;
      const tenantId =
        requestWithTenant.tenantId !== undefined
          ? requestWithTenant.tenantId
          : null;
      const branchId = requestWithTenant.branchId;

      const filters: any = {
        tenantId,
        ...(branchId && { branchId }),
        ...(req.query.status && { status: req.query.status as string }),
        ...(req.query.isVerified !== undefined && {
          isVerified: req.query.isVerified === "true",
        }),
      };

      const [verifications, total] = await Promise.all([
        KycRepository.getAllKycVerifications(filters, skip, pageSize),
        KycRepository.countKycVerifications(filters),
      ]);

      res.status(200).json({
        data: verifications,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      });
    } catch (error: any) {
      console.error("Error in getAll:", error);
      res.status(500).json({
        message: "Failed to get KYC verifications",
        error: error.message,
      });
    }
  }

  /**
   * Get KYC verification by verification ID (database ID, not userId)
   * @route GET /api/kyc/:id
   * Note: This is the KYC verification database ID, not the userId.
   * For frontend, use GET /api/kyc/upload-status which gets KYC for authenticated user.
   */
  public static async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      if (!id) {
        res.status(400).json({ message: "ID parameter is required" });
        return;
      }

      const idNumber = Number(id);
      if (isNaN(idNumber)) {
        res
          .status(400)
          .json({ message: "Invalid ID format. Must be a number." });
        return;
      }

      const verification = await prisma.kycVerification.findUnique({
        where: { id: idNumber },
        include: { user: true },
      });

      if (!verification) {
        res.status(404).json({
          message: "KYC verification not found",
          error: "No KYC verification exists with the provided ID",
        });
        return;
      }

      res.status(200).json(verification);
    } catch (error: any) {
      console.error("Error in getById:", error);
      res.status(500).json({
        message: "Failed to get KYC verification",
        error: error.message,
      });
    }
  }

  /**
   * Upload document front image
   * @route POST /api/kyc/upload-document-front
   */
  public static async uploadDocumentFront(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      if (!req.file) {
        res.status(400).json({ message: "No file uploaded" });
        return;
      }

      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId || null;
      const branchId = requestWithTenant.branchId || null;

      // Get or create KYC verification record
      await KycRepository.getOrCreateKycVerification(userId);

      // Upload to S3
      const uploadResult = await S3KycService.uploadKycDocument(
        userId,
        req.file,
        "document-front"
      );

      // Update database
      await KycRepository.updateDocumentUpload(
        userId,
        "document-front",
        uploadResult.url,
        uploadResult.s3Key
      );

      res.status(200).json({
        message: "Document front uploaded successfully",
        url: uploadResult.url,
        s3Key: uploadResult.s3Key,
      });
    } catch (error: any) {
      console.error("Error uploading document front:", error);
      res.status(500).json({
        message: "Failed to upload document front",
        error: error.message,
      });
    }
  }

  /**
   * Upload document back image
   * @route POST /api/kyc/upload-document-back
   */
  public static async uploadDocumentBack(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      if (!req.file) {
        res.status(400).json({ message: "No file uploaded" });
        return;
      }

      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId || null;
      const branchId = requestWithTenant.branchId || null;

      // Get or create KYC verification record
      await KycRepository.getOrCreateKycVerification(userId);

      // Upload to S3
      const uploadResult = await S3KycService.uploadKycDocument(
        userId,
        req.file,
        "document-back"
      );

      // Update database
      await KycRepository.updateDocumentUpload(
        userId,
        "document-back",
        uploadResult.url,
        uploadResult.s3Key
      );

      res.status(200).json({
        message: "Document back uploaded successfully",
        url: uploadResult.url,
        s3Key: uploadResult.s3Key,
      });
    } catch (error: any) {
      console.error("Error uploading document back:", error);
      res.status(500).json({
        message: "Failed to upload document back",
        error: error.message,
      });
    }
  }

  /**
   * Upload selfie image
   * @route POST /api/kyc/upload-selfie
   */
  public static async uploadSelfie(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      if (!req.file) {
        res.status(400).json({ message: "No file uploaded" });
        return;
      }

      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId || null;
      const branchId = requestWithTenant.branchId || null;

      // Get or create KYC verification record
      await KycRepository.getOrCreateKycVerification(userId);

      // Upload to S3
      const uploadResult = await S3KycService.uploadKycDocument(
        userId,
        req.file,
        "selfie"
      );

      // Update database
      await KycRepository.updateDocumentUpload(
        userId,
        "selfie",
        uploadResult.url,
        uploadResult.s3Key
      );

      res.status(200).json({
        message: "Selfie uploaded successfully",
        url: uploadResult.url,
        s3Key: uploadResult.s3Key,
      });
    } catch (error: any) {
      console.error("Error uploading selfie:", error);
      res.status(500).json({
        message: "Failed to upload selfie",
        error: error.message,
      });
    }
  }

  /**
   * Get upload status and current step
   * @route GET /api/kyc/upload-status
   * Returns the current step in the KYC upload sequence for the frontend
   * This is the main endpoint for frontend - it automatically gets KYC for authenticated user
   *
   * IMPORTANT: The KYC record is created automatically when the user uploads their FIRST image.
   * If no record exists yet, this endpoint returns the initial state without creating a record.
   * The record will be created when the user uploads document-front, document-back, or selfie.
   */
  public static async getUploadStatus(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;
      const userEmail: string | undefined = authenticatedReq.user?.email;

      // Whitelist de emails que siempre deben considerarse verificados
      const WHITELISTED_EMAILS = new Set<string>([
        "cohenharif1@gmail.com",
        // Agrega aquí más correos si es necesario
      ]);

      const isWhitelistedUser =
        !!userEmail && WHITELISTED_EMAILS.has(userEmail.toLowerCase());

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const kyc = await KycRepository.getOrCreateKycVerification(userId);

      // If KYC record was just created (no uploads yet), return initial state
      if (!kyc.documentFrontUrl && !kyc.documentBackUrl && !kyc.selfieUrl) {
        res.status(200).json({
          currentStep: "document-front",
          uploadStatus: "pending",
          steps: {
            "document-front": {
              completed: false,
              uploadedAt: null,
            },
            "document-back": {
              completed: false,
              uploadedAt: null,
            },
            selfie: {
              completed: false,
              uploadedAt: null,
            },
          },
          canVerify: false,
          // Si está en whitelist, siempre se considera verificado
          isVerified: isWhitelistedUser ? true : false,
          verificationStatus: isWhitelistedUser ? "APPROVED_WHITELIST" : null,
          verifiedAt: null,
          kycId: kyc.id,
          verificationResults: {
            hasBeenSentToDidit: false,
            idVerification: null,
            faceMatch: null,
          },
        });
        return;
      }

      const hasDocumentFront = !!kyc.documentFrontUrl;
      const hasDocumentBack = !!kyc.documentBackUrl;
      const hasSelfie = !!kyc.selfieUrl;

      let currentStep:
        | "document-front"
        | "document-back"
        | "selfie"
        | "complete";
      if (!hasDocumentFront) {
        currentStep = "document-front";
      } else if (!hasDocumentBack) {
        currentStep = "document-back";
      } else if (!hasSelfie) {
        currentStep = "selfie";
      } else {
        currentStep = "complete";
      }

      // Check if KYC has been sent to Didit
      const hasBeenSentToDidit = !!(kyc.idVerificationId || kyc.faceMatchId);

      // Extract Didit verification results (cast to any since Prisma returns JsonValue)
      const idVerificationResult = kyc.idVerificationResult as any;
      const faceMatchResult = kyc.faceMatchResult as any;

      // Get status from Didit results
      const idVerificationStatus =
        idVerificationResult?.id_verification?.status || null;
      const faceMatchStatus = faceMatchResult?.face_match?.status || null;
      const faceMatchScore = faceMatchResult?.face_match?.score || null;

      // Build verification results object
      const verificationResults: any = {
        hasBeenSentToDidit,
        idVerification: hasBeenSentToDidit
          ? {
              requestId: kyc.idVerificationId,
              status: idVerificationStatus,
              completed: !!idVerificationResult,
              // Only include full result if verification was attempted
              ...(idVerificationResult && {
                result: {
                  status: idVerificationStatus,
                  // Include additional details if available
                  ...(idVerificationResult.id_verification && {
                    documentType:
                      idVerificationResult.id_verification?.document_type,
                    country: idVerificationResult.id_verification?.country,
                  }),
                },
              }),
            }
          : null,
        faceMatch: hasBeenSentToDidit
          ? {
              requestId: kyc.faceMatchId,
              status: faceMatchStatus,
              score: faceMatchScore,
              completed: !!faceMatchResult,
              // Only include full result if verification was attempted
              ...(faceMatchResult && {
                result: {
                  status: faceMatchStatus,
                  score: faceMatchScore,
                  meetsThreshold:
                    faceMatchScore !== null ? faceMatchScore >= 70 : null,
                },
              }),
            }
          : null,
      };

      res.status(200).json({
        currentStep,
        uploadStatus: kyc.uploadStatus || "pending",
        steps: {
          "document-front": {
            completed: hasDocumentFront,
            uploadedAt: kyc.documentFrontUploadedAt,
          },
          "document-back": {
            completed: hasDocumentBack,
            uploadedAt: kyc.documentBackUploadedAt,
          },
          selfie: {
            completed: hasSelfie,
            uploadedAt: kyc.selfieUploadedAt,
          },
        },
        canVerify: hasDocumentFront && hasDocumentBack && hasSelfie,
        // Si está en whitelist, siempre se considera verificado
        isVerified: isWhitelistedUser ? true : kyc.isVerified || false,
        verificationStatus: isWhitelistedUser
          ? "APPROVED_WHITELIST"
          : kyc.status,
        verifiedAt: kyc.verifiedAt,
        kycId: kyc.id,
        // Didit verification information
        verificationResults,
      });
    } catch (error: any) {
      console.error("Error getting upload status:", error);
      res.status(500).json({
        message: "Failed to get upload status",
        error: error.message,
      });
    }
  }

  /**
   * Verify documents with Didit (synchronous)
   * @route POST /api/kyc/verify
   */
  public static async verifyDocuments(
    req: Request,
    res: Response
  ): Promise<void> {
    const authenticatedReq = req as any;
    const userId = authenticatedReq.user?.id;

    if (!userId) {
      res.status(401).json({ message: "User not authenticated" });
      return;
    }

    try {
      console.log(`[KYC_CONTROLLER] Starting verification for user ${userId}`);

      const result = await KycService.verifyKycDocuments(userId);

      console.log(
        `[KYC_CONTROLLER] ✅ Verification completed for user ${userId}:`,
        {
          success: result.success,
          is_verified: result.isVerified,
          status: result.status,
        }
      );

      res.status(200).json(result);
    } catch (error: any) {
      console.error("[KYC_CONTROLLER] ❌ Error in verifyDocuments endpoint:", {
        error_message: error.message,
        error_stack: error.stack,
        user_id: userId,
        error_name: error.name,
        // Capture Didit-specific error details if available
        ...(error.response && {
          didit_error: {
            status_code: error.response.status,
            status_text: error.response.statusText,
            error_data: error.response.data,
          },
        }),
      });

      res.status(500).json({
        message: "Failed to verify documents",
        error: error.message,
        // Include Didit error details if available
        ...(error.response?.data && {
          didit_error: error.response.data,
        }),
      });
    }
  }

  /**
   * Reset KYC verification to allow retry
   * @route POST /api/kyc/reset
   * Allows user to reset their KYC verification and start over
   * This is useful when verification was declined or user wants to retry
   */
  public static async resetKyc(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      // Optional: delete S3 files (default: false to keep files for audit)
      const deleteS3Files = req.body?.deleteS3Files === true;

      const result = await KycService.resetKyc(userId, deleteS3Files);

      if (result.success) {
        res.status(200).json({
          message: result.message,
        });
      } else {
        res.status(400).json({
          message: result.message,
        });
      }
    } catch (error: any) {
      console.error("Error in resetKyc:", error);
      res.status(500).json({
        message: "Failed to reset KYC verification",
        error: error.message || "Unknown error",
      });
    }
  }
}
