import { Request, Response } from "express";
import { OtpService } from "./otp.service";
import prisma from "../../prisma/client";

export class OtpController {
  /**
   * Send OTP code to user's email
   * Works for both registered and unregistered users
   * @route POST /api/otp/send
   */
  public static async sendOTP(req: Request, res: Response): Promise<void> {
    console.log("[OTP Controller] sendOTP - Request received", {
      method: req.method,
      path: req.path,
      body: { email: req.body.email },
      timestamp: new Date().toISOString(),
    });

    try {
      const { email } = req.body;

      if (!email) {
        console.warn("[OTP Controller] sendOTP - Email missing in request");
        res.status(400).json({ message: "Email is required" });
        return;
      }

      console.log("[OTP Controller] sendOTP - Calling OtpService.sendEmailOTP", {
        email,
        timestamp: new Date().toISOString(),
      });

      const result = await OtpService.sendEmailOTP(email);

      console.log("[OTP Controller] sendOTP - Success", {
        email,
        success: result.success,
        timestamp: new Date().toISOString(),
      });

      res.status(200).json({
        message: result.message,
        expiresAt: result.expiresAt,
        expiresInSeconds: result.expiresInSeconds,
        cooldownSeconds: result.cooldownSeconds,
        canResendAt: result.canResendAt,
        isAlreadyVerified: result.isAlreadyVerified,
      });
    } catch (error: any) {
      console.error("[OTP Controller] Error in sendOTP:", {
        errorMessage: error.message,
        errorStack: error.stack,
        errorName: error.name,
        errorCode: error.code,
        timestamp: new Date().toISOString(),
        email: req.body.email,
      });
      
      // Check if user is already registered
      if (error.message?.includes("Ya existe un usuario registrado")) {
        res.status(409).json({
          message: error.message,
          error: "User already registered",
          code: "USER_ALREADY_REGISTERED",
        });
        return;
      }
      
      // Check if it's a cooldown error - check multiple patterns
      const errorMessage = error.message || "";
      const cooldownMatch = errorMessage.match(/espera (\d+) segundos|wait (\d+) seconds/i);
      if (cooldownMatch) {
        const remainingSeconds = parseInt(cooldownMatch[1] || cooldownMatch[2]);
        const canResendAt = new Date();
        canResendAt.setSeconds(canResendAt.getSeconds() + remainingSeconds);
        
        res.status(429).json({
          message: error.message,
          error: "Cooldown active",
          cooldownSeconds: remainingSeconds,
          canResendAt: canResendAt,
        });
        return;
      }
      
      // Check if it's a validation error (invalid email format)
      if (error.message?.includes("Invalid email address")) {
        res.status(400).json({
          message: error.message,
          error: "Invalid email address",
        });
        return;
      }
      
      res.status(500).json({
        message: "Failed to send OTP",
        error: error.message,
      });
    }
  }

  /**
   * Verify OTP code
   * Works for both registered and unregistered users
   * @route POST /api/otp/verify
   */
  public static async verifyOTP(req: Request, res: Response): Promise<void> {
    try {
      const { email, otpCode } = req.body;

      console.log("[OTP Controller] verifyOTP - Request received", {
        email,
        otpCodeLength: otpCode?.toString().length,
        timestamp: new Date().toISOString(),
      });

      if (!email) {
        console.warn("[OTP Controller] verifyOTP - Email missing");
        res.status(400).json({ message: "Email is required" });
        return;
      }

      if (!otpCode) {
        console.warn("[OTP Controller] verifyOTP - OTP code missing", { email });
        res.status(400).json({ message: "OTP code is required" });
        return;
      }

      console.log("[OTP Controller] verifyOTP - Calling service", { email });
      const result = await OtpService.verifyEmailOTP(
        email,
        otpCode.toString()
      );
      console.log("[OTP Controller] verifyOTP - Service response", {
        email,
        verified: result.verified,
        hasToken: !!result.token,
      });

      if (result.verified) {
        res.status(200).json({
          message: result.message,
          verified: true,
        });
      } else {
        res.status(400).json({
          message: result.message,
          verified: false,
          expiresAt: result.expiresAt,
          expiresInSeconds: result.expiresInSeconds,
        });
      }
    } catch (error: any) {
      console.error("[OTP Controller] verifyOTP - Error:", {
        error: error.message,
        stack: error.stack,
        email: req.body?.email,
        errorName: error.name,
        errorCode: error.code,
        axiosError: error.isAxiosError ? {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          url: error.config?.url,
          method: error.config?.method,
        } : undefined,
      });
      res.status(500).json({
        message: "Failed to verify OTP",
        error: error.message,
      });
    }
  }

