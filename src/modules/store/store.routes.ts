import { Router } from "express";
import { StoreController } from "./store.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";

const router = Router();

router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  StoreController.getAllStores
);

router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  StoreController.getStoreById
);

router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  StoreController.createStore
);

router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  StoreController.updateStore
);

router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  StoreController.deleteStore
);

router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  StoreController.softDeleteStore
);

export default router; 