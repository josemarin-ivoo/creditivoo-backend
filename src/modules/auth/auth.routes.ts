import { Router } from "express";
import { AuthController } from "./auth.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import {
  createUserSchema,
  forgotPasswordSchema,
  resetPasswordWithTokenSchema,
  forgotPasswordOtpSchema,
  resetPasswordWithOtpSchema,
  changePasswordSchema,
  completeRegistrationSchema,
  updateProfileSchema,
  refreshTokenSchema,
} from "./auth.validator";
import { checkRole } from "@middleware/RoleMiddleware";

const router = Router();

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     tags: [Auth]
 *     description: Authenticates a user with email and password, returns JWT token and refresh token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *                 example: "user@example.com"
 *               password:
 *                 type: string
 *                 format: password
 *                 description: User password
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                   description: JWT access token (expires in 24h)
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *                 refreshToken:
 *                   type: string
 *                   description: Refresh token (expires in 30 days)
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *       401:
 *         description: Unauthorized (invalid credentials)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Unauthorized"
 */
router.post("/login", AuthController.login);

/**
 * @swagger
 * /api/auth/reset-password-token:
 *   post:
 *     summary: Reset password using token
 *     tags: [Auth]
 *     description: |
 *       Resets user password using a reset token received via email.
 *       The token is typically obtained from the forgot-password endpoint.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - newPassword
 *             properties:
 *               token:
 *                 type: string
 *                 description: Password reset token received via email
 *                 example: "abc123def456..."
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *                 format: password
 *                 description: New password (minimum 6 characters)
 *                 example: "newPassword123"
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                   description: JWT access token (expires in 24h)
 *                 refreshToken:
 *                   type: string
 *                   description: Refresh token (expires in 30 days)
 *       400:
 *         description: Bad request (invalid token, missing fields, or validation error)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Token and new password are required"
 */
router.post("/reset-password-token", AuthController.resetPasswordWithToken);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request password reset
 *     tags: [Auth]
 *     description: |
 *       Sends a password reset email to the user.
 *       The user will receive an email with a reset token that can be used
 *       with the reset-password-token endpoint.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: Password reset email sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Password reset email sent"
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Bad request (validation error or user not found)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "User not found"
 */
router.post(
  "/forgot-password",
  validateRequest(forgotPasswordSchema),
  AuthController.forgotPassword
);

/**
 * @swagger
 * /api/auth/forgot-password-otp:
 *   post:
 *     summary: Request password reset with OTP
 *     tags: [Auth]
 *     description: |
 *       Sends a password reset OTP code to the user's email.
 *       The user will receive an email with a 6-digit OTP code that can be used
 *       with the reset-password-otp endpoint.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: Password reset OTP sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Si existe una cuenta con ese correo, se ha enviado un código de restablecimiento."
 *                 expiresAt:
 *                   type: string
 *                   format: date-time
 *                   description: When the OTP expires
 *                 expiresInSeconds:
 *                   type: integer
 *                   description: Seconds until OTP expires
 *                 cooldownSeconds:
 *                   type: integer
 *                   description: Seconds until can request new OTP
 *                 canResendAt:
 *                   type: string
 *                   format: date-time
 *                   description: When can request a new OTP
 *       400:
 *         description: Bad request (validation error)
 *       429:
 *         description: Too many requests (cooldown active)
 */
router.post(
  "/forgot-password-otp",
  validateRequest(forgotPasswordOtpSchema),
  AuthController.forgotPasswordOtp
);

/**
 * @swagger
 * /api/auth/reset-password-otp:
 *   post:
 *     summary: Reset password using OTP
 *     tags: [Auth]
 *     description: |
 *       Resets user password using a 6-digit OTP code received via email.
 *       The OTP code is typically obtained from the forgot-password-otp endpoint.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otpCode
 *               - newPassword
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *                 example: "user@example.com"
 *               otpCode:
 *                 type: string
 *                 pattern: '^[0-9]{6}$'
 *                 description: 6-digit OTP code received via email
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *                 maxLength: 25
 *                 format: password
 *                 description: New password (minimum 6 characters, maximum 25)
 *                 example: "newPassword123"
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                   description: JWT access token (expires in 24h)
 *                 refreshToken:
 *                   type: string
 *                   description: Refresh token (expires in 30 days)
 *       400:
 *         description: Bad request (invalid OTP, missing fields, or validation error)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid or expired OTP code"
 *       500:
 *         description: Server error
 */
router.post(
  "/reset-password-otp",
  validateRequest(resetPasswordWithOtpSchema),
  AuthController.resetPasswordWithOtp
);

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     description: |
 *       Registers a new user with email, phone, and password.
 *       Requires email and phone OTP to be verified before registration.
 *       Returns JWT token and refresh token upon successful registration.
 *     parameters:
 *       - in: query
 *         name: tenantId
 *         schema:
 *           type: integer
 *         description: Optional tenant ID for multi-tenant support
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - phone
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address (must be verified via OTP)
 *                 example: "user@example.com"
 *               phone:
 *                 type: string
 *                 description: User phone number (must be verified via OTP)
 *                 example: "584121234567"
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 maxLength: 25
 *                 format: password
 *                 description: User password
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                   description: JWT access token (expires in 24h)
 *                 refreshToken:
 *                   type: string
 *                   description: Refresh token (expires in 30 days)
 *       400:
 *         description: Bad request (validation error, email/phone not verified, or user already exists)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Email or phone already registered"
 */
