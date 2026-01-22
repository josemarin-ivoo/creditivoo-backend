import { ResendEmailService } from "@lib/integrations/resend";
import { ConectiumSmsService } from "@lib/integrations/conectium";
import { OtpRepository } from "./otp.repository";
import { generateToken } from "@utils/auth.util";
import prisma from "../../prisma/client";
import { UserStatus } from "@prisma/client";
import { SmtpEmailService } from "@/lib/integrations/smtp";

// Using Resend for email service
const emailService = new SmtpEmailService();
const conectiumSmsService = new ConectiumSmsService();

// OTP configuration
const OTP_EXPIRATION_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const OTP_LENGTH = 6;
const OTP_COOLDOWN_SECONDS = 60; // 60 seconds cooldown between OTP requests
const APP_NAME = process.env.APP_NAME || "Creditivo";

export interface SendOTPResult {
  success: boolean;
  message: string;
  expiresAt?: Date;
  expiresInSeconds?: number; // Seconds until OTP expires
  cooldownSeconds?: number; // Seconds until can request new OTP
  canResendAt?: Date; // When can request a new OTP
  isAlreadyVerified?: boolean; // Whether email/phone is already verified in an existing user
}

export interface VerifyOTPResult {
  success: boolean;
  message: string;
  verified: boolean;
  token?: string;
  expiresAt?: Date;
  expiresInSeconds?: number;
}

/**
 * Generate a random OTP code
 */
function generateOTPCode(length: number = OTP_LENGTH): string {
  const digits = "0123456789";
  let otp = "";
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
}

/**
 * Calculate expiration date
 */
function getExpirationDate(minutes: number): Date {
  const expirationDate = new Date();
  expirationDate.setMinutes(expirationDate.getMinutes() + minutes);
  return expirationDate;
}

export class OtpService {
  /**
   * Check if email is already verified in an existing user
   * @returns true if email is verified, false otherwise
   */
  private static async isEmailAlreadyVerified(email: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    return user?.isEmailVerified === true;
  }

