import { Router } from "express";
import { DeviceController } from "./device.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";
import multer from "multer";

const upload = multer();

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Device
 *   description: Device management
 */

router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  branchMiddleware,
  DeviceController.getAllDevices
);

router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  DeviceController.getDeviceById
);

router.get(
  "/brand/:brandId",
  authenticateToken,
  tenantMiddleware,
  DeviceController.getDevicesByBrandId
);

router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  DeviceController.createDevice
);

// /devices/validate-imei-availability

router.post(
  "/validate-imei-availability",
  authenticateToken,
  tenantMiddleware,
  DeviceController.validateImeiAvailability
);

router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  DeviceController.updateDevice
);

router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  DeviceController.deleteDevice
);

router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  DeviceController.softDeleteDevice
);

router.post(
  "/import",
  authenticateToken,
  tenantMiddleware,
  upload.single("file"),
  DeviceController.importDevices
);

export default router;
