import { Router } from "express";
import express from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import { rawBodyMiddleware } from "@middleware/RawBodyMiddleware";
import { singleFileUpload } from "@middleware/FileUploadMiddleware";
import { KycController } from "./kyc.controller";
import { createKycSessionSchema, webhookSchema } from "./kyc.validator";

const router = Router();

/**
 * @swagger
 * /api/kyc/create-session:
 *   post:
 *     summary: Create a new KYC verification session
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email (optional, uses authenticated user's email if not provided)
 *               phone:
 *                 type: string
 *                 description: User phone (optional, uses authenticated user's phone if not provided)
 *     description: |
 *       The userId is automatically obtained from the JWT token (authenticated user).
 *       Email and phone are optional and will use the authenticated user's data if not provided.
 *     responses:
 *       200:
 *         description: KYC session created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 sessionId:
 *                   type: string
 *                 verificationUrl:
 *                   type: string
 *                 sessionToken:
 *                   type: string
 *                 sessionNumber:
 *                   type: number
 *                 status:
 *                   type: string
 *       400:
 *         description: Invalid request
 *       409:
 *         description: Conflict (already verified, pending verification, or in review)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 kyc_error_type:
 *                   type: string
 *                   enum: [already_verified, pending_verification, in_review]
 *                 sessionId:
 *                   type: string
 *                   description: Existing session ID (if applicable)
 *                 verificationUrl:
 *                   type: string
 *                   description: Existing verification URL (if applicable)
 *                 status:
 *                   type: string
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 kyc_error_type:
 *                   type: string
 *                   enum: [user_not_found]
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 kyc_error_type:
 *                   type: string
 *                   enum: [unknown_error]
 */
router.post(
  "/create-session",
  authenticateToken,
  validateRequest(createKycSessionSchema),
  KycController.createSession
);

/**
 * @swagger
 * /api/kyc/status:
 *   get:
 *     summary: Check KYC verification status
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns the current KYC verification status for the authenticated user.
 *       The userId is automatically obtained from the JWT token.
 *       
 *       This endpoint checks the status from the database and optionally
 *       fetches the latest status from Didit if a verification session exists.
 *     responses:
 *       200:
 *         description: KYC status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 isVerified:
 *                   type: boolean
 *                   description: Whether the KYC is verified
 *                 status:
 *                   type: string
 *                   description: Current verification status
 *                   enum: [APPROVED, DECLINED, PENDING, IN_REVIEW, NOT_STARTED]
 *                 decision:
 *                   type: string
 *                   nullable: true
 *                   description: Decision from Didit (if available)
 *                 decisionReason:
 *                   type: string
 *                   nullable: true
 *                   description: Reason for decision (if available)
 *       401:
 *         description: User not authenticated
 *       404:
 *         description: KYC verification not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "KYC verification not found"
 *       500:
 *         description: Server error
 */
router.get(
  "/status",
  authenticateToken,
  KycController.checkStatus
);

/**
 * @swagger
 * /api/kyc/webhook:
 *   post:
 *     summary: Webhook endpoint for Didit notifications (public, no auth required)
 *     tags: [KYC]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - session_id
 *             properties:
 *               session_id:
 *                 type: string
 *               status:
 *                 type: string
 *               decision:
 *                 type: string
 *               decision_reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *       401:
 *         description: Invalid webhook signature
 *       500:
 *         description: Server error
 */
// Webhook route needs special handling: capture raw body for signature verification
// According to Didit docs: https://docs.didit.me/reference/webhooks
// We apply express.json({ verify: ... }) directly to this route to capture raw body
// BEFORE any other middleware consumes the stream
router.post(
  "/webhook",
  express.json({
    limit: "10mb",
    verify: (req: any, res: any, buf: any) => {
      req.rawBody = buf.toString("utf8");
    },
  }),
  KycController.webhook
);

