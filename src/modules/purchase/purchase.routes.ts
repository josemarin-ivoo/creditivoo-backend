import { Router } from "express";
import { PurchaseController } from "./purchase.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import { createPurchaseSchema } from "./purchase.validator";
import { xmlBodyMiddleware } from "@middleware/XmlBodyMiddleware";

const router = Router();

router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  PurchaseController.getAllPurchases
);

router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  branchMiddleware,
  PurchaseController.getAllPurchases
);

router.get(
  "/:purchaseId/simulation",
  authenticateToken,
  PurchaseController.simulatePurchase
);

router.get(
  "/:purchaseId",
  authenticateToken,
  PurchaseController.getPurchaseById
);

router.get(
  "/users/:userId",
  authenticateToken,
  PurchaseController.getPurchasesByUserId
);

router.post(
  "/",
  authenticateToken,
  validateRequest(createPurchaseSchema),
  PurchaseController.createPurchase
);

router.post(
  "/creditivoo/revision",
  authenticateToken,
  PurchaseController.movePurchaseToInReview
);

router.put("/:id", authenticateToken, PurchaseController.updatePurchase);

router.put(
  "/:id/accept-terms-and-conditions/",
  authenticateToken,
  tenantMiddleware,
  PurchaseController.acceptTermsAndConditions
);

router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  PurchaseController.deletePurchase
);

export default router;
