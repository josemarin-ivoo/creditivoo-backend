import * as admin from "firebase-admin";
import { NotificationStatus } from "@prisma/client";
import { UserFcmTokenRepository } from "./userFcmToken.repository";
import { NotificationRepository } from "./notification.repository";

// Initialize Firebase Admin only if credentials are provided and it hasn't been initialized yet
let firebaseApp: admin.app.App | null = null;

if (admin.apps.length > 0) {
  firebaseApp = admin.app();
} else if (
  process.env.FIREBASE_PROJECT_ID &&
  process.env.FIREBASE_CLIENT_EMAIL &&
  process.env.FIREBASE_PRIVATE_KEY
) {
  try {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
    });
    console.log("[FCM] Firebase Admin initialized successfully");
  } catch (error) {
    console.warn("[FCM] Failed to initialize Firebase Admin:", error);
    firebaseApp = null;
  }
} else {
  console.warn(
    "[FCM] Firebase Admin not initialized: Missing required environment variables (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)"
  );
}

/**
 * Send FCM notification to a single token
 * Handles invalid tokens and updates database accordingly
 */
async function sendToToken(
  token: string,
  notification: {
    title: string;
    body: string;
    data?: Record<string, string>;
  },
  userId: number,
  fcmTokenId?: number,
  notificationType?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!firebaseApp) {
    throw new Error("Firebase Admin is not initialized");
  }

  const messaging = admin.messaging(firebaseApp);

  try {
    // Create notification record
    const notificationRecord = await NotificationRepository.create({
      userId,
      title: notification.title,
      body: notification.body,
      data: notification.data,
      fcmTokenId,
      notificationType,
    });

    // Send notification
    const message: admin.messaging.Message = {
      token,
      notification: {
        title: notification.title,
        body: notification.body,
      },
      data: notification.data
        ? Object.fromEntries(
            Object.entries(notification.data).map(([k, v]) => [k, String(v)])
          )
        : undefined,
    };

    const response = await messaging.send(message);

    // Update token lastUsedAt
    if (fcmTokenId) {
      await UserFcmTokenRepository.updateToken(token, {
        lastUsedAt: new Date(),
      });
    }

    // Update notification status to SENT
    await NotificationRepository.updateStatus(
      notificationRecord.id,
      NotificationStatus.SENT
    );

    console.log(`[FCM] Notification sent successfully: ${response}`);
    return { success: true, messageId: response };
  } catch (error: any) {
    console.error(`[FCM] Error sending notification to token ${token}:`, error);

    // Handle invalid tokens
    const errorCode = error.code || error.errorInfo?.code;
    const errorMessage = error.message || error.errorInfo?.message;

    // Check if token is invalid
    if (
      errorCode === "messaging/invalid-registration-token" ||
      errorCode === "messaging/registration-token-not-registered" ||
      errorCode === "messaging/invalid-argument"
    ) {
      // Deactivate or delete invalid token
      try {
        await UserFcmTokenRepository.deactivateToken(token);
        console.log(`[FCM] Deactivated invalid token: ${token}`);
      } catch (deactivateError) {
        console.error(
          `[FCM] Error deactivating token ${token}:`,
          deactivateError
        );
      }
    }

    // Update notification status to FAILED if we have the record
    // Note: notificationRecord was created at the start, so we need to find it
    // For simplicity, we'll create a new one if fcmTokenId is provided
    // In production, you might want to store the notificationRecord ID and update it

    return {
      success: false,
      error: errorMessage || "Unknown error",
    };
  }
}

export class NotificationService {
  /**
   * Send notification to a specific FCM token
   */
  static async sendToDevice(
    fcmToken: string,
    notification: {
      title: string;
      body: string;
      data?: Record<string, string>;
    },
    options?: {
      userId?: number;
      notificationType?: string;
    }
  ) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    // Find token in database
    const tokenRecord = await UserFcmTokenRepository.findByToken(fcmToken);
    if (!tokenRecord) {
      throw new Error("FCM token not found in database");
    }

    if (!tokenRecord.isActive) {
      throw new Error("FCM token is not active");
    }

    const userId = options?.userId || tokenRecord.userId;

