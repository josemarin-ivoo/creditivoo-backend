import { Router } from "express";
import { ExchangeRateController } from "./exchangeRate.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";

const router = Router();

router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  ExchangeRateController.getAllExchangeRates
);

router.get(
  "/bcv-usd",
  authenticateToken,
  ExchangeRateController.getLatestBcvUsdRate
);

router.get(
  "/latest-ves",
  authenticateToken,
  ExchangeRateController.getLatestVesRate
);

router.get(
  "/history",
  authenticateToken,
  tenantMiddleware,
  ExchangeRateController.getExchangeRateHistory
);

router.put(
  "/:currency/:source",
  authenticateToken,
  tenantMiddleware,
  ExchangeRateController.updateExchangeRate
);

router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ExchangeRateController.getExchangeRateById
);

router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  ExchangeRateController.createExchangeRate
);

router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  ExchangeRateController.deleteExchangeRate
);

export default router;
