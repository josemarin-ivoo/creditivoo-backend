import { Router } from "express";
import { PaymentOwnerFieldController } from "./paymentOwnerField.controller";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { authenticateToken } from "@middleware/AuthMiddleware";

const router = Router();
router.use(authenticateToken);
router.use(tenantMiddleware);
router.post("/", PaymentOwnerFieldController.create);
router.get("/", PaymentOwnerFieldController.getAll);
router.get("/:id", PaymentOwnerFieldController.getById);
router.put("/:id", PaymentOwnerFieldController.update);
router.delete("/:id", PaymentOwnerFieldController.delete);
router.get(
  "/payment-method-tenant/:paymentMethodTenantId",
  PaymentOwnerFieldController.getByPaymentMethodTenantId
);

export default router;
