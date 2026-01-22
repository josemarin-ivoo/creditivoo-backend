import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { PaymentController } from "./payment.controller";

import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

router.put(
  "/bulk-update",
  authenticateToken,
  PaymentController.bulkUpdatePayments
);

router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  PaymentController.updatePaymentById
);

router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  PaymentController.createPayment
);
router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  branchMiddleware,
  PaymentController.getAllPayments
);

router.get(
  "/export",
  authenticateToken,
  tenantMiddleware,
  branchMiddleware,
  PaymentController.exportPayments
);

router.get(
  "/users/:userId",
  tenantMiddleware,
  PaymentController.getPaymentsByUserId
);
router.get(
  "/purchases/:purchaseId",
  authenticateToken,
  PaymentController.getPaymentsByPurchaseId
);
router.get(
  "/pending-confirmation",
  authenticateToken,
  tenantMiddleware,
  PaymentController.getPendingConfirmationPayments
);
router.post(
  "/:paymentId/confirm",
  authenticateToken,
  PaymentController.confirmPayment
);

router.post(
  "/:paymentId/register-payment",
  authenticateToken,
  tenantMiddleware,
  PaymentController.registerPayment
);

router.post(
  "/:paymentId/partial-payment",
  authenticateToken,
  tenantMiddleware,
  PaymentController.partialPayment
);

router.post(
  "/total-amount",
  authenticateToken,
  tenantMiddleware,
  PaymentController.getTotalAmountBs
);
router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  PaymentController.deletePaymentById
);

export default router;
