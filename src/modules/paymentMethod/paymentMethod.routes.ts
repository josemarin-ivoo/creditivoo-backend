import { Router } from "express";
import { PaymentMethodController } from "./paymentMethod.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import { RoleName } from "@prisma/client";

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

 
// Get all payment methods (with pagination and filters)
router.get("/", PaymentMethodController.getAllPaymentMethods);

 

// Get a specific payment method by ID
router.get("/:id", PaymentMethodController.getPaymentMethodById);

// Create a new payment method (admin only)
router.post(
  "/",
  checkRole([RoleName.ADMIN, RoleName.SUPER_ADMIN]),
  PaymentMethodController.createPaymentMethod
);

// Update a payment method (admin only)
router.put(
  "/:id",
  checkRole([RoleName.ADMIN, RoleName.SUPER_ADMIN]),
  PaymentMethodController.updatePaymentMethod
);

// Delete a payment method (admin only)
router.delete(
  "/:id",
  checkRole([RoleName.ADMIN, RoleName.SUPER_ADMIN]),
  PaymentMethodController.deletePaymentMethod
);

router.delete(
  "/soft-delete/:id",
  checkRole([RoleName.ADMIN, RoleName.SUPER_ADMIN]),
  PaymentMethodController.softDeletePaymentMethod
);

export default router;
