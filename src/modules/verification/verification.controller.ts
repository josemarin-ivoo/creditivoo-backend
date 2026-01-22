import { Request, Response } from "express";
import { TwilioVerifyService } from "@lib/integrations/twilio";

const twilioVerifyService = new TwilioVerifyService();

export class VerificationController {
  /**
   * Send verification code to phone number
   */
  public static async sendVerificationCode(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { phoneNumber, channel = "whatsapp" } = req.body;

      if (!phoneNumber) {
        res.status(400).json({ message: "Phone number is required" });
        return;
      }

      // Validate phone number format
      if (!twilioVerifyService.isValidPhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }

      // Format phone number to E.164
      const formattedPhone = twilioVerifyService.formatPhoneNumber(phoneNumber);

      // Send verification code
      const result = await twilioVerifyService.sendVerificationCode(
        formattedPhone,
        channel
      );

      res.status(200).json({
        message: "Verification code sent successfully",
        status: result.status,
        sid: result.sid,
      });
    } catch (error: any) {
      console.error("Error sending verification code:", error);
      res.status(500).json({
        message: "Failed to send verification code",
        error: error.message,
      });
    }
  }

  /**
   * Verify phone number with OTP code
   */
  public static async verifyPhoneNumber(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { phoneNumber, code } = req.body;

      if (!phoneNumber || !code) {
        res
          .status(400)
          .json({ message: "Phone number and verification code are required" });
        return;
      }

      // Validate phone number format
      if (!twilioVerifyService.isValidPhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }

      // Format phone number to E.164
      const formattedPhone = twilioVerifyService.formatPhoneNumber(phoneNumber);

      // Check verification code
      const result = await twilioVerifyService.checkVerificationCode(
        formattedPhone,
        code
      );

      if (result.valid) {
        res.status(200).json({
          message: "Phone number verified successfully",
          verified: true,
          status: result.status,
        });
      } else {
        res.status(400).json({
          message: "Invalid verification code",
          verified: false,
          status: result.status,
        });
      }
    } catch (error: any) {
      console.error("Error verifying phone number:", error);
      res.status(500).json({
        message: "Failed to verify phone number",
        error: error.message,
      });
    }
  }

  /**
   * Verify customer number (existing endpoint enhancement)
   */
  public static async verifyCustomerNumber(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { phoneNumber, code } = req.body;

      if (!phoneNumber) {
        res.status(400).json({ message: "Phone number is required" });
        return;
      }

      // If no code provided, send verification code
      if (!code) {
        // Validate phone number format
        if (!twilioVerifyService.isValidPhoneNumber(phoneNumber)) {
          res.status(400).json({ message: "Invalid phone number format" });
          return;
        }

        // Format phone number to E.164
        const formattedPhone =
          twilioVerifyService.formatPhoneNumber(phoneNumber);

        // Send verification code
        const result =
          await twilioVerifyService.sendVerificationCode(formattedPhone);

        res.status(200).json({
          message: "Verification code sent successfully",
          status: result.status,
          sid: result.sid,
          requiresVerification: true,
        });
        return;
      }

      // If code provided, verify it
      // Validate phone number format
      if (!twilioVerifyService.isValidPhoneNumber(phoneNumber)) {
        res.status(400).json({ message: "Invalid phone number format" });
        return;
      }

      // Format phone number to E.164
      const formattedPhone = twilioVerifyService.formatPhoneNumber(phoneNumber);

      // Check verification code
      const result = await twilioVerifyService.checkVerificationCode(
        formattedPhone,
        code
      );

      if (result.valid) {
        res.status(200).json({
          message: "Customer number verified successfully",
          verified: true,
          status: result.status,
        });
      } else {
        res.status(400).json({
          message: "Invalid verification code",
          verified: false,
          status: result.status,
        });
      }
    } catch (error: any) {
      console.error("Error verifying customer number:", error);
      res.status(500).json({
        message: "Failed to verify customer number",
        error: error.message,
      });
    }
  }
}
