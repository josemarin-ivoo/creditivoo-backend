import nodemailer from "nodemailer";
import { Transporter } from "nodemailer";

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
  text?: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  encryption?: "tls" | "ssl" | "none";
  from?: string;
}

/**
 * SMTP Email Service
 * Generic email service using SMTP (nodemailer)
 * Handles only email sending, no business logic
 */
export class SmtpEmailService {
  private transporter: Transporter;
  private defaultFrom: string;
  private smtpHost: string;
  private smtpPort: number;

  constructor(config?: Partial<SmtpConfig>) {
    // Trim whitespace from environment variables to avoid issues
    const smtpConfig: SmtpConfig = {
      host: (config?.host || process.env.MAIL_HOST || "").trim(),
      port: parseInt((config?.port?.toString() || process.env.MAIL_PORT || "587").trim()),
      username: (config?.username || process.env.MAIL_USERNAME || "").trim(),
      password: (config?.password || process.env.MAIL_PASSWORD || "").trim(),
      encryption: ((config?.encryption || process.env.MAIL_ENCRYPTION || "tls") as string).trim().toLowerCase() as "tls" | "ssl" | "none",
      from: (config?.from || process.env.MAIL_FROM || process.env.MAIL_USERNAME || "").trim(),
    };

    if (!smtpConfig.host || !smtpConfig.username || !smtpConfig.password) {
      throw new Error("SMTP configuration is incomplete. Please set MAIL_HOST, MAIL_USERNAME, and MAIL_PASSWORD");
    }

    // Log configuration (without password)
    console.log("[SMTP Service] Configuration loaded", {
      host: smtpConfig.host,
      port: smtpConfig.port,
      username: smtpConfig.username,
      encryption: smtpConfig.encryption,
      from: smtpConfig.from,
      hasPassword: !!smtpConfig.password,
      passwordLength: smtpConfig.password.length,
    });

    // Ensure defaultFrom is always a string
    this.defaultFrom = smtpConfig.from || smtpConfig.username || "";
    
    // Store SMTP connection details for error messages
    this.smtpHost = smtpConfig.host;
    this.smtpPort = smtpConfig.port;

    // Configure transporter based on encryption type
    const transporterConfig: any = {
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.encryption === "ssl", // true for 465, false for other ports
      auth: {
        user: smtpConfig.username,
        pass: smtpConfig.password,
      },
    };

    // Add TLS options if encryption is TLS
    if (smtpConfig.encryption === "tls") {
      transporterConfig.requireTLS = true;
      transporterConfig.tls = {
        rejectUnauthorized: false, // Allow self-signed certificates
      };
    }

    this.transporter = nodemailer.createTransport(transporterConfig);
  }

