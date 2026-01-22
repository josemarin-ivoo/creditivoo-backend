import { Request, Response } from "express";
import { ChartService } from "./chart.service";



export class ChartController {
  public static async getChartData(req: any, res: Response): Promise<void> {
    try {
      const tenantId = req.tenantId ?? null;
      const data = await ChartService.getChartData(tenantId ? Number(tenantId) : null);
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

      const data = await ChartService.getSalesTrend(tenantId ? Number(tenantId) : null, periodType);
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

      const data = await ChartService.getCreditSalesTrend(tenantId ? Number(tenantId) : null, periodType);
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

      const data = await ChartService.getCollectedTrend(tenantId ? Number(tenantId) : null, periodType);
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

      const data = await ChartService.getReceivableTrend(tenantId ? Number(tenantId) : null, periodType);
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
      const data = await ChartService.getCompletedPaymentsCountTrend(tenantId ? Number(tenantId) : null, periodType);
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
      const data = await ChartService.getPendingPaymentsCountTrend(tenantId ? Number(tenantId) : null, periodType);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
} 