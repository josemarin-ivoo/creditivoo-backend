import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { UploadController } from "./upload.controller";
import { singleFileUpload } from "@middleware/FileUploadMiddleware";

const router = Router();

router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  singleFileUpload,
  UploadController.uploadResourceFile
);

export default router;