/**
 * @swagger
 * /api/kyc:
 *   get:
 *     summary: Get all KYC verifications (with pagination)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Retrieves a paginated list of KYC verifications.
 *       Supports filtering by status and verification state.
 *       Typically used by administrators to view all KYC verifications.
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 50
 *           minimum: 1
 *           maximum: 100
 *         description: Number of items per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [APPROVED, DECLINED, PENDING, IN_REVIEW, NOT_STARTED]
 *         description: Filter by verification status
 *       - in: query
 *         name: isVerified
 *         schema:
 *           type: boolean
 *         description: Filter by verification state (true for verified, false for not verified)
 *     responses:
 *       200:
 *         description: List of KYC verifications retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/KycVerification'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     pageSize:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Server error
 */
router.get(
  "/",
  authenticateToken,
  KycController.getAll
);

/**
 * @swagger
 * /api/kyc/upload-document-front:
 *   post:
 *     summary: Upload document front image for KYC verification
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Uploads the front side of an identity document (ID card, passport, driver's license).
 *       The file is stored in S3 and associated with the authenticated user's KYC verification.
 *       Supported formats: JPG, PNG, WEBP. Maximum file size: 10MB.
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: formData
 *         name: file
 *         type: file
 *         required: true
 *         description: Front image of identity document (JPG, PNG, WEBP, max 10MB)
 *     responses:
 *       200:
 *         description: Document front uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Document front uploaded successfully"
 *                 url:
 *                   type: string
 *                   description: S3 URL of the uploaded file
 *                   example: "https://s3.amazonaws.com/bucket/kyc/123/document-front.jpg"
 *                 s3Key:
 *                   type: string
 *                   description: S3 key for the uploaded file
 *                   example: "kyc/123/document-front.jpg"
 *       400:
 *         description: Invalid file or missing file
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "No file uploaded"
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Server error
 */
router.post(
  "/upload-document-front",
  authenticateToken,
  singleFileUpload,
  KycController.uploadDocumentFront
);

/**
 * @swagger
 * /api/kyc/upload-document-back:
 *   post:
 *     summary: Upload document back image for KYC verification
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Uploads the back side of an identity document (ID card, passport, driver's license).
 *       The file is stored in S3 and associated with the authenticated user's KYC verification.
 *       Supported formats: JPG, PNG, WEBP. Maximum file size: 10MB.
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: formData
 *         name: file
 *         type: file
 *         required: true
 *         description: Back image of identity document (JPG, PNG, WEBP, max 10MB)
 *     responses:
 *       200:
 *         description: Document back uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Document back uploaded successfully"
 *                 url:
 *                   type: string
 *                   description: S3 URL of the uploaded file
 *                   example: "https://s3.amazonaws.com/bucket/kyc/123/document-back.jpg"
 *                 s3Key:
 *                   type: string
 *                   description: S3 key for the uploaded file
 *                   example: "kyc/123/document-back.jpg"
 *       400:
 *         description: Invalid file or missing file
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "No file uploaded"
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Server error
 */
router.post(
  "/upload-document-back",
  authenticateToken,
  singleFileUpload,
  KycController.uploadDocumentBack
);

/**
 * @swagger
 * /api/kyc/upload-selfie:
 *   post:
 *     summary: Upload selfie image for KYC verification
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Uploads a selfie photo of the user for face matching verification.
 *       The selfie will be compared with the face extracted from the identity document.
 *       Supported formats: JPG, PNG, WEBP. Maximum file size: 10MB.
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: formData
 *         name: file
 *         type: file
 *         required: true
 *         description: Selfie image of the user (JPG, PNG, WEBP, max 10MB)
 *     responses:
 *       200:
 *         description: Selfie uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Selfie uploaded successfully"
 *                 url:
 *                   type: string
 *                   description: S3 URL of the uploaded file
 *                   example: "https://s3.amazonaws.com/bucket/kyc/123/selfie.jpg"
 *                 s3Key:
 *                   type: string
 *                   description: S3 key for the uploaded file
 *                   example: "kyc/123/selfie.jpg"
 *       400:
 *         description: Invalid file or missing file
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "No file uploaded"
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Server error
 */