  /**
   * Resend OTP code
   * Works for both registered and unregistered users
   * @route POST /api/otp/resend
   */
  public static async resendOTP(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      if (!email) {
        res.status(400).json({ message: "Email is required" });
        return;
      }

      const result = await OtpService.resendEmailOTP(email);

      res.status(200).json({
        message: result.message,
        expiresAt: result.expiresAt,
        expiresInSeconds: result.expiresInSeconds,
        cooldownSeconds: result.cooldownSeconds,
        canResendAt: result.canResendAt,
        isAlreadyVerified: result.isAlreadyVerified,
      });
    } catch (error: any) {
      console.error("Error in resendOTP:", error);
      
      // Check if user is already registered
      if (error.message?.includes("Ya existe un usuario registrado")) {
        res.status(409).json({
          message: error.message,
          error: "User already registered",
          code: "USER_ALREADY_REGISTERED",
        });
        return;
      }
      
      // Check if it's a cooldown error - check multiple patterns
      const errorMessage = error.message || "";
      const cooldownMatch = errorMessage.match(/espera (\d+) segundos|wait (\d+) seconds/i);
      if (cooldownMatch) {
        const remainingSeconds = parseInt(cooldownMatch[1] || cooldownMatch[2]);
        const canResendAt = new Date();
        canResendAt.setSeconds(canResendAt.getSeconds() + remainingSeconds);
        
        res.status(429).json({
          message: error.message,
          error: "Cooldown active",
          cooldownSeconds: remainingSeconds,
          canResendAt: canResendAt,
        });
        return;
      }
      
      // Check if it's a validation error (invalid email format)
      if (error.message?.includes("Invalid email address")) {
        res.status(400).json({
          message: error.message,
          error: "Invalid email address",
        });
        return;
      }
      
      res.status(500).json({
        message: "Failed to resend OTP",
        error: error.message,
      });
    }
  }

  /**
   * Check if OTP is valid (not expired and not verified) by email
   * @route GET /api/otp/status/:email
   */
  public static async checkOtpStatus(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { email } = req.params;

      if (!email) {
        res.status(400).json({ message: "Email is required" });
        return;
      }

      const isValid = await OtpService.isOtpValid(email);

      res.status(200).json({
        isValid,
        message: isValid
          ? "OTP is valid"
          : "OTP is not valid (expired, verified, or not found)",
      });
    } catch (error: any) {
      console.error("Error in checkOtpStatus:", error);
      res.status(500).json({
        message: "Failed to check OTP status",
        error: error.message,
      });
    }
  }

  /**
   * Send OTP code to user's phone via SMS
   * Works for both registered and unregistered users
   * @route POST /api/otp/send-sms
   */
  public static async sendSmsOTP(req: Request, res: Response): Promise<void> {
    try {
      const { phone } = req.body;

      if (!phone) {
        res.status(400).json({ message: "Phone is required" });
        return;
      }

      const result = await OtpService.sendSmsOTP(phone);

      res.status(200).json({
        message: result.message,
        expiresAt: result.expiresAt,
        expiresInSeconds: result.expiresInSeconds,
        cooldownSeconds: result.cooldownSeconds,
        canResendAt: result.canResendAt,
        isAlreadyVerified: result.isAlreadyVerified,
      });
    } catch (error: any) {
      console.error("Error in sendSmsOTP:", error);
      
      // Check if user is already registered
      if (error.message?.includes("Ya existe un usuario registrado")) {
        res.status(409).json({
          message: error.message,
          error: "User already registered",
          code: "USER_ALREADY_REGISTERED",
        });
        return;
      }
      
      // Check if it's a cooldown error - check multiple patterns
      const errorMessage = error.message || "";
      const cooldownMatch = errorMessage.match(/espera (\d+) segundos|wait (\d+) seconds/i);
      if (cooldownMatch) {
        const remainingSeconds = parseInt(cooldownMatch[1] || cooldownMatch[2]);
        const canResendAt = new Date();
        canResendAt.setSeconds(canResendAt.getSeconds() + remainingSeconds);
        
        res.status(429).json({
          message: error.message,
          error: "Cooldown active",
          cooldownSeconds: remainingSeconds,
          canResendAt: canResendAt,
        });
        return;
      }
      
      // Check if it's a validation error (invalid phone format)
      if (error.message?.includes("Invalid phone number format")) {
        res.status(400).json({
          message: error.message,
          error: "Invalid phone number format",
        });
        return;
      }
      
      res.status(500).json({
        message: "Failed to send OTP",
        error: error.message,
      });
    }
  }

  /**
   * Verify OTP code by phone
   * Works for both registered and unregistered users
   * @route POST /api/otp/verify-sms
   */
  public static async verifySmsOTP(req: Request, res: Response): Promise<void> {
    try {
      const { phone, otpCode } = req.body;

      console.log("[OTP Controller] verifySmsOTP - Request received", {
        phone,
        otpCodeLength: otpCode?.toString().length,
        timestamp: new Date().toISOString(),
      });

      if (!phone) {
        console.warn("[OTP Controller] verifySmsOTP - Phone missing");
        res.status(400).json({ message: "Phone is required" });
        return;
      }

      if (!otpCode) {
        console.warn("[OTP Controller] verifySmsOTP - OTP code missing", { phone });
        res.status(400).json({ message: "OTP code is required" });
        return;
      }

      console.log("[OTP Controller] verifySmsOTP - Calling service", { phone });
      const result = await OtpService.verifySmsOTP(
        phone,
        otpCode.toString()
      );
      console.log("[OTP Controller] verifySmsOTP - Service response", {
        phone,
        verified: result.verified,
        hasToken: !!result.token,
      });

      if (result.verified) {
        res.status(200).json({
          message: result.message,
          verified: true,
        });
      } else {
        res.status(400).json({
          message: result.message,
          verified: false,
          expiresAt: result.expiresAt,
          expiresInSeconds: result.expiresInSeconds,
        });
      }
    } catch (error: any) {
      console.error("[OTP Controller] verifySmsOTP - Error:", {
        error: error.message,
        stack: error.stack,
        phone: req.body?.phone,
        errorName: error.name,
        errorCode: error.code,
        axiosError: error.isAxiosError ? {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          url: error.config?.url,
          method: error.config?.method,
        } : undefined,
      });
      res.status(500).json({
        message: "Failed to verify OTP",
        error: error.message,
      });
    }
  }

  /**
   * Resend OTP code via SMS
   * Works for both registered and unregistered users
   * @route POST /api/otp/resend-sms
   */
  public static async resendSmsOTP(req: Request, res: Response): Promise<void> {
    try {
      const { phone } = req.body;

      if (!phone) {
        res.status(400).json({ message: "Phone is required" });
        return;
      }

      const result = await OtpService.resendSmsOTP(phone);

      res.status(200).json({
        message: result.message,
        expiresAt: result.expiresAt,
        expiresInSeconds: result.expiresInSeconds,
        cooldownSeconds: result.cooldownSeconds,
        canResendAt: result.canResendAt,
        isAlreadyVerified: result.isAlreadyVerified,
      });
    } catch (error: any) {
      console.error("Error in resendSmsOTP:", error);
      
      // Check if user is already registered
      if (error.message?.includes("Ya existe un usuario registrado")) {
        res.status(409).json({
          message: error.message,
          error: "User already registered",
          code: "USER_ALREADY_REGISTERED",
        });
        return;
      }
      
      // Check if it's a cooldown error
      const cooldownMatch = error.message?.match(/wait (\d+) seconds/);
      if (cooldownMatch) {
        const remainingSeconds = parseInt(cooldownMatch[1]);
        const canResendAt = new Date();
        canResendAt.setSeconds(canResendAt.getSeconds() + remainingSeconds);
        
        res.status(429).json({
          message: error.message,
          error: "Cooldown active",
          cooldownSeconds: remainingSeconds,
          canResendAt: canResendAt,
        });
        return;
      }
      
      res.status(500).json({
        message: "Failed to resend OTP",
        error: error.message,
      });
    }
  }

  /**
   * Check if SMS OTP is valid (not expired and not verified) by phone
   * @route GET /api/otp/status-sms/:phone
   */
  public static async checkSmsOtpStatus(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { phone } = req.params;

      if (!phone) {
        res.status(400).json({ message: "Phone is required" });
        return;
      }

      const isValid = await OtpService.isSmsOtpValid(phone);

      res.status(200).json({
        isValid,
        message: isValid
          ? "OTP is valid"
          : "OTP is not valid (expired, verified, or not found)",
      });
    } catch (error: any) {
      console.error("Error in checkSmsOtpStatus:", error);
      res.status(500).json({
        message: "Failed to check OTP status",
        error: error.message,
      });
    }
  }
}

