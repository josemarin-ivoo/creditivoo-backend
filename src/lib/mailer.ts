import nodemailer from "nodemailer";
import { SESMailer } from "./sesMailer";

// Reusable email transporter for the sender email
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "info@whaledigitals.com", // Sender email
    pass: process.env.GMAIL_PASSWORD, // Password from environment variables
  },
});

// Generic function to send an email
export async function sendEmail({
  from = "info@whaledigitals.com", // Default sender email
  to,
  cc, // Add CC support
  subject,
  html,
}: {
  from?: string; // Sender email (optional, default set above)
  to: string; // Recipient email
  cc?: string; // CC email address (optional)
  subject: string; // Email subject
  html: string; // Email content in HTML format
}): Promise<void> {
  const mailOptions = {
    from, // Sender email
    to, // Recipient email
    cc, // CC recipient
    subject, // Subject line
    html, // Email body
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(
      `Email sent from ${from} to ${to} successfully. CC: ${cc || "None"}`
    );
  } catch (error) {
    console.error(
      `Failed to send email from ${from} to ${to}. CC: ${cc || "None"}`,
      error
    );
  }
}

export async function sendLockDevicesEmail(
  androidIds: string[]
): Promise<void> {
  // const emailContent = `
  //     <h3>Bloqueos por Android IDs</h3>
  //     <p>Los siguientes android ids han sido bloqueados automaticamente por falta de pago:</p>
  //     <ul>
  //       ${androidIds.map((id) => `<li>${id}</li>`).join("")}
  //     </ul>
  //   `;
  // await sendEmail({
  //   from: "info@whaledigitals.com", // Sender email
  //   to: "Daccellcobro@gmail.com",
  //   subject: "Locked Android IDs Report",
  //   html: emailContent,
  // });
}

export async function sendScheduledPaymentReminderEmail(
  to: string,
  paymentDate: string
): Promise<void> {
  // const emailContent = `
  //   <p>Estimado cliente,</p>
  //   <p>Le recordamos que su cuota quincenal del servicio de telefonía celular está próxima a vencer el <strong>${paymentDate}</strong>. Por favor, realice el pago a través de nuestra aplicación, o acudiendo a nuestras oficinas.</p>
  //   <p>Le pedimos proceder con el pago a la brevedad para evitar la suspensión del servicio.</p>
  //   <p>Agradecemos su puntualidad y preferencia.</p>
  //   <p>Atentamente,</p>
  //   <p><strong>Daccell</strong></p>
  // `;
  // await sendEmail({
  //   from: 'info@whaledigitals.com',
  //   to,
  //   cc: 'Daccellcobro@gmail.com',
  //   subject: 'Recordatorio de pago próximo a vencer',
  //   html: emailContent,
  // });
}

export async function sendPasswordResetEmail(
  to: string,
  resetToken: string,
  resetUrl: string,
  userName?: string
): Promise<void> {
  try {
    // Try to use SES first
    await SESMailer.sendPasswordResetEmail(to, resetToken, resetUrl, userName);
  } catch (error) {
    console.warn("SES failed, falling back to nodemailer:", error);

    // Fallback to nodemailer using template engine
    try {
      const { TemplateEngine } = await import("./templateEngine");
      const emailContent = await TemplateEngine.render("password-reset", {
        nombre_usuario: userName || "Usuario",
        reset_url: `${resetUrl}?token=${resetToken}`,
        email_usuario: to,
      });

      await sendEmail({
        from: "Creditivoo <info@whaledigitals.com>",
        to,
        subject: "Restablecer Contraseña - Creditivoo",
        html: emailContent,
      });
    } catch (templateError) {
      console.warn(
        "Template engine failed, using basic fallback:",
        templateError
      );

      const emailContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Restablecimiento de Contraseña</h2>
          <p>Hola ${userName || "Usuario"},</p>
          <p>Has solicitado restablecer tu contraseña. Haz clic en el siguiente enlace para continuar:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}?token=${resetToken}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              Restablecer Contraseña
            </a>
          </div>
          <p>Si no solicitaste este cambio, puedes ignorar este correo.</p>
          <p>Este enlace expirará en 1 hora por razones de seguridad.</p>
          <p>Atentamente,<br>El equipo de soporte</p>
        </div>
      `;

      await sendEmail({
        from: "Creditivoo <info@whaledigitals.com>",
        to,
        subject: "Restablecimiento de Contraseña",
        html: emailContent,
      });
    }
  }
}
