import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { ChartController } from "./chart.controller";

const router = Router();

router.get(
  "/", 
  authenticateToken, 
  tenantMiddleware, 
  ChartController.getChartData
);

router.get(
  "/sales-trend",
  authenticateToken,
  tenantMiddleware,
  ChartController.getSalesTrend
);

router.get(
  "/credit-sales-trend",
  authenticateToken,
  tenantMiddleware,
  ChartController.getCreditSalesTrend
);

router.get(
  "/collected-trend",
  authenticateToken,
  tenantMiddleware,
  ChartController.getCollectedTrend
);

router.get(
  "/receivable-trend",
  authenticateToken,
  tenantMiddleware,
  ChartController.getReceivableTrend
);

router.get(
  "/completed-payments-count",
  authenticateToken,
  tenantMiddleware,
  ChartController.getCompletedPaymentsCountTrend
);

router.get(
  "/pending-payments-count",
  authenticateToken,
  tenantMiddleware,
  ChartController.getPendingPaymentsCountTrend
);

export default router; 