router.post(
  "/upload-selfie",
  authenticateToken,
  singleFileUpload,
  KycController.uploadSelfie
);

/**
 * @swagger
 * /api/kyc/upload-status:
 *   get:
 *     summary: Get upload status and current step for KYC documents
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns the current step in the KYC upload sequence and status of each document.
 *       Useful for frontend to know which step to show to the user.
 *       
 *       IMPORTANT: The KYC record is created automatically when this endpoint is called
 *       (if it doesn't exist yet). The record is also created when uploading the first image.
 *       
 *       - currentStep: "document-front" | "document-back" | "selfie" | "complete"
 *       - canVerify: true when all 3 documents are uploaded
 *       - kycId: Always present (record is created if needed)
 *     responses:
 *       200:
 *         description: Upload status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 currentStep:
 *                   type: string
 *                   enum: [document-front, document-back, selfie, complete]
 *                   description: Next step the user needs to complete
 *                 uploadStatus:
 *                   type: string
 *                   enum: [pending, partial, complete]
 *                 steps:
 *                   type: object
 *                   properties:
 *                     document-front:
 *                       type: object
 *                       properties:
 *                         completed:
 *                           type: boolean
 *                         uploadedAt:
 *                           type: string
 *                           format: date-time
 *                           nullable: true
 *                     document-back:
 *                       type: object
 *                       properties:
 *                         completed:
 *                           type: boolean
 *                         uploadedAt:
 *                           type: string
 *                           format: date-time
 *                           nullable: true
 *                     selfie:
 *                       type: object
 *                       properties:
 *                         completed:
 *                           type: boolean
 *                         uploadedAt:
 *                           type: string
 *                           format: date-time
 *                           nullable: true
 *                 canVerify:
 *                   type: boolean
 *                   description: Whether all documents are uploaded and user can proceed to verification
 *                 isVerified:
 *                   type: boolean
 *                   description: Whether KYC has been verified
 *                 verificationStatus:
 *                   type: string
 *                   nullable: true
 *                   description: Current verification status (if verified)
 *                 verifiedAt:
 *                   type: string
 *                   format: date-time
 *                   nullable: true
 *                   description: Date when KYC was verified (if verified)
 *                 kycId:
 *                   type: integer
 *                   description: KYC verification database ID. Use this ID if you need to reference the KYC record. Always present (record is created if needed).
 *                   example: 123
 *                 verificationResults:
 *                   type: object
 *                   description: Information about Didit verification process and results
 *                   properties:
 *                     hasBeenSentToDidit:
 *                       type: boolean
 *                       description: Whether the KYC has been sent to Didit for verification
 *                     idVerification:
 *                       type: object
 *                       nullable: true
 *                       description: ID Verification results from Didit
 *                       properties:
 *                         requestId:
 *                           type: string
 *                           nullable: true
 *                           description: Didit request ID for ID verification
 *                         status:
 *                           type: string
 *                           nullable: true
 *                           enum: [Approved, Declined, Pending]
 *                           description: Status from Didit ID verification
 *                         completed:
 *                           type: boolean
 *                           description: Whether ID verification was completed
 *                         result:
 *                           type: object
 *                           nullable: true
 *                           description: Full ID verification result (only present if verification was attempted)
 *                     faceMatch:
 *                       type: object
 *                       nullable: true
 *                       description: Face Match results from Didit
 *                       properties:
 *                         requestId:
 *                           type: string
 *                           nullable: true
 *                           description: Didit request ID for face match
 *                         status:
 *                           type: string
 *                           nullable: true
 *                           enum: [Approved, Declined, Pending]
 *                           description: Status from Didit face match
 *                         score:
 *                           type: number
 *                           nullable: true
 *                           description: Face match similarity score (0-100)
 *                         completed:
 *                           type: boolean
 *                           description: Whether face match was completed
 *                         result:
 *                           type: object
 *                           nullable: true
 *                           description: Full face match result (only present if verification was attempted)
 *                           properties:
 *                             status:
 *                               type: string
 *                             score:
 *                               type: number
 *                             meetsThreshold:
 *                               type: boolean
 *                               nullable: true
 *                               description: Whether score meets the 70 threshold
 *       401:
 *         description: User not authenticated
 */
