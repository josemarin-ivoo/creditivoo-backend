import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { StatisticsController } from "./statistics.controller";

const router = Router();

router.get(
  "/", 
  authenticateToken, 
  tenantMiddleware, 
  StatisticsController.getStatisticsData
);

router.get(
  "/sales-trend",
  authenticateToken,
  tenantMiddleware,
  StatisticsController.getSalesTrend
);

router.get(
  "/credit-sales-trend",
  authenticateToken,
  tenantMiddleware,
  StatisticsController.getCreditSalesTrend
);

router.get(
  "/collected-trend",
  authenticateToken,
  tenantMiddleware,
  StatisticsController.getCollectedTrend
);

router.get(
  "/receivable-trend",
  authenticateToken,
  tenantMiddleware,
  StatisticsController.getReceivableTrend
);

router.get(
  "/completed-payments-count",
  authenticateToken,
  tenantMiddleware,
  StatisticsController.getCompletedPaymentsCountTrend
);

router.get(
  "/pending-payments-count",
  authenticateToken,
  tenantMiddleware,
  StatisticsController.getPendingPaymentsCountTrend
);

export default router;

