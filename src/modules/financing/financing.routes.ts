import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";
import { FinancingController } from "./financing.controller";

const router = Router();

const allowedRoles = ["SUPER_ADMIN", "SALES", "ADMIN"];

// Get all financing options
router.get("/", authenticateToken, FinancingController.getAllFinancing);

// Get financing option by ID
router.get("/:id", authenticateToken, FinancingController.getFinancing);

// Get financing options for a specific device price
// router.get(
//     "/device-price/:devicePriceId/financing/:financingId",
//     authenticateToken,
//   tenantMiddleware,
//   checkRole(allowedRoles),
//     FinancingController.getFinancingOptionsForDevice
//   );

// Get financing options for a specific product price
router.get(
  "/product-price/:productPriceId/financing/:financingId",
  authenticateToken,
  tenantMiddleware,
  checkRole(allowedRoles),
  FinancingController.getFinancingOptionsForProduct
);

// Create a new financing option
router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  checkRole(allowedRoles),
  FinancingController.createFinancing
);

// Update a financing option
router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  checkRole(allowedRoles),
  FinancingController.updateFinancing
);

// Delete a financing option (hard delete)
router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  checkRole(allowedRoles),
  FinancingController.deleteFinancing
);

// Soft delete a financing option
router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  checkRole(allowedRoles),
  FinancingController.softDeleteFinancing
);

// Create financing type from purchase
router.post(
  "/from-purchase",
  authenticateToken,
  FinancingController.createFinancingFromPurchase
);

export default router;