router.get(
  "/upload-status",
  authenticateToken,
  KycController.getUploadStatus
);

/**
 * @swagger
 * /api/kyc/verify:
 *   post:
 *     summary: Verify KYC documents with Didit (synchronous)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Verifies the uploaded documents using Didit's ID Verification and Face Match APIs.
 *       Requires all 3 images to be uploaded (document front, document back, selfie).
 *       This is a synchronous operation that may take 30-60 seconds.
 *       
 *       Process:
 *       1. Validates that all documents are uploaded
 *       2. Downloads images from S3
 *       3. Calls Didit ID Verification API with document front and back
 *       4. Extracts face from document (portrait_image)
 *       5. Calls Didit Face Match API to compare document face with selfie
 *       6. Updates KYC record with verification results
 *       
 *       Verification is successful if:
 *       - ID Verification status is "Approved"
 *       - Face Match status is "Approved" with score >= 70
 *     responses:
 *       200:
 *         description: KYC verification completed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                   example: "KYC verification successful"
 *                 isVerified:
 *                   type: boolean
 *                   description: Whether verification was successful
 *                 status:
 *                   type: string
 *                   enum: [APPROVED, DECLINED]
 *                 idVerificationResult:
 *                   type: object
 *                   description: Results from Didit ID Verification API
 *                 faceMatchResult:
 *                   type: object
 *                   description: Results from Didit Face Match API
 *       400:
 *         description: Missing documents or invalid request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Not all documents have been uploaded. Upload status: partial"
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Verification failed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Failed to verify KYC documents"
 */
router.post(
  "/verify",
  authenticateToken,
  KycController.verifyDocuments
);

/**
 * @swagger
 * /api/kyc/reset:
 *   post:
 *     summary: Reset KYC verification to allow retry
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Resets the KYC verification process for the authenticated user.
 *       This clears all uploaded documents and verification results,
 *       allowing the user to start the KYC process again.
 *       
 *       Use this endpoint when:
 *       - KYC verification was declined/rejected
 *       - User wants to retry with new documents
 *       - User made mistakes in document uploads
 *       
 *       Note: This endpoint cannot reset a verified KYC. If the user is already verified,
 *       they should contact support to update their verification.
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deleteS3Files:
 *                 type: boolean
 *                 default: false
 *                 description: If true, deletes uploaded files from S3. If false, keeps files for audit purposes.
 *     responses:
 *       200:
 *         description: KYC verification reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "KYC verification reset successfully. You can now upload new documents and try again."
 *       400:
 *         description: Cannot reset (e.g., already verified or no KYC found)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Server error
 */
router.post(
  "/reset",
  authenticateToken,
  KycController.resetKyc
);

/**
 * @swagger
 * /api/kyc/{id}:
 *   get:
 *     summary: Get KYC verification by verification ID (admin use)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Gets a KYC verification by its database ID (not userId).
 *       
 *       ⚠️ IMPORTANT FOR FRONTEND: DO NOT USE THIS ENDPOINT.
 *       Instead, use GET /api/kyc/upload-status which:
 *       - Automatically gets KYC for the authenticated user
 *       - Returns the kycId in the response
 *       - Does not require any ID parameter
 *       
 *       This endpoint is only for admin purposes when you already know the KYC verification ID.
 *       
 *       NOTE: This route must be defined LAST to avoid conflicts with specific routes like /upload-status
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: KYC verification database ID (not userId)
 *     responses:
 *       200:
 *         description: KYC verification found
 *       400:
 *         description: Invalid ID format or missing ID
 *       404:
 *         description: KYC verification not found
 *       500:
 *         description: Server error
 */
router.get(
  "/:id",
  authenticateToken,
  KycController.getById
);

export default router;

