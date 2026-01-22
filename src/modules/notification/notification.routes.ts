import { Router } from "express";
import { NotificationController } from "./notification.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);
router.use(tenantMiddleware);

// Send notification to a specific device
router.post("/device/:fcmToken", NotificationController.sendToDevice);

// Send notification to multiple devices
router.post("/devices", NotificationController.sendToDevices);

// Send notification to all devices of a tenant
router.post("/tenant/:tenantId", NotificationController.sendToTenant);

// Send notification to all devices of a user
router.post("/user/:userId", NotificationController.sendToUser);

// Send custom notification
router.post("/custom", NotificationController.sendCustomNotification);


router.post("/deprovision/:deviceId", NotificationController.deprovisionDevice);

export default router;
