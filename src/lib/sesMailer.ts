import {
  SESClient,
  SendEmailCommand,
  SendEmailCommandInput,
} from "@aws-sdk/client-ses";
import { TemplateEngine, TemplateData } from "./templateEngine";

// Initialize SES client
const sesClient = new SESClient({
  region: process.env.AWS_REGION || "us-east-2",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

export interface EmailOptions {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  from?: string;
  replyTo?: string;
  subject: string;
  template?: string;
  templateData?: TemplateData;
  html?: string;
  text?: string;
}

export class SESMailer {
  private static defaultFrom = "Creditivoo <info@whaledigitals.com>";
  private static defaultReplyTo = process.env.SES_REPLY_TO_EMAIL || " ";

  /**
   * Send an email using a template
   */
  static async sendTemplateEmail(
    options: EmailOptions & {
      template: string;
      templateData: TemplateData;
    }
  ): Promise<void> {
    const { template, templateData, ...emailOptions } = options;

    const html = await TemplateEngine.render(template, templateData);

    await this.sendEmail({
      ...emailOptions,
      html,
    });
  }

  /**
   * Send a custom HTML email
   */
  static async sendHtmlEmail(options: EmailOptions): Promise<void> {
    const { html, ...emailOptions } = options;

    if (!html) {
      throw new Error("HTML content is required for sendHtmlEmail");
    }

    await this.sendEmail({
      ...emailOptions,
      html,
    });
  }

  /**
   * Send a plain text email
   */
  static async sendTextEmail(options: EmailOptions): Promise<void> {
    const { text, ...emailOptions } = options;

    if (!text) {
      throw new Error("Text content is required for sendTextEmail");
    }

    await this.sendEmail({
      ...emailOptions,
      text,
    });
  }

  /**
   * Core email sending method
   */
  private static async sendEmail(options: EmailOptions): Promise<void> {
    const {
      to,
      cc,
      bcc,
      from = this.defaultFrom,
      replyTo = this.defaultReplyTo,
      subject,
      html,
      text,
    } = options;

    // Prepare recipients
    const toAddresses = Array.isArray(to) ? to : [to];
    const ccAddresses = cc ? (Array.isArray(cc) ? cc : [cc]) : undefined;
    const bccAddresses = bcc ? (Array.isArray(bcc) ? bcc : [bcc]) : undefined;

    const emailParams: SendEmailCommandInput = {
      Source: from,
      Destination: {
        ToAddresses: toAddresses,
        ...(ccAddresses && { CcAddresses: ccAddresses }),
        ...(bccAddresses && { BccAddresses: bccAddresses }),
      },
      Message: {
        Subject: {
          Data: subject,
          Charset: "UTF-8",
        },
        Body: {
          ...(html && {
            Html: {
              Data: html,
              Charset: "UTF-8",
            },
          }),
          ...(text && {
            Text: {
              Data: text,
              Charset: "UTF-8",
            },
          }),
        },
      },
      ReplyToAddresses: [replyTo],
    };

    try {
      const command = new SendEmailCommand(emailParams);
      await sesClient.send(command);

      console.log(`✅ Email sent successfully to: ${toAddresses.join(", ")}`);
    } catch (error) {
      console.error("❌ Failed to send email:", error);
      throw new Error(
        `Failed to send email: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }
 
  /**
   * Send password reset email 
   */
  static async sendPasswordResetEmail(
    to: string,
    resetToken: string,
    resetUrl: string,
    userName?: string | undefined
  ): Promise<void> {
    await this.sendTemplateEmail({
      to,
      subject: "Restablecer Contraseña - Creditivoo",
      template: "password-reset",
      templateData: {
        nombre_usuario: userName || "Usuario",
        reset_url: `${resetUrl}?token=${resetToken}`,
        email_usuario: to,
      },
    });
  }

  /**
   * Send payment reminder email
   */
  static async sendPaymentReminderEmail(
    to: string,
    customerName: string,
    paymentDate: string,
    amount: string,
    dueDate: string
  ): Promise<void> {
    await this.sendTemplateEmail({
      to,
      subject: "Recordatorio de Pago - Daccell",
      template: "payment-reminder",
      templateData: {
        customerName,
        paymentDate,
        amount,
        dueDate,
      },
    });
  }

  /**
   * Send device locked notification
   */
  static async sendDeviceLockedEmail(
    to: string,
    customerName: string,
    deviceIds: string[],
    unlockUrl: string
  ): Promise<void> {
    await this.sendTemplateEmail({
      to,
      subject: "Dispositivos Bloqueados - Daccell",
      template: "device-locked",
      templateData: {
        customerName,
        deviceIds,
        unlockUrl,
      },
    });
  }

  /**
   * Send welcome email
   */
  static async sendWelcomeEmail(
    to: string,
    customerName: string,
    loginUrl: string
  ): Promise<void> {
    await this.sendTemplateEmail({
      to,
      subject: "¡Bienvenido a Daccell!",
      template: "welcome",
      templateData: {
        customerName,
        loginUrl,
      },
    });
  }

  /**
   * Send generic email with custom content
   */
  static async sendGenericEmail(
    to: string,
    title: string,
    message: string,
    actionUrl?: string,
    actionText?: string
  ): Promise<void> {
    await this.sendTemplateEmail({
      to,
      subject: title,
      template: "generic",
      templateData: {
        title,
        message,
        actionUrl,
        actionText,
      },
    });
  }

  /**
   * Verify email configuration
   */
  static async verifyConfiguration(): Promise<boolean> {
    try {
      // Try to send a test email to verify configuration
      const testParams: SendEmailCommandInput = {
        Source: this.defaultFrom,
        Destination: {
          ToAddresses: ["test@example.com"],
        },
        Message: {
          Subject: {
            Data: "Test Email",
            Charset: "UTF-8",
          },
          Body: {
            Text: {
              Data: "This is a test email to verify SES configuration.",
              Charset: "UTF-8",
            },
          },
        },
      };

      const command = new SendEmailCommand(testParams);
      await sesClient.send(command);
      return true;
    } catch (error) {
      console.error("SES configuration verification failed:", error);
      return false;
    }
  }
}
