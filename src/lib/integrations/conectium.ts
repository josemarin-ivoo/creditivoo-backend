export interface SendSmsResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface SmsOptions {
  to: string; // Phone number (e.g., "584121234567")
  from: string; // Sender ID (e.g., "456225" for Movistar, "12178828" for Movilnet)
  content: string; // SMS message content
  dlr?: string; // Delivery receipt: "yes" or "no" (default: "no")
  coding?: string; // Character coding: "1" (GSM 7-bit), "2" (UCS-2), "3" (UTF-8) (default: "3")
}

export interface ConectiumConfig {
  apiUrl: string;
  username: string;
  password: string;
  defaultFrom?: string; // Default sender ID
  defaultCoding?: string; // Default character coding
}

/**
 * Conectium SMS Service
 * Generic SMS service using Conectium API
 * Handles only SMS sending, no business logic
 */
export class ConectiumSmsService {
  private config: ConectiumConfig;

  constructor(config?: Partial<ConectiumConfig>) {
    this.config = {
      apiUrl:
        config?.apiUrl ||
        process.env.CONECTIUM_API_URL ||
        "https://roraima.conectium.com/secure/send",
      username: config?.username || process.env.CONECTIUM_USERNAME || "",
      password: config?.password || process.env.CONECTIUM_PASSWORD || "",
      defaultFrom:
        config?.defaultFrom || process.env.CONECTIUM_DEFAULT_FROM || "456225",
      defaultCoding:
        config?.defaultCoding || process.env.CONECTIUM_DEFAULT_CODING || "3",
    };
  }

  /**
   * Send SMS via Conectium API
   * @param options - SMS options (to, from, content, etc.)
   * @returns Promise with send result
   */
  async sendSms(options: SmsOptions): Promise<SendSmsResult> {
    if (!this.config.username || !this.config.password) {
      throw new Error(
        "CONECTIUM_USERNAME and CONECTIUM_PASSWORD are not configured"
      );
    }

    // Validate phone number format (should start with country code, e.g., "58" for Venezuela)
    if (!this.isValidPhoneNumber(options.to)) {
      throw new Error(
        "Invalid phone number format. Phone number should start with country code (e.g., 584121234567)"
      );
    }

    try {
      // Create Basic Auth header
      const credentials = process.env.CONECTIUM_PASSWORD;

      // Prepare request body
      const body = {
        to: options.to,
        from: options.from || this.config.defaultFrom,
        content: options.content,
        dlr: options.dlr || "no",
        coding: options.coding || this.config.defaultCoding,
      };

      // Send SMS
      const response = await fetch(this.config.apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Conectium sendSms error:", errorText);
        return {
          success: false,
          error: `Failed to send SMS: ${response.status} ${response.statusText}`,
        };
      }

      const responseData = await response.json().catch(() => ({}));

      return {
        success: true,
        messageId: responseData.id || responseData.messageId || undefined,
      };
    } catch (error: any) {
      console.error("Conectium sendSms error:", error);
      throw new Error(
        `Failed to send SMS: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Validate phone number format
   * Phone number should start with country code (e.g., "58" for Venezuela)
   * and be numeric only
   */
  isValidPhoneNumber(phone: string): boolean {
    // Remove any spaces, dashes, or plus signs
    const cleanedPhone = phone.replace(/[\s\-+]/g, "");

    // Check if it's numeric and has reasonable length (10-15 digits)
    const phoneRegex = /^\d{10,15}$/;
    return phoneRegex.test(cleanedPhone);
  }

  /**
   * Format phone number to include country code if missing
   * Assumes Venezuelan numbers if no country code is present
   */
  formatPhoneNumber(phone: string, countryCode: string = "58"): string {
    const cleanedPhone = phone.replace(/[\s\-+]/g, "");

    // If already starts with country code, return as is
    if (cleanedPhone.startsWith(countryCode)) {
      return cleanedPhone;
    }

    // If starts with 0, remove it and add country code
    if (cleanedPhone.startsWith("0")) {
      return countryCode + cleanedPhone.substring(1);
    }

    // Otherwise, add country code
    return countryCode + cleanedPhone;
  }

  /**
   * Get sender ID based on carrier (optional helper method)
   * This can be extended to support different carriers
   */
  getSenderIdForCarrier(carrier?: "movistar" | "movilnet" | "digitel"): string {
    switch (carrier) {
      case "movistar":
        return "456225";
      case "movilnet":
        return "12178828";
      case "digitel":
        return this.config.defaultFrom || "456225";
      default:
        return this.config.defaultFrom || "456225";
    }
  }
}
