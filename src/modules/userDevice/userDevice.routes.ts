// src/routes/userDeviceRoutes.ts

import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import { UserDeviceController } from "./userDevice.controller";

const router = Router();

router.post(
  "/",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "SALES", "ADMIN"]),
  UserDeviceController.createUserDevice
);

router.delete(
  "/:uniqueAndroId",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "ADMIN"]),
  UserDeviceController.deleteUserDevice
);

export default router;
