import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { ProductController } from "./product.controller";
import multer from "multer";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();
const upload = multer();

/**
 * @swagger
 * tags:
 *   name: Product
 *   description: Product management
 */

router.get(
  "/",
  authenticateToken,
  ProductController.getAllProducts
);

router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ProductController.getProductById
);

router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  ProductController.createProduct
);

router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ProductController.updateProduct
);

router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ProductController.deleteProduct
);

router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  ProductController.softDeleteProduct
);

router.post(
  "/import",
  authenticateToken,
  tenantMiddleware,
  upload.single("file"),
  ProductController.importProducts
);

export default router;