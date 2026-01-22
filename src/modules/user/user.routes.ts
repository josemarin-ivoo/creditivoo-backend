// src/routes/userRoutes.ts
import { Router } from "express";
import { UserController } from "./user.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";
import { singleFileUpload } from "@middleware/FileUploadMiddleware";

const router = Router();

router.post(
  "/",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "SALES", "ADMIN"]),
  UserController.createUser
);

router.post("/admin", authenticateToken, UserController.createAdminUser);
router.put("/admin/:id", authenticateToken, UserController.updateAdminUser);

router.put(
  "/customer/is-first-login/:id",
  authenticateToken,
  UserController.updateUserIsFirstLogin
);

/**
 * @swagger
 * /api/user/fcm-token:
 *   put:
 *     summary: Update FCM token for authenticated user
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Updates the Firebase Cloud Messaging (FCM) token for the authenticated user.
 *       The user ID is extracted from the JWT token.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fcmToken
 *             properties:
 *               fcmToken:
 *                 type: string
 *                 description: Firebase Cloud Messaging token
 *                 example: "dGhpcyBpcyBhIGZha2UgZmNtIHRva2Vu"
 *               platform:
 *                 type: string
 *                 enum: [ANDROID, IOS, WEB]
 *                 description: Platform of the device (optional, defaults to ANDROID)
 *                 example: "ANDROID"
 *     responses:
 *       200:
 *         description: FCM token updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "FCM token updated successfully"
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Bad request (fcmToken is required)
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Server error
 */
router.put("/fcm-token", authenticateToken, UserController.updateFcmToken);
/**
 * @swagger
 * /api/user/fcm-token:
 *   delete:
 *     summary: Delete/Deactivate FCM token for authenticated user
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Deactivates FCM token(s) for the authenticated user.
 *       If fcmToken is provided in the body, only that specific token is deactivated.
 *       If no fcmToken is provided, all tokens for the user are deactivated.
 *       This should be called when the user logs out.
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fcmToken:
 *                 type: string
 *                 description: Specific FCM token to deactivate (optional). If not provided, all user tokens are deactivated.
 *                 example: "dGhpcyBpcyBhIGZha2UgZmNtIHRva2Vu"
 *     responses:
 *       200:
 *         description: FCM token(s) deactivated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "FCM token(s) deactivated successfully"
 *       401:
 *         description: User not authenticated
 *       500:
 *         description: Server error
 */
router.delete("/fcm-token", authenticateToken, UserController.deleteFcmToken);

router.put("/admin/:id", authenticateToken, UserController.updateAdminUser);
router.delete("/:id", authenticateToken, UserController.deleteUser);

/**
 * @swagger
 * /api/user/email/{email}:
 *   get:
 *     summary: Get user by email (Admin, Sales, Super Admin)
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *     responses:
 *       200:
 *         description: User found
 *       404:
 *         description: User not found
 */
router.get(
  "/email/:email",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "SALES", "ADMIN"]),
  UserController.getUserByEmail
);

/**
 * @swagger
 * /api/user/client/email/{email}:
 *   get:
 *     summary: Find client by email (Super Admin only)
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Super Admin only endpoint to find a client (CUSTOMER role) by email.
 *       Returns client information including KYC verification status, OTP verification, and payment information.
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Client email address
 *     responses:
 *       200:
 *         description: Client found successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       404:
 *         description: Client not found or user is not a client
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Client not found or User is not a client (CUSTOMER role)"
 *       500:
 *         description: Server error
 */
router.get(
  "/client/email/:email",
  authenticateToken,
  checkRole(["SUPER_ADMIN"]),
  UserController.findClientByEmail
);