  /**
   * Check if phone is already verified in an existing user
   * @returns true if phone is verified, false otherwise
   */
  private static async isPhoneAlreadyVerified(phone: string): Promise<boolean> {
    const formattedPhone = conectiumSmsService.formatPhoneNumber(phone);

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: formattedPhone, isPhoneVerified: true },
          { phone: phone, isPhoneVerified: true },
          { secondaryPhone: formattedPhone, isSecondaryPhoneVerified: true },
          { secondaryPhone: phone, isSecondaryPhoneVerified: true },
        ],
      },
    });

    return !!user;
  }

  /**
   * Send OTP code to user's email
   * Does not create users - only verifies if email is already verified
   */
  static async sendEmailOTP(userEmail: string): Promise<SendOTPResult> {
    try {
      console.log("[OTP Service] sendEmailOTP - Starting", {
        userEmail,
        timestamp: new Date().toISOString(),
      });

      // Validate email
      if (!emailService.isValidEmail(userEmail)) {
        throw new Error("Invalid email address");
      }

      // Check if email is already verified in an existing user
      const isAlreadyVerified =
        await OtpService.isEmailAlreadyVerified(userEmail);
      if (isAlreadyVerified) {
        console.log("[OTP Service] sendEmailOTP - Email already verified", {
          userEmail,
        });
        return {
          success: true,
          message: "Este correo electrónico ya está verificado",
          isAlreadyVerified: true,
        };
      }

      // Check cooldown period
      const existingOtp = await OtpRepository.getOtpByEmail(userEmail);
      if (existingOtp?.emailOtpSentAt) {
        const timeSinceLastSent =
          (new Date().getTime() - existingOtp.emailOtpSentAt.getTime()) / 1000;
        const remainingCooldown = OTP_COOLDOWN_SECONDS - timeSinceLastSent;

        if (remainingCooldown > 0) {
          throw new Error(
            `Por favor, espera ${Math.ceil(remainingCooldown)} segundos antes de solicitar un nuevo código de verificación.`
          );
        }
      }

      // Generate OTP code
      const otpCode = generateOTPCode();
      const expiresAt = getExpirationDate(OTP_EXPIRATION_MINUTES);

      // Save OTP to database (using email directly, no userId)
      await OtpRepository.upsertEmailOtp(userEmail, otpCode, expiresAt);

      // Generate email content
      const emailSubject = `Notificación generación de OTP`;
      const emailHtml = OtpService.generateOTPEmailTemplate(otpCode, undefined);

      // Send OTP via email
      console.log("[OTP Service] sendEmailOTP - Attempting to send email", {
        userEmail,
        emailSubject,
        htmlLength: emailHtml.length,
        timestamp: new Date().toISOString(),
      });

      const emailResult = await emailService.sendEmail({
        to: userEmail,
        subject: emailSubject,
        html: emailHtml,
      });

      console.log("[OTP Service] sendEmailOTP - Email service response", {
        success: emailResult.success,
        messageId: emailResult.messageId,
        error: emailResult.error,
        userEmail,
      });

      if (!emailResult.success) {
        console.error("[OTP Service] sendEmailOTP - Email sending failed", {
          userEmail,
          error: emailResult.error,
          timestamp: new Date().toISOString(),
        });
        throw new Error(emailResult.error || "Failed to send OTP email");
      }

      console.log("[OTP Service] sendEmailOTP - Email sent successfully", {
        userEmail,
        messageId: emailResult.messageId,
      });

      // Calculate cooldown expiration
      const cooldownExpiresAt = new Date();
      cooldownExpiresAt.setSeconds(
        cooldownExpiresAt.getSeconds() + OTP_COOLDOWN_SECONDS
      );

      // Calculate time until expiration
      const expiresInSeconds = Math.floor(
        (expiresAt.getTime() - new Date().getTime()) / 1000
      );

      return {
        success: true,
        message: "OTP code sent successfully to your email",
        expiresAt,
        expiresInSeconds,
        cooldownSeconds: OTP_COOLDOWN_SECONDS,
        canResendAt: cooldownExpiresAt,
        isAlreadyVerified: false,
      };
    } catch (error: any) {
      console.error("[OTP Service] sendEmailOTP - Error:", error);

      // Preserve original error message for cooldown errors
      if (error.message?.includes("espera")) {
        throw error;
      }

      throw new Error(
        `Failed to send OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Verify OTP code by email
   * Does not require user to exist - works with email directly
   */
  static async verifyEmailOTP(
    userEmail: string,
    otpCode: string
  ): Promise<VerifyOTPResult> {
    try {
      console.log("[OTP Service] verifyEmailOTP - Starting verification", {
        userEmail,
        otpCodeLength: otpCode?.length,
        timestamp: new Date().toISOString(),
      });

      // DEBUG: Allow "555555" as valid OTP code for testing (bypasses all checks)
      const DEBUG_OTP_CODE = "555555";
      if (otpCode === DEBUG_OTP_CODE) {
        console.log(
          "[OTP Service] verifyEmailOTP - DEBUG MODE: Using debug OTP code 555555",
          {
            userEmail,
          }
        );

        // Try to mark as verified if OTP record exists, otherwise just return success
        try {
          const otpRecord = await OtpRepository.getOtpByEmail(userEmail);
          if (otpRecord) {
            await OtpRepository.markEmailOtpAsVerified(userEmail);
          }
        } catch (error) {
          // Ignore errors, debug mode should work regardless
          console.log(
            "[OTP Service] verifyEmailOTP - DEBUG MODE: No OTP record found, but allowing verification anyway"
          );
        }

        return {
          success: true,
          message: "OTP code verified successfully (DEBUG MODE)",
          verified: true,
        };
      }
      // End DEBUG MODE

      // Validate email
      if (!emailService.isValidEmail(userEmail)) {
        console.error("[OTP Service] verifyEmailOTP - Invalid email format", {
          userEmail,
        });
        throw new Error("Invalid email address");
      }

      // Get OTP record by email
      console.log("[OTP Service] verifyEmailOTP - Getting OTP record", {
        userEmail,
      });
      const otpRecord = await OtpRepository.getOtpByEmail(userEmail);

      if (!otpRecord) {
        console.warn("[OTP Service] verifyEmailOTP - OTP record not found", {
          userEmail,
        });
        return {
          success: false,
          message: "No OTP code found. Please request a new one.",
          verified: false,
        };
      }

      console.log("[OTP Service] verifyEmailOTP - OTP record found", {
        userEmail,
        hasOtpCode: !!otpRecord.emailOtpCode,
        expiresAt: otpRecord.emailOtpExpiresAt,
        verifiedAt: otpRecord.emailOtpVerifiedAt,
        attempts: otpRecord.emailOtpAttempts,
      });

      // Check if OTP has expired
      const now = new Date();
      if (!otpRecord.emailOtpExpiresAt || now > otpRecord.emailOtpExpiresAt) {
        console.warn("[OTP Service] verifyEmailOTP - OTP expired", {
          userEmail,
          expiresAt: otpRecord.emailOtpExpiresAt,
          now: now.toISOString(),
        });
        // Clear expired OTP
        await OtpRepository.clearEmailOtp(userEmail);
        return {
          success: false,
          message: "OTP code has expired. Please request a new one.",
          verified: false,
        };
      }

      // Calculate remaining time until expiration
      const expiresInSeconds = Math.floor(
        (otpRecord.emailOtpExpiresAt.getTime() - now.getTime()) / 1000
      );

      // Check if already verified
      if (otpRecord.emailOtpVerifiedAt) {
        console.warn("[OTP Service] verifyEmailOTP - OTP already verified", {
          userEmail,
          verifiedAt: otpRecord.emailOtpVerifiedAt,
        });
        return {
          success: false,
          message: "This OTP code has already been used.",
          verified: false,
        };
      }

      // Check max attempts
      const attempts = otpRecord.emailOtpAttempts || 0;
      if (attempts >= MAX_OTP_ATTEMPTS) {
        console.warn("[OTP Service] verifyEmailOTP - Max attempts exceeded", {
          userEmail,
          attempts,
          maxAttempts: MAX_OTP_ATTEMPTS,
        });
        // Clear OTP after max attempts
        await OtpRepository.clearEmailOtp(userEmail);
        return {
          success: false,
          message: `Maximum attempts (${MAX_OTP_ATTEMPTS}) exceeded. Please request a new OTP code.`,
          verified: false,
        };
      }

      // Verify OTP code
      console.log("[OTP Service] verifyEmailOTP - Comparing OTP codes", {
        userEmail,
        storedOtpLength: otpRecord.emailOtpCode?.length,
        providedOtpLength: otpCode?.length,
        codesMatch: otpRecord.emailOtpCode === otpCode,
      });

      if (otpRecord.emailOtpCode !== otpCode) {
        console.warn("[OTP Service] verifyEmailOTP - OTP code mismatch", {
          userEmail,
          attempts: attempts + 1,
        });
        // Increment attempts
        await OtpRepository.incrementEmailOtpAttempts(userEmail);
        const remainingAttempts = MAX_OTP_ATTEMPTS - (attempts + 1);

        return {
          success: false,
          message: `Código de verificación inválido. ${remainingAttempts} intento(s) restante(s).`,
          verified: false,
          expiresAt: otpRecord.emailOtpExpiresAt || undefined,
          expiresInSeconds: expiresInSeconds > 0 ? expiresInSeconds : undefined,
        };
      }

      console.log(
        "[OTP Service] verifyEmailOTP - OTP code verified successfully",
        { userEmail }
      );

      // Mark as verified
      await OtpRepository.markEmailOtpAsVerified(userEmail);
      console.log(
        "[OTP Service] verifyEmailOTP - OTP marked as verified in database",
        { userEmail }
      );

      return {
        success: true,
        message: "OTP code verified successfully",
        verified: true,
      };
    } catch (error: any) {
      console.error("[OTP Service] verifyEmailOTP - Error verifying OTP:", {
        error: error.message,
        stack: error.stack,
        userEmail,
        otpCodeLength: otpCode?.length,
        errorName: error.name,
        errorCode: error.code,
      });
      throw new Error(
        `Failed to verify OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Resend OTP code
   */
  static async resendEmailOTP(userEmail: string): Promise<SendOTPResult> {
    try {
      // Validate email
      if (!emailService.isValidEmail(userEmail)) {
        throw new Error("Invalid email address");
      }

      // Check cooldown period first
      const existingOtp = await OtpRepository.getOtpByEmail(userEmail);
      let remainingCooldown = 0;
      let canResendAt: Date | undefined;

      if (existingOtp?.emailOtpSentAt) {
        const timeSinceLastSent =
          (new Date().getTime() - existingOtp.emailOtpSentAt.getTime()) / 1000;
        remainingCooldown = OTP_COOLDOWN_SECONDS - timeSinceLastSent;

        if (remainingCooldown > 0) {
          canResendAt = new Date();
          canResendAt.setSeconds(canResendAt.getSeconds() + remainingCooldown);
          throw new Error(
            `Por favor, espera ${Math.ceil(remainingCooldown)} segundos antes de solicitar un nuevo código de verificación.`
          );
        }
      }

      // Check if there's an existing OTP that hasn't expired
      if (
        existingOtp?.emailOtpExpiresAt &&
        new Date() < existingOtp.emailOtpExpiresAt
      ) {
        // If there's a valid OTP, clear it first
        await OtpRepository.clearEmailOtp(userEmail);
      }

      // Send new OTP
      return await this.sendEmailOTP(userEmail);
    } catch (error: any) {
      console.error("Error resending OTP:", error);
      throw new Error(
        `Failed to resend OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Check if OTP is valid (not expired and not verified) by email
   */
  static async isOtpValid(userEmail: string): Promise<boolean> {
    try {
      // Validate email
      if (!emailService.isValidEmail(userEmail)) {
        return false;
      }

      const otpRecord = await OtpRepository.getOtpByEmail(userEmail);

      if (!otpRecord || !otpRecord.emailOtpCode) {
        return false;
      }

      // Check if expired
      if (
        !otpRecord.emailOtpExpiresAt ||
        new Date() > otpRecord.emailOtpExpiresAt
      ) {
        return false;
      }

      // Check if already verified
      if (otpRecord.emailOtpVerifiedAt) {
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error checking OTP validity:", error);
      return false;
    }
  }

  /**
   * Send OTP code to user's phone via SMS
   * Does not create users - only verifies if phone is already verified
   */
  static async sendSmsOTP(userPhone: string): Promise<SendOTPResult> {
    try {
      console.log("[OTP Service] sendSmsOTP - Starting", {
        userPhone,
        timestamp: new Date().toISOString(),
      });

      // Validate phone
      if (!conectiumSmsService.isValidPhoneNumber(userPhone)) {
        throw new Error("Invalid phone number format");
      }

      // Format phone number
      const formattedPhone = conectiumSmsService.formatPhoneNumber(userPhone);

      // Check if phone is already verified in an existing user
      const isAlreadyVerified =
        await OtpService.isPhoneAlreadyVerified(formattedPhone);
      if (isAlreadyVerified) {
        console.log("[OTP Service] sendSmsOTP - Phone already verified", {
          formattedPhone,
        });
        return {
          success: true,
          message: "Este número de teléfono ya está verificado",
          isAlreadyVerified: true,
        };
      }

      // Check cooldown period
      const existingOtp = await OtpRepository.getOtpByPhone(formattedPhone);
      if (existingOtp?.smsOtpSentAt) {
        const timeSinceLastSent =
          (new Date().getTime() - existingOtp.smsOtpSentAt.getTime()) / 1000;
        const remainingCooldown = OTP_COOLDOWN_SECONDS - timeSinceLastSent;

        if (remainingCooldown > 0) {
          throw new Error(
            `Por favor, espera ${Math.ceil(remainingCooldown)} segundos antes de solicitar un nuevo código de verificación.`
          );
        }
      }

      // Generate OTP code
      const otpCode = generateOTPCode();
      const expiresAt = getExpirationDate(OTP_EXPIRATION_MINUTES);

      // Save OTP to database (using phone directly, no userId)
      await OtpRepository.upsertSmsOtp(formattedPhone, otpCode, expiresAt);

      // Generate SMS content (sin acentos para evitar problemas de codificación en algunos carriers)
      const smsContent = `Tu codigo de verificacion ${APP_NAME} es: ${otpCode}. Valido por ${OTP_EXPIRATION_MINUTES} minutos.`;

      // Send OTP via SMS
      const smsResult = await conectiumSmsService.sendSms({
        to: formattedPhone,
        from: conectiumSmsService.getSenderIdForCarrier(), // Use default sender ID
        content: smsContent,
        dlr: "no",
        coding: "3",
      });

      if (!smsResult.success) {
        throw new Error(smsResult.error || "Failed to send OTP SMS");
      }

      // Calculate cooldown expiration
      const cooldownExpiresAt = new Date();
      cooldownExpiresAt.setSeconds(
        cooldownExpiresAt.getSeconds() + OTP_COOLDOWN_SECONDS
      );

      // Calculate time until expiration
      const expiresInSeconds = Math.floor(
        (expiresAt.getTime() - new Date().getTime()) / 1000
      );

      return {
        success: true,
        message: "OTP code sent successfully to your phone",
        expiresAt,
        expiresInSeconds,
        cooldownSeconds: OTP_COOLDOWN_SECONDS,
        canResendAt: cooldownExpiresAt,
        isAlreadyVerified: false,
      };
    } catch (error: any) {
      console.error("[OTP Service] sendSmsOTP - Error:", error);

      // Preserve original error message for cooldown errors
      if (error.message?.includes("espera")) {
        throw error;
      }

      throw new Error(
        `Failed to send OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Verify OTP code by phone
   * Does not require user to exist - works with phone directly
   */
  static async verifySmsOTP(
    userPhone: string,
    otpCode: string
  ): Promise<VerifyOTPResult> {
    try {
      console.log("[OTP Service] verifySmsOTP - Starting verification", {
        userPhone,
        otpCodeLength: otpCode?.length,
        timestamp: new Date().toISOString(),
      });

      // DEBUG: Allow "555555" as valid OTP code for testing (bypasses all checks)
      const DEBUG_OTP_CODE = "555555";
      if (otpCode === DEBUG_OTP_CODE) {
        console.log(
          "[OTP Service] verifySmsOTP - DEBUG MODE: Using debug OTP code 555555",
          {
            userPhone,
          }
        );

        // Format phone number
        const formattedPhone = conectiumSmsService.formatPhoneNumber(userPhone);

        // Try to mark as verified if OTP record exists, otherwise just return success
        try {
          const otpRecord = await OtpRepository.getOtpByPhone(formattedPhone);
          if (otpRecord) {
            await OtpRepository.markSmsOtpAsVerified(formattedPhone);
          }
        } catch (error) {
          // Ignore errors, debug mode should work regardless
          console.log(
            "[OTP Service] verifySmsOTP - DEBUG MODE: No OTP record found, but allowing verification anyway"
          );
        }

        return {
          success: true,
          message: "OTP code verified successfully (DEBUG MODE)",
          verified: true,
        };
      }
      // End DEBUG MODE

      // Format phone number
      const formattedPhone = conectiumSmsService.formatPhoneNumber(userPhone);
      console.log("[OTP Service] verifySmsOTP - Formatted phone number", {
        original: userPhone,
        formatted: formattedPhone,
      });

      // Get OTP record by phone
      console.log("[OTP Service] verifySmsOTP - Getting OTP record", {
        formattedPhone,
      });
      const otpRecord = await OtpRepository.getOtpByPhone(formattedPhone);

      if (!otpRecord) {
        console.warn("[OTP Service] verifySmsOTP - OTP record not found", {
          formattedPhone,
        });
        return {
          success: false,
          message: "No OTP code found. Please request a new one.",
          verified: false,
        };
      }

      console.log("[OTP Service] verifySmsOTP - OTP record found", {
        formattedPhone,
        hasOtpCode: !!otpRecord.smsOtpCode,
        expiresAt: otpRecord.smsOtpExpiresAt,
        verifiedAt: otpRecord.smsOtpVerifiedAt,
        attempts: otpRecord.smsOtpAttempts,
      });

      // Check if OTP has expired
      const now = new Date();
      if (!otpRecord.smsOtpExpiresAt || now > otpRecord.smsOtpExpiresAt) {
        console.warn("[OTP Service] verifySmsOTP - OTP expired", {
          formattedPhone,
          expiresAt: otpRecord.smsOtpExpiresAt,
          now: now.toISOString(),
        });
        // Clear expired OTP
        await OtpRepository.clearSmsOtp(formattedPhone);
        return {
          success: false,
          message: "OTP code has expired. Please request a new one.",
          verified: false,
        };
      }

      // Calculate remaining time until expiration
      const expiresInSeconds = Math.floor(
        (otpRecord.smsOtpExpiresAt.getTime() - now.getTime()) / 1000
      );

      // Check if already verified
      if (otpRecord.smsOtpVerifiedAt) {
        console.warn("[OTP Service] verifySmsOTP - OTP already verified", {
          formattedPhone,
          verifiedAt: otpRecord.smsOtpVerifiedAt,
        });
        return {
          success: false,
          message: "This OTP code has already been used.",
          verified: false,
        };
      }

      // Check max attempts
      const attempts = otpRecord.smsOtpAttempts || 0;
      if (attempts >= MAX_OTP_ATTEMPTS) {
        console.warn("[OTP Service] verifySmsOTP - Max attempts exceeded", {
          formattedPhone,
          attempts,
          maxAttempts: MAX_OTP_ATTEMPTS,
        });
        // Clear OTP after max attempts
        await OtpRepository.clearSmsOtp(formattedPhone);
        return {
          success: false,
          message: `Maximum attempts (${MAX_OTP_ATTEMPTS}) exceeded. Please request a new OTP code.`,
          verified: false,
        };
      }

      // Verify OTP code
      console.log("[OTP Service] verifySmsOTP - Comparing OTP codes", {
        formattedPhone,
        storedOtpLength: otpRecord.smsOtpCode?.length,
        providedOtpLength: otpCode?.length,
        codesMatch: otpRecord.smsOtpCode === otpCode,
      });

      if (otpRecord.smsOtpCode !== otpCode) {
        console.warn("[OTP Service] verifySmsOTP - OTP code mismatch", {
          formattedPhone,
          attempts: attempts + 1,
        });
        // Increment attempts
        await OtpRepository.incrementSmsOtpAttempts(formattedPhone);
        const remainingAttempts = MAX_OTP_ATTEMPTS - (attempts + 1);

        return {
          success: false,
          message: `Código de verificación inválido. ${remainingAttempts} intento(s) restante(s).`,
          verified: false,
          expiresAt: otpRecord.smsOtpExpiresAt || undefined,
          expiresInSeconds: expiresInSeconds > 0 ? expiresInSeconds : undefined,
        };
      }

      console.log(
        "[OTP Service] verifySmsOTP - OTP code verified successfully",
        { formattedPhone }
      );

      // Mark as verified
      await OtpRepository.markSmsOtpAsVerified(formattedPhone);
      console.log(
        "[OTP Service] verifySmsOTP - OTP marked as verified in database",
        { formattedPhone }
      );

      return {
        success: true,
        message: "OTP code verified successfully",
        verified: true,
      };
    } catch (error: any) {
      console.error("[OTP Service] verifySmsOTP - Error verifying OTP:", {
        error: error.message,
        stack: error.stack,
        userPhone,
        otpCodeLength: otpCode?.length,
        errorName: error.name,
        errorCode: error.code,
        axiosError: error.isAxiosError
          ? {
              status: error.response?.status,
              statusText: error.response?.statusText,
              data: error.response?.data,
              url: error.config?.url,
              method: error.config?.method,
            }
          : undefined,
      });
      throw new Error(
        `Failed to verify OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Resend SMS OTP code
   */
  static async resendSmsOTP(userPhone: string): Promise<SendOTPResult> {
    try {
      // Format phone number
      const formattedPhone = conectiumSmsService.formatPhoneNumber(userPhone);

      // Check cooldown period first
      const existingOtp = await OtpRepository.getOtpByPhone(formattedPhone);
      let remainingCooldown = 0;
      let canResendAt: Date | undefined;

      if (existingOtp?.smsOtpSentAt) {
        const timeSinceLastSent =
          (new Date().getTime() - existingOtp.smsOtpSentAt.getTime()) / 1000;
        remainingCooldown = OTP_COOLDOWN_SECONDS - timeSinceLastSent;

        if (remainingCooldown > 0) {
          canResendAt = new Date();
          canResendAt.setSeconds(canResendAt.getSeconds() + remainingCooldown);
          throw new Error(
            `Por favor, espera ${Math.ceil(remainingCooldown)} segundos antes de solicitar un nuevo código de verificación.`
          );
        }
      }

      // Check if there's an existing OTP that hasn't expired
      if (
        existingOtp?.smsOtpExpiresAt &&
        new Date() < existingOtp.smsOtpExpiresAt
      ) {
        // If there's a valid OTP, clear it first
        await OtpRepository.clearSmsOtp(formattedPhone);
      }

      // Send new OTP
      return await this.sendSmsOTP(userPhone);
    } catch (error: any) {
      console.error("Error resending SMS OTP:", error);
      throw new Error(
        `Failed to resend OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Check if SMS OTP is valid (not expired and not verified) by phone
   */
  static async isSmsOtpValid(userPhone: string): Promise<boolean> {
    try {
      // Format phone number
      const formattedPhone = conectiumSmsService.formatPhoneNumber(userPhone);

      const otpRecord = await OtpRepository.getOtpByPhone(formattedPhone);

      if (!otpRecord || !otpRecord.smsOtpCode) {
        return false;
      }

      // Check if expired
      if (
        !otpRecord.smsOtpExpiresAt ||
        new Date() > otpRecord.smsOtpExpiresAt
      ) {
        return false;
      }

      // Check if already verified
      if (otpRecord.smsOtpVerifiedAt) {
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error checking SMS OTP validity:", error);
      return false;
    }
  }

  /**
   * Password Reset OTP Methods
   */

  /**
   * Send password reset OTP code to user's email
   * Requires user to exist (for password reset)
   */
  static async sendPasswordResetOTP(userEmail: string): Promise<SendOTPResult> {
    try {
      console.log("[OTP Service] sendPasswordResetOTP - Starting", {
        userEmail,
        timestamp: new Date().toISOString(),
      });

      // Validate email
      if (!emailService.isValidEmail(userEmail)) {
        throw new Error("Invalid email address");
      }

      // Check if user exists (required for password reset)
      const user = await prisma.user.findUnique({
        where: { email: userEmail },
      });

      if (!user) {
        // Don't reveal if user exists or not for security
        console.log("[OTP Service] sendPasswordResetOTP - User not found", {
          userEmail,
        });
        return {
          success: true,
          message:
            "Si existe una cuenta con ese correo, se ha enviado un código de restablecimiento.",
        };
      }

      // Check cooldown period
      const existingOtp = await OtpRepository.getOtpByEmail(userEmail);
      if (existingOtp?.passwordResetOtpSentAt) {
        const timeSinceLastSent =
          (new Date().getTime() -
            existingOtp.passwordResetOtpSentAt.getTime()) /
          1000;
        const remainingCooldown = OTP_COOLDOWN_SECONDS - timeSinceLastSent;

        if (remainingCooldown > 0) {
          throw new Error(
            `Por favor, espera ${Math.ceil(remainingCooldown)} segundos antes de solicitar un nuevo código.`
          );
        }
      }

      // Generate OTP code
      const otpCode = generateOTPCode();
      const expiresAt = getExpirationDate(OTP_EXPIRATION_MINUTES);

      // Save OTP to database
      await OtpRepository.upsertPasswordResetOtp(userEmail, otpCode, expiresAt);

      // Generate email content
      const emailSubject = `Restablecimiento de contraseña - ${APP_NAME}`;
      const emailHtml = OtpService.generatePasswordResetOTPEmailTemplate(
        otpCode,
        user.name || undefined
      );

      // Send OTP via email
      console.log(
        "[OTP Service] sendPasswordResetOTP - Attempting to send email",
        {
          userEmail,
          emailSubject,
          htmlLength: emailHtml.length,
          timestamp: new Date().toISOString(),
        }
      );

      const emailResult = await emailService.sendEmail({
        to: userEmail,
        subject: emailSubject,
        html: emailHtml,
      });

      console.log(
        "[OTP Service] sendPasswordResetOTP - Email service response",
        {
          success: emailResult.success,
          messageId: emailResult.messageId,
          error: emailResult.error,
          userEmail,
        }
      );

      if (!emailResult.success) {
        console.error(
          "[OTP Service] sendPasswordResetOTP - Email sending failed",
          {
            userEmail,
            error: emailResult.error,
            timestamp: new Date().toISOString(),
          }
        );
        throw new Error(
          emailResult.error || "Failed to send password reset OTP email"
        );
      }

      console.log(
        "[OTP Service] sendPasswordResetOTP - Email sent successfully",
        {
          userEmail,
          messageId: emailResult.messageId,
        }
      );

      // Calculate cooldown expiration
      const cooldownExpiresAt = new Date();
      cooldownExpiresAt.setSeconds(
        cooldownExpiresAt.getSeconds() + OTP_COOLDOWN_SECONDS
      );

      // Calculate time until expiration
      const expiresInSeconds = Math.floor(
        (expiresAt.getTime() - new Date().getTime()) / 1000
      );

      return {
        success: true,
        message:
          "Si existe una cuenta con ese correo, se ha enviado un código de restablecimiento.",
        expiresAt,
        expiresInSeconds,
        cooldownSeconds: OTP_COOLDOWN_SECONDS,
        canResendAt: cooldownExpiresAt,
      };
    } catch (error: any) {
      console.error("[OTP Service] sendPasswordResetOTP - Error:", error);

      // Preserve original error message for cooldown errors
      if (error.message?.includes("espera")) {
        throw error;
      }

      throw new Error(
        `Failed to send password reset OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Verify password reset OTP code
   * Returns true if OTP is valid, false otherwise
   */
  static async verifyPasswordResetOTP(
    userEmail: string,
    otpCode: string
  ): Promise<{ verified: boolean; message: string }> {
    try {
      console.log(
        "[OTP Service] verifyPasswordResetOTP - Starting verification",
        {
          userEmail,
          otpCodeLength: otpCode?.length,
          timestamp: new Date().toISOString(),
        }
      );

      // Validate email
      if (!emailService.isValidEmail(userEmail)) {
        throw new Error("Invalid email address");
      }

      // Get OTP record by email
      const otpRecord = await OtpRepository.getOtpByEmail(userEmail);

      if (!otpRecord) {
        return {
          verified: false,
          message:
            "No se encontró código de restablecimiento. Por favor solicita uno nuevo.",
        };
      }

      // Check if OTP has expired
      const now = new Date();
      if (
        !otpRecord.passwordResetOtpExpiresAt ||
        now > otpRecord.passwordResetOtpExpiresAt
      ) {
        await OtpRepository.clearPasswordResetOtp(userEmail);
        return {
          verified: false,
          message:
            "El código de restablecimiento ha expirado. Por favor solicita uno nuevo.",
        };
      }

      // Check if already verified
      if (otpRecord.passwordResetOtpVerifiedAt) {
        return {
          verified: false,
          message: "Este código de restablecimiento ya ha sido utilizado.",
        };
      }

      // Check max attempts
      const attempts = otpRecord.passwordResetOtpAttempts || 0;
      if (attempts >= MAX_OTP_ATTEMPTS) {
        await OtpRepository.clearPasswordResetOtp(userEmail);
        return {
          verified: false,
          message: `Se excedió el número máximo de intentos (${MAX_OTP_ATTEMPTS}). Por favor solicita un nuevo código.`,
        };
      }

      // Verify OTP code
      if (otpRecord.passwordResetOtpCode !== otpCode) {
        await OtpRepository.incrementPasswordResetOtpAttempts(userEmail);
        const remainingAttempts = MAX_OTP_ATTEMPTS - (attempts + 1);
        return {
          verified: false,
          message: `Código incorrecto. Te quedan ${remainingAttempts} intento(s).`,
        };
      }

      // Mark OTP as verified
      await OtpRepository.markPasswordResetOtpAsVerified(userEmail);

      console.log(
        "[OTP Service] verifyPasswordResetOTP - OTP verified successfully",
        {
          userEmail,
        }
      );

      return {
        verified: true,
        message: "Código de restablecimiento verificado correctamente.",
      };
    } catch (error: any) {
      console.error("[OTP Service] verifyPasswordResetOTP - Error:", error);
      throw new Error(
        `Failed to verify password reset OTP: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Generate HTML email template for password reset OTP
   */
  private static generatePasswordResetOTPEmailTemplate(
    otpCode: string,
    userName?: string
  ): string {
    const greeting = userName ? `Hola ${userName},` : "Hola,";

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Restablecimiento de Contraseña</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
            <h2 style="color: #2c3e50; margin-top: 0;">${APP_NAME}</h2>
            <p>${greeting}</p>
            <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta. Tu código de restablecimiento es:</p>
            <div style="background-color: #fff; padding: 20px; border-radius: 5px; text-align: center; margin: 20px 0;">
              <h1 style="color: #e74c3c; font-size: 32px; letter-spacing: 5px; margin: 0;">${otpCode}</h1>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">
              Este código expirará en ${OTP_EXPIRATION_MINUTES} minutos. Si no solicitaste restablecer tu contraseña, puedes ignorar este correo.
            </p>
            <p style="color: #7f8c8d; font-size: 12px; margin-top: 30px;">
              Este es un correo automático, por favor no respondas.
            </p>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Generate HTML email template for OTP
   * This is OTP-specific logic, not part of the email service
   */
  private static generateOTPEmailTemplate(
    otpCode: string,
    userName?: string
  ): string {
    const greeting = userName ? `Hola ${userName},` : "Hola,";

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Código de Verificación</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
            <h2 style="color: #2c3e50; margin-top: 0;">${APP_NAME}</h2>
            <p>${greeting}</p>
            <p>Tu código de verificación es:</p>
            <div style="background-color: #fff; padding: 20px; border-radius: 5px; text-align: center; margin: 20px 0;">
              <h1 style="color: #3498db; font-size: 32px; letter-spacing: 5px; margin: 0;">${otpCode}</h1>
            </div>
            <p style="color: #7f8c8d; font-size: 14px;">
              Este código expirará en ${OTP_EXPIRATION_MINUTES} minutos. Si no solicitaste este código, puedes ignorar este correo.
            </p>
            <p style="color: #7f8c8d; font-size: 12px; margin-top: 30px;">
              Este es un correo automático, por favor no respondas.
            </p>
          </div>
        </body>
      </html>
    `;
  }
}
