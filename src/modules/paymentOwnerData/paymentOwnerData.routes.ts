import { Router } from "express";
import { PaymentOwnerDataController } from "./paymentOwnerData.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";

const router = Router();

router.use(authenticateToken);
router.use(tenantMiddleware);
router.post("/", PaymentOwnerDataController.create);
router.get("/", PaymentOwnerDataController.getAll);
router.get("/:id", PaymentOwnerDataController.getById);
router.put("/:id", PaymentOwnerDataController.update);
router.delete("/:id", PaymentOwnerDataController.delete);
router.get(
  "/payment-method-tenant/:paymentMethodTenantId",
  PaymentOwnerDataController.getByPaymentMethodTenantId
);

export default router;