/**
 * @swagger
 * /api/user/client/document/{document}:
 *   get:
 *     summary: Find client by document (Super Admin only)
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Super Admin only endpoint to find a client (CUSTOMER role) by document/ID number.
 *       Returns client information including KYC verification status, OTP verification, and payment information.
 *     parameters:
 *       - in: path
 *         name: document
 *         required: true
 *         schema:
 *           type: string
 *         description: Client document/ID number
 *     responses:
 *       200:
 *         description: Client found successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       404:
 *         description: Client not found or user is not a client
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Client not found or User is not a client (CUSTOMER role)"
 *       500:
 *         description: Server error
 */
router.get(
  "/client/document/:document",
  authenticateToken,
  UserController.findClientByDocument
);
/**
 * @swagger
 * /api/users/is-plus:
 *   get:
 *     summary: Check if authenticated user is a Plus user
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns whether the authenticated user has Plus status (isPlusUser).
 *       This endpoint only requires authentication via JWT token.
 *       The user ID is extracted from the token.
 *     responses:
 *       200:
 *         description: Plus user status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isPlusUser:
 *                   type: boolean
 *                   description: Whether the user has Plus status
 *                   example: true
 *       401:
 *         description: User not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "User not authenticated"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Failed to check Plus user status"
 *                 error:
 *                   type: string
 */
router.get("/is-plus", authenticateToken, UserController.checkIsPlusUser);
router.get(
  "/:id",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "SALES", "ADMIN"]),
  UserController.getUserById
);
router.get("/", authenticateToken, UserController.getUsers);
router.delete(
  "/all-user-data/:id",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "ADMIN"]),
  UserController.deleteUserAndRelatedData
);
router.delete(
  "/soft-delete/:id",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "ADMIN"]),
  UserController.softDeleteUser
);

/**
 * @swagger
 * /api/users/profile-picture:
 *   post:
 *     summary: Upload profile picture
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Upload a profile picture for the authenticated user.
 *       Users can only upload their own profile picture unless they're admin.
 *       Admins can upload profile pictures for any user by providing userId in the request body.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Image file (JPEG, PNG, or WebP, max 5MB)
 *               userId:
 *                 type: integer
 *                 description: User ID (optional, only for admins)
 *     responses:
 *       200:
 *         description: Profile picture uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Profile picture uploaded successfully"
 *                 url:
 *                   type: string
 *                   description: URL of the uploaded profile picture
 *                 s3Key:
 *                   type: string
 *                   description: S3 key of the uploaded file
 *       400:
 *         description: No file uploaded or invalid file
 *       401:
 *         description: User not authenticated
 *       403:
 *         description: User can only upload their own profile picture
 *       500:
 *         description: Server error
 */
router.post(
  "/profile-picture",
  authenticateToken,
  singleFileUpload,
  UserController.uploadProfilePicture
);

/**
 * @swagger
 * /api/users/profile-picture:
 *   delete:
 *     summary: Delete profile picture
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Delete the profile picture for the authenticated user.
 *       Users can only delete their own profile picture unless they're admin.
 *       Admins can delete profile pictures for any user by providing userId in the request body.
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userId:
 *                 type: integer
 *                 description: User ID (optional, only for admins)
 *     responses:
 *       200:
 *         description: Profile picture deleted successfully
 *       401:
 *         description: User not authenticated
 *       403:
 *         description: User can only delete their own profile picture
 *       404:
 *         description: User does not have a profile picture
 *       500:
 *         description: Server error
 */
router.delete(
  "/profile-picture",
  authenticateToken,
  UserController.deleteProfilePicture
);

/**
 * @swagger
 * /api/user/is-plus:
 *   get:
 *     summary: Check if authenticated user is a Plus user
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns whether the authenticated user has Plus status (isPlusUser).
 *       This endpoint only requires authentication via JWT token.
 *       The user ID is extracted from the token.
 *     responses:
 *       200:
 *         description: Plus user status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isPlusUser:
 *                   type: boolean
 *                   description: Whether the user has Plus status
 *                   example: true
 *       401:
 *         description: User not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "User not authenticated"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Failed to check Plus user status"
 *                 error:
 *                   type: string
 */
router.get("/is-plus", authenticateToken, UserController.checkIsPlusUser);

export default router;
