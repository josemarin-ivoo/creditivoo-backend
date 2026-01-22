import { Request, Response } from "express";
import { NotificationService } from "./notification.service";
import { User } from "@prisma/client";



export class NotificationController {
  static async sendToDevice(req: Request, res: Response) {
    try {
      const { fcmToken } = req.params;
      const { title, body, data, notificationType } = req.body;

      if (!fcmToken || !title || !body) {
        return res.status(400).json({
          error:
            "Missing required fields: fcmToken, title, and body are required",
        });
      }

      const response = await NotificationService.sendToDevice(
        fcmToken,
        {
        title,
        body,
        data,
        },
        {
          notificationType,
        }
      );

      if (response.success) {
      res.json({ success: true, response });
      } else {
        res.status(400).json({ success: false, error: response.error });
      }
    } catch (error: any) {
      console.error("[NOTIFICATION] Error in sendToDevice:", error);
      res.status(500).json({
        error: error.message || "Failed to send notification",
      });
    }
  }

  static async deprovisionDevice(req: any, res: Response) {
    try {
      const user = req.user as User;
      const { deviceId } = req.params;

      const isByAdmin = true;

      const response = await NotificationService.deprovisionDevice(
        deviceId,
        undefined,
        undefined,
        isByAdmin,
        user
      );

      res.json({ success: true, response });
    } catch (error) {
      console.error("Error in deprovisionDevice:", error);
      res.status(500).json({ error: "Failed to deprovision device" });
    }
  }

  static async sendToDevices(req: Request, res: Response) {
    try {
      const { fcmTokens } = req.body;
      const { title, body, data } = req.body;

      if (!fcmTokens || !Array.isArray(fcmTokens) || !title || !body) {
        return res.status(400).json({
          error:
            "Missing required fields: fcmTokens (array), title, and body are required",
        });
      }

      const response = await NotificationService.sendToDevices(fcmTokens, {
        title,
        body,
        data,
      });

      res.json({ success: true, response });
    } catch (error) {
      console.error("Error in sendToDevices:", error);
      res.status(500).json({ error: "Failed to send notifications" });
    }
  }

  /**
   * Send notification to all devices of a tenant
   */
  static async sendToTenant(req: Request, res: Response) {
    try {
      const { tenantId } = req.params;
      const { title, body, data, notificationType } = req.body;

      if (!tenantId || !title || !body) {
        return res.status(400).json({
          error:
            "Missing required fields: tenantId, title, and body are required",
        });
      }

      const response = await NotificationService.sendToTenant(
        Number(tenantId),
        { title, body, data },
        { notificationType }
      );

      res.json({ success: true, response });
    } catch (error: any) {
      console.error("[NOTIFICATION] Error in sendToTenant:", error);
      res.status(500).json({
        error: error.message || "Failed to send tenant notification",
      });
    }
  }

  /**
   * Send notification to all devices of a user
   */
  static async sendToUser(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { title, body, data, notificationType } = req.body;

      if (!userId || !title || !body) {
        return res.status(400).json({
          error:
            "Missing required fields: userId, title, and body are required",
        });
      }

      const response = await NotificationService.sendToUser(
        Number(userId),
        {
        title,
        body,
        data,
        },
        {
          notificationType,
        }
      );

      res.json({ success: true, response });
    } catch (error: any) {
      console.error("[NOTIFICATION] Error in sendToUser:", error);
      res.status(500).json({
        error: error.message || "Failed to send user notification",
      });
    }
  }

  static async sendCustomNotification(req: Request, res: Response) {
    try {
      const { targetType, targetId, title, body, data } = req.body;

      if (!targetType || !targetId || !title || !body) {
        return res.status(400).json({
          error:
            "Missing required fields: targetType, targetId, title, and body are required",
        });
      }

      const response = await NotificationService.sendCustomNotification(
        targetType,
        targetId,
        { title, body, data }
      );

      res.json({ success: true, response });
    } catch (error: any) {
      console.error("Error in sendCustomNotification:", error);
      res
        .status(500)
        .json({ error: error.message || "Failed to send custom notification" });
    }
  }

}
