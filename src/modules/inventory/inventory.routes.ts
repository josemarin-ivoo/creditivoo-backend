import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { InventoryController } from "./inventory.controller";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  branchMiddleware,
  InventoryController.getAllInventory
);

router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  InventoryController.createInventory
);

router.post(
  "/product",
  authenticateToken,
  tenantMiddleware,
  InventoryController.createInventoryProduct
);

router.get(
  "/summary",
  authenticateToken,
  tenantMiddleware,
  InventoryController.getInventorySummary
);

router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  InventoryController.getInventoryById
);

router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  InventoryController.updateInventory
);

router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  InventoryController.softDeleteInventory
);
export default router;
