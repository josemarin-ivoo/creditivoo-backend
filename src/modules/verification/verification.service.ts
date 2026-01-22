 
import { TwilioVerifyService } from "@lib/integrations/twilio";

const twilioVerifyService = new TwilioVerifyService();

export interface VerifyCustomerNumberResult {
  verified: boolean;
  message: string;
  status?: string;
  sid?: string;
  requiresVerification?: boolean;
}

export class VerificationService {
  /**
   * Verify customer number - sends code if no code provided, verifies if code provided
   */
  public static async verifyCustomerNumber(
    phoneNumber: string,
    code?: string
  ): Promise<VerifyCustomerNumberResult> {
    if (!phoneNumber) {
      throw new Error("Phone number is required");
    }

    // If no code provided, send verification code
    if (!code) {
      // Validate phone number format
      if (!twilioVerifyService.isValidPhoneNumber(phoneNumber)) {
        throw new Error("Invalid phone number format");
      }

      // Format phone number to E.164
      const formattedPhone =
        twilioVerifyService.formatPhoneNumber(phoneNumber);

      // Send verification code
      const result =
        await twilioVerifyService.sendVerificationCode(formattedPhone);

      return {
        verified: false,
        message: "Verification code sent successfully",
        status: result.status,
        sid: result.sid,
        requiresVerification: true,
      };
    }

    // If code provided, verify it
    // Validate phone number format
    if (!twilioVerifyService.isValidPhoneNumber(phoneNumber)) {
      throw new Error("Invalid phone number format");
    }

    // Format phone number to E.164
    const formattedPhone = twilioVerifyService.formatPhoneNumber(phoneNumber);

    // Check verification code
    const result = await twilioVerifyService.checkVerificationCode(
      formattedPhone,
      code
    );

    if (result.valid) {
      return {
        verified: true,
        message: "Customer number verified successfully",
        status: result.status,
      };
    } else {
      return {
        verified: false,
        message: "Invalid verification code",
        status: result.status,
      };
    }
  }
}

