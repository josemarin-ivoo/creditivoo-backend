import { Resend } from "resend";

// Initialize Resend client only if API key is provided
let resend: Resend | null = null;

if (process.env.RESEND_API_KEY) {
  try {
    resend = new Resend(process.env.RESEND_API_KEY);
    console.log("Resend client initialized successfully");
  } catch (error) {
    console.warn("Failed to initialize Resend client:", error);
    resend = null;
  }
} else {
  console.warn(
    "Resend client not initialized: Missing RESEND_API_KEY environment variable"
  );
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
}

/**
 * Resend Email Service
 * Generic email service using Resend API
 * Handles only email sending, no business logic
 */
export class ResendEmailService {
  /**
   * Send email via Resend
   * @param options - Email options (to, subject, html, etc.)
   * @returns Promise with send result
   */
  async sendEmail(options: EmailOptions): Promise<SendEmailResult> {
    if (!resend) {
      throw new Error(
        "Resend client is not initialized. Please configure RESEND_API_KEY environment variable."
      );
    }

    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const fromEmail = options.from || process.env.RESEND_FROM_EMAIL || "no-reply@whaledigitals.com";

    try {
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: Array.isArray(options.to) ? options.to : [options.to],
        subject: options.subject,
        html: options.html,
        ...(options.replyTo && { reply_to: options.replyTo }),
        ...(options.cc && {
          cc: Array.isArray(options.cc) ? options.cc : [options.cc],
        }),
        ...(options.bcc && {
          bcc: Array.isArray(options.bcc) ? options.bcc : [options.bcc],
        }),
      });

      if (error) {
        console.error("Resend sendEmail error:", error);
        return {
          success: false,
          error: error.message || "Failed to send email",
        };
      }

      return {
        success: true,
        messageId: data?.id,
      };
    } catch (error: any) {
      console.error("Resend sendEmail error:", error);
      throw new Error(
        `Failed to send email: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Validate email format
   */
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

