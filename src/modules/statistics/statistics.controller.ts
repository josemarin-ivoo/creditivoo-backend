import { Request, Response } from "express";
import { StatisticsService } from "./statistics.service";

export class StatisticsController {
  public static async getStatisticsData(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const data = await StatisticsService.getStatisticsData(tenantId ? Number(tenantId) : null);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getSalesTrend(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const periodType = req.query.periodType as 'day' | 'week' | 'month';

      if (!periodType || !['day', 'week', 'month'].includes(periodType)) {
        res.status(400).json({ error: "Invalid or missing periodType query parameter. Must be one of: day, week, month." });
        return;
      }

      const data = await StatisticsService.getSalesTrend(tenantId ? Number(tenantId) : null, periodType);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getCreditSalesTrend(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const periodType = req.query.periodType as 'day' | 'week' | 'month';

      if (!periodType || !['day', 'week', 'month'].includes(periodType)) {
        res.status(400).json({ error: "Invalid or missing periodType query parameter. Must be one of: day, week, month." });
        return;
      }

      const data = await StatisticsService.getCreditSalesTrend(tenantId ? Number(tenantId) : null, periodType);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getCollectedTrend(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const periodType = req.query.periodType as 'day' | 'week' | 'month';

      if (!periodType || !['day', 'week', 'month'].includes(periodType)) {
        res.status(400).json({ error: "Invalid or missing periodType query parameter. Must be one of: day, week, month." });
        return;
      }

      const data = await StatisticsService.getCollectedTrend(tenantId ? Number(tenantId) : null, periodType);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getReceivableTrend(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const periodType = req.query.periodType as 'day' | 'week' | 'month';

      if (!periodType || !['day', 'week', 'month'].includes(periodType)) {
        res.status(400).json({ error: "Invalid or missing periodType query parameter. Must be one of: day, week, month." });
        return;
      }

      const data = await StatisticsService.getReceivableTrend(tenantId ? Number(tenantId) : null, periodType);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getCompletedPaymentsCountTrend(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const periodType = req.query.periodType as 'day' | 'week' | 'month';

      if (!periodType || !['day', 'week', 'month'].includes(periodType)) {
        res.status(400).json({ error: "Invalid or missing periodType. Must be one of: day, week, month." });
        return;
      }
      const data = await StatisticsService.getCompletedPaymentsCountTrend(tenantId ? Number(tenantId) : null, periodType);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getPendingPaymentsCountTrend(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const periodType = req.query.periodType as 'day' | 'week' | 'month';

      if (!periodType || !['day', 'week', 'month'].includes(periodType)) {
        res.status(400).json({ error: "Invalid or missing periodType. Must be one of: day, week, month." });
        return;
      }
      const data = await StatisticsService.getPendingPaymentsCountTrend(tenantId ? Number(tenantId) : null, periodType);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}

