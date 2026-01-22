import twilio from "twilio";

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Twilio Verify Service SID (for phone verification)
const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

export interface SendVerificationCodeResult {
  status: string;
  sid: string;
}

export interface CheckVerificationCodeResult {
  valid: boolean;
  status: string;
}

/**
 * Twilio Verify Service
 * Handles phone number verification using Twilio Verify API
 */
export class TwilioVerifyService {
  /**
   * Check if phone number is in valid format
   */
  isValidPhoneNumber(phoneNumber: string): boolean {
    // Basic validation - phone number should contain digits and optional + prefix
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phoneNumber.replace(/[\s\-\(\)]/g, ""));
  }

  /**
   * Format phone number to E.164 format
   * E.164 format: +[country code][number]
   */
  formatPhoneNumber(phoneNumber: string): string {
    // Remove all non-digit characters except +
    let cleaned = phoneNumber.replace(/[^\d+]/g, "");

    // If it doesn't start with +, we might need to add country code
    // For now, assume numbers without + are local and need country code
    // You may want to adjust this based on your requirements
    if (!cleaned.startsWith("+")) {
      // Default to a country code if not provided
      // You might want to make this configurable or detect it
      // For example, if you're primarily in a specific country
      const defaultCountryCode = process.env.TWILIO_DEFAULT_COUNTRY_CODE || "1";
      cleaned = `+${defaultCountryCode}${cleaned}`;
    }

    return cleaned;
  }

  /**
   * Send verification code to phone number
   * @param phoneNumber - Phone number in E.164 format
   * @param channel - Channel to send verification (sms, call, whatsapp, email)
   * @returns Promise with verification status and SID
   */
  async sendVerificationCode(
    phoneNumber: string,
    channel: "sms" | "call" | "whatsapp" | "email" = "sms"
  ): Promise<SendVerificationCodeResult> {
    if (!verifyServiceSid) {
      throw new Error("TWILIO_VERIFY_SERVICE_SID is not configured");
    }

    try {
      const verification = await twilioClient.verify.v2
        .services(verifyServiceSid)
        .verifications.create({
          to: phoneNumber,
          channel: channel,
        });

      return {
        status: verification.status,
        sid: verification.sid,
      };
    } catch (error: any) {
      console.error("Twilio sendVerificationCode error:", error);
      throw new Error(
        `Failed to send verification code: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Check verification code
   * @param phoneNumber - Phone number in E.164 format
   * @param code - Verification code to check
   * @returns Promise with verification result
   */
  async checkVerificationCode(
    phoneNumber: string,
    code: string
  ): Promise<CheckVerificationCodeResult> {
    if (!verifyServiceSid) {
      throw new Error("TWILIO_VERIFY_SERVICE_SID is not configured");
    }

    try {
      const verificationCheck = await twilioClient.verify.v2
        .services(verifyServiceSid)
        .verificationChecks.create({
          to: phoneNumber,
          code: code,
        });

      return {
        valid: verificationCheck.status === "approved",
        status: verificationCheck.status,
      };
    } catch (error: any) {
      console.error("Twilio checkVerificationCode error:", error);
      
      // Handle specific Twilio errors
      if (error.code === 20404) {
        // Verification not found or expired
        return {
          valid: false,
          status: "not_found",
        };
      }

      throw new Error(
        `Failed to check verification code: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Send SMS message (optional utility method)
   * @param to - Recipient phone number
   * @param message - Message body
   * @returns Promise with message SID
   */
  async sendSMS(
    to: string,
    message: string,
    from?: string
  ): Promise<string> {
    const fromNumber = from || process.env.TWILIO_PHONE_NUMBER;

    if (!fromNumber) {
      throw new Error("TWILIO_PHONE_NUMBER is not configured");
    }

    try {
      const messageResult = await twilioClient.messages.create({
        body: message,
        to: to,
        from: fromNumber,
      });

      return messageResult.sid;
    } catch (error: any) {
      console.error("Twilio sendSMS error:", error);
      throw new Error(`Failed to send SMS: ${error.message || "Unknown error"}`);
    }
  }
}

