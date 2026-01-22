import { Router } from "express";
import { FileUploadController } from "./fileUpload.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import multer from "multer";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Upload a file
router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  upload.single("file"),
  FileUploadController.uploadFile
);

// Get a specific file
router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  FileUploadController.getFile
);

// Get files by entity
router.get(
  "/entity/:entityType/:entityId",
  authenticateToken,
  tenantMiddleware,
  FileUploadController.getFilesByEntity
);

// Get files by tenant
router.get(
  "/tenant",
  authenticateToken,
  tenantMiddleware,
  FileUploadController.getFilesByTenant
);

// Delete a file
router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  FileUploadController.deleteFile
);

// Update file metadata
router.patch(
  "/:id/metadata",
  authenticateToken,
  tenantMiddleware,
  FileUploadController.updateFileMetadata
);

export default router;
