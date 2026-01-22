import { Router } from "express";
import { validatePublicApiKey } from "@middleware/PublicApiKeyMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import { OtpController } from "./otp.controller";
import {
  sendOtpSchema,
  verifyOtpSchema,
  resendOtpSchema,
  sendSmsOtpSchema,
  verifySmsOtpSchema,
  resendSmsOtpSchema,
} from "./otp.validator";

const router = Router();

/**
 * @swagger
 * /api/otp/send:
 *   post:
 *     summary: Send OTP code to user's email
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - email
 *             properties:
 *               userId:
 *                 type: integer
 *                 description: User ID
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *     responses:
 *       200:
 *         description: OTP code sent successfully
 *       400:
 *         description: Invalid request
 *       500:
 *         description: Server error
 */
router.post(
  "/send",
  validatePublicApiKey,
  validateRequest(sendOtpSchema),
  OtpController.sendOTP
);

/**
 * @swagger
 * /api/otp/verify:
 *   post:
 *     summary: Verify OTP code
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otpCode
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *               otpCode:
 *                 type: string
 *                 pattern: '^[0-9]{6}$'
 *                 description: 6-digit OTP code
 *     responses:
 *       200:
 *         description: OTP verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 verified:
 *                   type: boolean
 *                 token:
 *                   type: string
 *                   description: JWT authentication token (use this for authenticated requests)
 *       400:
 *         description: Invalid OTP code or expired
 *       500:
 *         description: Server error
 */
router.post(
  "/verify",
  validatePublicApiKey,
  validateRequest(verifyOtpSchema),
  OtpController.verifyOTP
);

/**
 * @swagger
 * /api/otp/resend:
 *   post:
 *     summary: Resend OTP code to user's email
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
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
 *                 description: User's email address
 *     responses:
 *       200:
 *         description: OTP code resent successfully
 *       400:
 *         description: Invalid request
 *       500:
 *         description: Server error
 */
router.post(
  "/resend",
  validatePublicApiKey,
  validateRequest(resendOtpSchema),
  OtpController.resendOTP
);

/**
 * @swagger
 * /api/otp/status/{email}:
 *   get:
 *     summary: Check OTP status (valid/expired/verified) by email
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: User's email address
 *     responses:
 *       200:
 *         description: OTP status retrieved successfully
 *       400:
 *         description: Invalid request
 *       500:
 *         description: Server error
 */
router.get(
  "/status/:email",
  validatePublicApiKey,
  OtpController.checkOtpStatus
);

/**
 * @swagger
 * /api/otp/send-sms:
 *   post:
 *     summary: Send OTP code to user's phone via SMS
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 pattern: '^[\d\s\-+]+$'
 *                 minLength: 10
 *                 maxLength: 15
 *                 description: User's phone number (e.g., "584121234567" or "04121234567")
 *                 example: "584121234567"
 *     responses:
 *       200:
 *         description: OTP code sent successfully
 *       400:
 *         description: Invalid request
 *       429:
 *         description: Cooldown active, please wait before requesting a new code
 *       500:
 *         description: Server error
 */
router.post(
  "/send-sms",
  validatePublicApiKey,
  validateRequest(sendSmsOtpSchema),
  OtpController.sendSmsOTP
);

/**
 * @swagger
 * /api/otp/verify-sms:
 *   post:
 *     summary: Verify OTP code sent via SMS
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - otpCode
 *             properties:
 *               phone:
 *                 type: string
 *                 pattern: '^[\d\s\-+]+$'
 *                 minLength: 10
 *                 maxLength: 15
 *                 description: User's phone number
 *                 example: "584121234567"
 *               otpCode:
 *                 type: string
 *                 pattern: '^[0-9]{6}$'
 *                 description: 6-digit OTP code
 *     responses:
 *       200:
 *         description: OTP verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 verified:
 *                   type: boolean
 *                 token:
 *                   type: string
 *                   description: JWT authentication token (use this for authenticated requests)
 *       400:
 *         description: Invalid OTP code or expired
 *       500:
 *         description: Server error
 */
router.post(
  "/verify-sms",
  validatePublicApiKey,
  validateRequest(verifySmsOtpSchema),
  OtpController.verifySmsOTP
);

/**
 * @swagger
 * /api/otp/resend-sms:
 *   post:
 *     summary: Resend OTP code to user's phone via SMS
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 pattern: '^[\d\s\-+]+$'
 *                 minLength: 10
 *                 maxLength: 15
 *                 description: User's phone number
 *                 example: "584121234567"
 *     responses:
 *       200:
 *         description: OTP code resent successfully
 *       400:
 *         description: Invalid request
 *       429:
 *         description: Cooldown active, please wait before requesting a new code
 *       500:
 *         description: Server error
 */
router.post(
  "/resend-sms",
  validatePublicApiKey,
  validateRequest(resendSmsOtpSchema),
  OtpController.resendSmsOTP
);

/**
 * @swagger
 * /api/otp/status-sms/{phone}:
 *   get:
 *     summary: Check OTP status (valid/expired/verified) by phone
 *     tags: [OTP]
 *     security:
 *       - apiKey: []
 *     parameters:
 *       - in: header
 *         name: x-api-key
 *         required: true
 *         schema:
 *           type: string
 *         description: Public API key
 *       - in: path
 *         name: phone
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[\d\s\-+]+$'
 *         description: User's phone number
 *     responses:
 *       200:
 *         description: OTP status retrieved successfully
 *       400:
 *         description: Invalid request
 *       500:
 *         description: Server error
 */
router.get(
  "/status-sms/:phone",
  validatePublicApiKey,
  OtpController.checkSmsOtpStatus
);

export default router;

