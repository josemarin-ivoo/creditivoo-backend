import { Router } from "express";
import { PaymentReferenceController } from "./paymentReference.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";

const router = Router();
router.use(authenticateToken);
router.use(tenantMiddleware);
router.post("/", PaymentReferenceController.create);
router.get("/", PaymentReferenceController.getAll);
router.get("/:id", PaymentReferenceController.getById);
router.put("/:id", PaymentReferenceController.update);
router.delete("/:id", PaymentReferenceController.delete);
router.get(
  "/payment-method-tenant/:paymentMethodTenantId",
  PaymentReferenceController.getByPaymentMethodTenantId
);

export default router;
