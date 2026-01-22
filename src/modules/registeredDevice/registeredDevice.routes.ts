import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { RegisteredDeviceController } from "./registeredDevice.controller";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

router.use(authenticateToken);
router.use(tenantMiddleware);

router.get(
  "/export",
  branchMiddleware,
  RegisteredDeviceController.exportRegisteredDevices
);

router.get("/", RegisteredDeviceController.getAllDevices);
router.get("/:id", RegisteredDeviceController.getDeviceById);
router.get("/device-log/:id", RegisteredDeviceController.getDeviceLogs);

router.post("/:id/location", RegisteredDeviceController.getLocation);

router.post("/", RegisteredDeviceController.createDevice);
router.put("/:id", RegisteredDeviceController.updateDevice);
router.delete("/:id", RegisteredDeviceController.deleteDevice);

router.post("/auth/exchange", RegisteredDeviceController.exchangeAndroidId);

export default router;