  /**
   * Send email via SMTP
   * @param options - Email options (to, subject, html, etc.)
   * @returns Promise with send result
   */
  async sendEmail(options: EmailOptions): Promise<SendEmailResult> {
    try {
      const fromEmail = options.from || this.defaultFrom;

      if (!fromEmail) {
        throw new Error("From email address is required");
      }

      // Prepare recipients
      const toAddresses = Array.isArray(options.to) ? options.to : [options.to];
      const ccAddresses = options.cc ? (Array.isArray(options.cc) ? options.cc : [options.cc]) : undefined;
      const bccAddresses = options.bcc ? (Array.isArray(options.bcc) ? options.bcc : [options.bcc]) : undefined;

      console.log("[SMTP Service] sendEmail - Attempting to send email", {
        from: fromEmail,
        to: toAddresses,
        subject: options.subject,
        hasHtml: !!options.html,
        htmlLength: options.html?.length,
        smtpHost: this.smtpHost,
        smtpPort: this.smtpPort,
        timestamp: new Date().toISOString(),
      });

      const mailOptions: any = {
        from: fromEmail,
        to: toAddresses.join(", "),
        subject: options.subject,
        html: options.html,
        ...(options.text && { text: options.text }),
        ...(options.replyTo && { replyTo: options.replyTo }),
        ...(ccAddresses && { cc: ccAddresses.join(", ") }),
        ...(bccAddresses && { bcc: bccAddresses.join(", ") }),
      };

      console.log("[SMTP Service] sendEmail - Calling transporter.sendMail", {
        mailOptions: {
          from: mailOptions.from,
          to: mailOptions.to,
          subject: mailOptions.subject,
          hasHtml: !!mailOptions.html,
        },
        timestamp: new Date().toISOString(),
      });

      const info = await this.transporter.sendMail(mailOptions);

      console.log("[SMTP Service] sendEmail - Email sent successfully", {
        messageId: info.messageId,
        to: toAddresses,
      });

      return {
        success: true,
        messageId: info.messageId,
      };
    } catch (error: any) {
      // Check for connection errors (ESOCKET with ECONNREFUSED, ETIMEDOUT, ENOTFOUND)
      const isConnectionRefused = error.code === "ECONNREFUSED" || 
                                   (error.code === "ESOCKET" && error.errno === -111) ||
                                   (error.code === "ESOCKET" && error.message?.includes("ECONNREFUSED"));
      const isTimeoutError = error.code === "ETIMEDOUT";
      const isHostNotFound = error.code === "ENOTFOUND";
      const isConnectionError = isConnectionRefused || isTimeoutError || isHostNotFound;

      console.error("[SMTP Service] sendEmail - Error details:", {
        errorCode: error.code,
        errorMessage: error.message,
        responseCode: error.responseCode,
        response: error.response,
        command: error.command,
        isAuthError: error.code === "EAUTH" || error.responseCode === 535,
        stack: error.stack,
        // Additional error details
        errno: error.errno,
        syscall: error.syscall,
        address: error.address,
        port: error.port,
        // Check for connection/timeout errors
        isConnectionError,
        isConnectionRefused,
        isTimeoutError,
        isHostNotFound,
      });

      // Provide more specific error messages
      if (error.code === "EAUTH" || error.responseCode === 535) {
        const errorMsg = "SMTP authentication failed. Please check your MAIL_USERNAME and MAIL_PASSWORD credentials. Make sure there are no extra spaces in your environment variables.";
        console.error("[SMTP Service] sendEmail - Authentication error:", errorMsg);
        return {
          success: false,
          error: errorMsg,
        };
      }

      // Connection errors
      if (isConnectionRefused) {
        const errorMsg = `SMTP connection refused. Server ${this.smtpHost}:${this.smtpPort} (${error.address || 'unknown IP'}) is not accepting connections. Please check if the SMTP server is running and accessible.`;
        console.error("[SMTP Service] sendEmail - Connection refused:", errorMsg);
        return {
          success: false,
          error: errorMsg,
        };
      }

      if (error.code === "ETIMEDOUT") {
        const errorMsg = `SMTP connection timeout. Server ${this.smtpHost}:${this.smtpPort} did not respond in time. Please check your network connection and firewall settings.`;
        console.error("[SMTP Service] sendEmail - Timeout error:", errorMsg);
        return {
          success: false,
          error: errorMsg,
        };
      }

      if (error.code === "ENOTFOUND") {
        const errorMsg = `SMTP host not found. Cannot resolve hostname: ${this.smtpHost}. Please check if the hostname is correct.`;
        console.error("[SMTP Service] sendEmail - Host not found:", errorMsg);
        return {
          success: false,
          error: errorMsg,
        };
      }

      // Generic error
      const errorMsg = error.message || "Failed to send email";
      console.error("[SMTP Service] sendEmail - Generic error:", errorMsg, {
        fullError: JSON.stringify(error, Object.getOwnPropertyNames(error)),
      });
      return {
        success: false,
        error: errorMsg,
      };
    }
  }

  /**
   * Verify SMTP connection
   * @returns Promise<boolean> - true if connection is successful
   */
  async verifyConnection(): Promise<boolean> {
    try {
      console.log("[SMTP Service] verifyConnection - Verifying SMTP connection");
      await this.transporter.verify();
      console.log("[SMTP Service] verifyConnection - Connection verified successfully");
      return true;
    } catch (error: any) {
      console.error("[SMTP Service] verifyConnection - Connection verification failed:", {
        errorCode: error.code,
        errorMessage: error.message,
        responseCode: error.responseCode,
        response: error.response,
        isAuthError: error.code === "EAUTH" || error.responseCode === 535,
      });
      return false;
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