router.post(
  "/register",
  validateRequest(createUserSchema),
  AuthController.register
);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user information
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     description: Returns the authenticated user's profile information including credit details
 *     responses:
 *       200:
 *         description: User information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 name:
 *                   type: string
 *                 lastname:
 *                   type: string
 *                 fullname:
 *                   type: string
 *                 email:
 *                   type: string
 *                 phone:
 *                   type: string
 *                 username:
 *                   type: string
 *                 role:
 *                   type: string
 *                 hasActiveCredit:
 *                   type: boolean
 *                 creditLimit:
 *                   type: number
 *                 creditUsed:
 *                   type: number
 *                 creditAvailable:
 *                   type: number
 *                 creditStatus:
 *                   type: string
 *                   enum: [ACTIVE, SUSPENDED, EXPIRED, CANCELLED, PENDING_APPROVAL]
 *                 pendingPayment:
 *                   type: number
 *                 overduePayment:
 *                   type: number
 *                 acl:
 *                   type: object
 *                   description: Access Control List - only returned for non-CUSTOMER users. Object with screen names as keys and arrays of allowed actions as values
 *                   additionalProperties:
 *                     type: array
 *                     items:
 *                       type: string
 *                       enum: [view, create, edit, delete]
 *                   example:
 *                     HOME: ["view"]
 *                     DEVICES: ["view", "create", "edit"]
 *                     USERS: ["view", "create", "edit", "delete"]
 *       401:
 *         description: Unauthorized (user not authenticated)
 */
router.get("/me", authenticateToken, AuthController.getMe);

/**
 * @swagger
 * /api/auth/change-password:
 *   put:
 *     summary: Change user password
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Allows authenticated users to change their password.
 *       Requires the current password for verification.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *                 description: Current password for verification
 *                 example: "oldPassword123"
 *               newPassword:
 *                 type: string
 *                 minLength: 6
 *                 maxLength: 25
 *                 format: password
 *                 description: New password (minimum 6 characters, maximum 25)
 *                 example: "newPassword123"
 *     responses:
 *       200:
 *         description: Password changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Password changed successfully"
 *       400:
 *         description: Bad request (validation error, incorrect current password, or missing fields)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Current password and new password are required"
 *       401:
 *         description: Unauthorized (user not authenticated or incorrect current password)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Incorrect current password"
 */
router.put(
  "/change-password",
  authenticateToken,
  validateRequest(changePasswordSchema),
  AuthController.changePassword
);

/**
 * @swagger
 * /api/auth/complete-registration:
 *   post:
 *     summary: Complete user registration (for DRAFT users)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Completes the registration for a user in DRAFT status.
 *       Requires email to be verified (isEmailVerified = true).
 *       Updates user with password, name, lastname, document and changes status to REGISTERED.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *               - confirmationPassword
 *               - name
 *               - lastname
 *               - document
 *             properties:
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 maxLength: 25
 *                 description: User password
 *               confirmationPassword:
 *                 type: string
 *                 description: Password confirmation (must match password)
 *               name:
 *                 type: string
 *                 description: User first name
 *               lastname:
 *                 type: string
 *                 description: User last name
 *               document:
 *                 type: string
 *                 description: User document/ID number
 *     responses:
 *       200:
 *         description: Registration completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                   description: JWT authentication token (expires in 24h)
 *                 refreshToken:
 *                   type: string
 *                   description: Refresh token (expires in 30 days)
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request (validation error, email not verified, etc.)
 *       401:
 *         description: Unauthorized (user not authenticated)
 */
// complete registration (authenticated users only, DRAFT status)
router.post(
  "/complete-registration",
  authenticateToken,
  validateRequest(completeRegistrationSchema),
  AuthController.completeRegistration
);

/**
 * @swagger
 * /api/auth/me:
 *   put:
 *     summary: Update user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     description: Allows authenticated users to update their profile information
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: User first name
 *               lastname:
 *                 type: string
 *                 description: User last name
 *               phone:
 *                 type: string
 *                 description: Primary phone number
 *               secondaryPhone:
 *                 type: string
 *                 description: Secondary phone number
 *               address:
 *                 type: string
 *                 description: User address
 *               dob:
 *                 type: string
 *                 format: date
 *                 description: Date of birth (ISO format)
 *               gender:
 *                 type: string
 *                 description: User gender
 *               enableFaceIdCheck:
 *                 type: boolean
 *                 description: Enable Face ID check for authentication
 *               enableBiometricCheck:
 *                 type: boolean
 *                 description: Enable biometric check for authentication
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 name:
 *                   type: string
 *                 lastname:
 *                   type: string
 *                 email:
 *                   type: string
 *                 phone:
 *                   type: string
 *                 hasActiveCredit:
 *                   type: boolean
 *                 creditLimit:
 *                   type: number
 *                 creditAvailable:
 *                   type: number
 *       400:
 *         description: Bad request (validation error)
 *       401:
 *         description: Unauthorized (user not authenticated)
 */
router.put(
  "/me",
  authenticateToken,
  validateRequest(updateProfileSchema),
  AuthController.updateProfile
);

/**
 * @swagger
 * /api/auth/refresh-token:
 *   post:
 *     summary: Refresh access token
 *     tags: [Auth]
 *     description: |
 *       Generates a new access token and refresh token using a valid refresh token.
 *       The refresh token expires after 30 days.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Valid refresh token (expires in 30 days)
 *     responses:
 *       200:
 *         description: Tokens refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                   description: New JWT access token (expires in 24h)
 *                 refreshToken:
 *                   type: string
 *                   description: New refresh token (expires in 30 days)
 *       400:
 *         description: Bad request (refresh token missing)
 *       401:
 *         description: Unauthorized (invalid or expired refresh token)
 */
router.post(
  "/refresh-token",
  validateRequest(refreshTokenSchema),
  AuthController.refreshToken
);

export default router;