    return await sendToToken(
      fcmToken,
      notification,
      userId,
      tokenRecord.id,
      options?.notificationType
    );
  }

  /**
   * Send notification to multiple FCM tokens
   */
  static async sendToDevices(
    fcmTokens: string[],
    notification: {
      title: string;
      body: string;
      data?: Record<string, string>;
    },
    options?: {
      notificationType?: string;
    }
  ) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    const results = await Promise.allSettled(
      fcmTokens.map((token) =>
        this.sendToDevice(token, notification, {
          notificationType: options?.notificationType,
        })
      )
    );

    const successful = results.filter(
      (r) => r.status === "fulfilled" && r.value.success
    ).length;
    const failed = results.length - successful;

    return {
      total: fcmTokens.length,
      successful,
      failed,
      results: results.map((r, i) => ({
        token: fcmTokens[i],
        ...(r.status === "fulfilled"
          ? r.value
          : { success: false, error: r.reason }),
      })),
    };
  }

  /**
   * Send notification to all active tokens of a user
   */
  static async sendToUser(
    userId: number,
    notification: {
      title: string;
      body: string;
      data?: Record<string, string>;
    },
    options?: {
      notificationType?: string;
    }
  ) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    // Get all active tokens for user
    const tokens =
      await UserFcmTokenRepository.findActiveTokensByUserId(userId);

    if (tokens.length === 0) {
      console.warn(`[FCM] No active tokens found for user ${userId}`);
      return {
        total: 0,
        successful: 0,
        failed: 0,
        results: [],
      };
    }

    const fcmTokens = tokens.map((t) => t.token);
    return await this.sendToDevices(fcmTokens, notification, {
      notificationType: options?.notificationType,
    });
  }

  /**
   * Send notification to all active tokens of users in a tenant
   */
  static async sendToTenant(
    tenantId: number,
    notification: {
      title: string;
      body: string;
      data?: Record<string, string>;
    },
    options?: {
      notificationType?: string;
    }
  ) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    // Get all active tokens for tenant
    const tokens = await UserFcmTokenRepository.findTokensByTenantId(tenantId);

    if (tokens.length === 0) {
      console.warn(`[FCM] No active tokens found for tenant ${tenantId}`);
      return {
        total: 0,
        successful: 0,
        failed: 0,
        results: [],
      };
    }

    const fcmTokens = tokens.map((t) => t.token);
    return await this.sendToDevices(fcmTokens, notification, {
      notificationType: options?.notificationType,
    });
  }

  /**
   * Send custom notification based on target type
   */
  static async sendCustomNotification(
    targetType: string,
    targetId: any,
    notification: {
      title: string;
      body: string;
      data?: Record<string, string>;
    },
    options?: {
      notificationType?: string;
    }
  ) {
    switch (targetType.toLowerCase()) {
      case "user":
        return await this.sendToUser(Number(targetId), notification, options);
      case "tenant":
        return await this.sendToTenant(Number(targetId), notification, options);
      default:
        throw new Error(`Unknown target type: ${targetType}`);
    }
  }

  /**
   * Deprovision a device by sending a deprovision notification
   */
  static async deprovisionDevice(
    deviceId: string | number,
    title?: string,
    body?: string,
    isByAdmin?: boolean,
    user?: any
  ) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    try {
      const { RegisteredDeviceRepository } = await import(
        "../registeredDevice/registeredDevice.repository"
      );

      const registeredDevice = await RegisteredDeviceRepository.findById(
        Number(deviceId)
      );

      if (!registeredDevice) {
        throw new Error("Registered device not found");
      }

      if (!registeredDevice.fcmToken) {
        throw new Error("Device FCM token not found");
      }

      // Send deprovision notification
      const result = await sendToToken(
        registeredDevice.fcmToken,
        {
          title: title || "✅ Dispositivo Desprovisionado",
          body:
            body ||
            "Su dispositivo ha sido desprovisionado. Todos los pagos han sido completados.",
        },
        registeredDevice.userId || 0,
        undefined,
        "DEVICE_DEPROVISION"
      );

      return result;
    } catch (error: any) {
      console.error(`[FCM] Error deprovisioning device ${deviceId}:`, error);
      throw error;
    }
  }

  /**
   * Send notification when payment date has arrived
   */
  static async sendPaymentDateHasArrived(purchaseIds: number[]) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    try {
      const { PurchaseRepository } = await import(
        "../purchase/purchase.repository"
      );

      // Get unique user IDs from purchases
      const purchases = await Promise.all(
        purchaseIds.map((id) => PurchaseRepository.getPurchaseById(id))
      );

      const userIds = [
        ...new Set(purchases.filter((p) => p && p.userId).map((p) => p.userId)),
      ];

      // Send notifications to all users
      const results = await Promise.allSettled(
        userIds.map((userId) =>
          this.sendToUser(
            userId,
            {
              title: "📅 Fecha de pago llegó",
              body: "Hoy es la fecha de vencimiento de tu pago. Por favor realiza el pago a tiempo.",
            },
            { notificationType: "PAYMENT_DATE_ARRIVED" }
          )
        )
      );

      const successful = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - successful;

      return {
        total: userIds.length,
        successful,
        failed,
      };
    } catch (error: any) {
      console.error("[FCM] Error sending payment date arrived:", error);
      throw error;
    }
  }

  /**
   * Send notification when payment date has passed and lock device
   */
  static async sendPaymentDateHasPassedAndLock(purchaseIds: number[]) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    try {
      const { PurchaseRepository } = await import(
        "../purchase/purchase.repository"
      );
      const { RegisteredDeviceService } = await import(
        "../registeredDevice/registeredDevice.service"
      );

      // Get purchases and their registered devices
      const purchases = await Promise.all(
        purchaseIds.map((id) => PurchaseRepository.getPurchaseById(id))
      );

      const results = await Promise.allSettled(
        purchases.map(async (purchase) => {
          if (!purchase || !purchase.userId) return null;

          // Send notification to user
          await this.sendToUser(
            purchase.userId,
            {
              title: "⚠️ Pago vencido",
              body: "Tu pago ha vencido. Tu dispositivo será bloqueado hasta que realices el pago.",
            },
            { notificationType: "PAYMENT_OVERDUE" }
          );

          // Note: Device locking is handled elsewhere, not through notifications

          return purchase.userId;
        })
      );

      const successful = results.filter(
        (r) => r.status === "fulfilled" && r.value !== null
      ).length;
      const failed = results.length - successful;

      return {
        total: purchases.length,
        successful,
        failed,
      };
    } catch (error: any) {
      console.error("[FCM] Error sending payment date passed and lock:", error);
      throw error;
    }
  }

  /**
   * Send payment reminder 3 days before
   */
  static async sendPaymentReminder3DaysBefore(purchaseIds: number[]) {
    return this.sendPaymentReminder(
      purchaseIds,
      "⏰ Recordatorio de pago",
      "Tu pago vence en 3 días. Por favor prepárate para realizar el pago.",
      "PAYMENT_REMINDER_3_DAYS"
    );
  }

  /**
   * Send payment reminder 2 days before
   */
  static async sendPaymentReminder2DaysBefore(purchaseIds: number[]) {
    return this.sendPaymentReminder(
      purchaseIds,
      "⏰ Recordatorio de pago",
      "Tu pago vence en 2 días. Por favor prepárate para realizar el pago.",
      "PAYMENT_REMINDER_2_DAYS"
    );
  }

  /**
   * Send payment reminder 1 day before
   */
  static async sendPaymentReminder1DayBefore(purchaseIds: number[]) {
    return this.sendPaymentReminder(
      purchaseIds,
      "⏰ Recordatorio de pago",
      "Tu pago vence mañana. Por favor realiza el pago a tiempo.",
      "PAYMENT_REMINDER_1_DAY"
    );
  }

  /**
   * Send payment reminder same day morning
   */
  static async sendPaymentReminderSameDayMorning(purchaseIds: number[]) {
    return this.sendPaymentReminder(
      purchaseIds,
      "📅 Recordatorio de pago",
      "Hoy es la fecha de vencimiento de tu pago. Por favor realiza el pago hoy.",
      "PAYMENT_REMINDER_SAME_DAY_MORNING"
    );
  }

  /**
   * Send payment reminder same day evening
   */
  static async sendPaymentReminderSameDayEvening(purchaseIds: number[]) {
    return this.sendPaymentReminder(
      purchaseIds,
      "⏰ Último recordatorio",
      "Hoy es la fecha de vencimiento de tu pago. Por favor realiza el pago antes de que termine el día.",
      "PAYMENT_REMINDER_SAME_DAY_EVENING"
    );
  }

  /**
   * Helper method to send payment reminders
   */
  private static async sendPaymentReminder(
    purchaseIds: number[],
    title: string,
    body: string,
    notificationType: string
  ) {
    if (!firebaseApp) {
      throw new Error("Firebase Admin is not initialized");
    }

    try {
      const { PurchaseRepository } = await import(
        "../purchase/purchase.repository"
      );

      // Get unique user IDs from purchases
      const purchases = await Promise.all(
        purchaseIds.map((id) => PurchaseRepository.getPurchaseById(id))
      );

      const userIds = [
        ...new Set(purchases.filter((p) => p && p.userId).map((p) => p.userId)),
      ];

      // Send notifications to all users
      const results = await Promise.allSettled(
        userIds.map((userId) =>
          this.sendToUser(
            userId,
            {
              title,
              body,
            },
            { notificationType }
          )
        )
      );

      const successful = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.length - successful;

      return {
        total: userIds.length,
        successful,
        failed,
      };
    } catch (error: any) {
      console.error(
        `[FCM] Error sending payment reminder (${notificationType}):`,
        error
      );
      throw error;
    }
  }

  /**
   * Clean up invalid tokens (can be called by a cron job)
   */
  static async cleanupInvalidTokens(): Promise<{
    deactivated: number;
    errors: number;
  }> {
    // This method can be extended to periodically check for invalid tokens
    // For now, tokens are deactivated when Firebase returns an error
    return { deactivated: 0, errors: 0 };
  }
}
