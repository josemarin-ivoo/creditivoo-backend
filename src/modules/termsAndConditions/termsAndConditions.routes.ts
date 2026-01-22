import { Router } from "express";
import { TermsAndConditionsController } from "./termsAndConditions.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

router.get(
  "/",
  authenticateToken,
  TermsAndConditionsController.getAllTermsAndConditions
);
// find only the one active
router.get(
  "/active-terms-and-conditions",
  authenticateToken,
  TermsAndConditionsController.getActiveTermsAndConditions
);

router.get(
  "/:id",
  authenticateToken,
  TermsAndConditionsController.getTermsAndConditionsById
);

router.post(
  "/",
  authenticateToken,
  TermsAndConditionsController.createTermsAndConditions
);

router.put(
  "/:id",
  authenticateToken,
  TermsAndConditionsController.updateTermsAndConditions
);

router.delete(
  "/:id",
  authenticateToken,
  TermsAndConditionsController.deleteTermsAndConditions
);

router.delete(
  "/soft-delete/:id",
  authenticateToken,
  TermsAndConditionsController.softDeleteTermsAndConditions
);

export default router;
