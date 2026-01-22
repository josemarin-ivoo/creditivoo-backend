import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import { VerificationController } from "./verification.controller";
import {
  sendVerificationCodeSchema,
  verifyPhoneNumberSchema,
  verifyCustomerNumberSchema,
  } from "@/validators/VerificationValidator";

const router = Router();

// Send verification code
router.post(
  "/send-code",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "ADMIN", "SALES"]),
  validateRequest(sendVerificationCodeSchema),
  VerificationController.sendVerificationCode
);

// Verify phone number with OTP
router.post(
  "/verify",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "ADMIN", "SALES"]),
  validateRequest(verifyPhoneNumberSchema),
  VerificationController.verifyPhoneNumber
);

// Public endpoint for customer verification (no authentication required)
router.post(
  "/customer/verify",
  validateRequest(verifyCustomerNumberSchema),
  VerificationController.verifyCustomerNumber
);

export default router;
