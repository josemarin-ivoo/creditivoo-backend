import { Request, Response } from "express";
import { PointsService } from "./points.service";

interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    role?: { name: string };
    tenantId?: number;
  };
}

export class PointsController {
  /**
   * Get points information for authenticated user
   * @route GET /api/points/me
   */
  public static async getMe(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const pointsInfo = await PointsService.getUserPoints(user.id);

      res.status(200).json({
        success: true,
        data: pointsInfo,
      });
    } catch (error: any) {
      console.error("Error in points getMe:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving points information",
      });
    }
  }

  /**
   * Get point transactions for authenticated user
   * @route GET /api/points/transactions
   */
  public static async getTransactions(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const { limit, offset, type } = req.query;

      const result = await PointsService.getUserTransactions(user.id, {
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
        type: type as any,
      });

      res.status(200).json({
        success: true,
        data: result.transactions,
        pagination: {
          total: result.total,
          limit: result.limit,
          offset: result.offset,
        },
      });
    } catch (error: any) {
      console.error("Error in points getTransactions:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving point transactions",
      });
    }
  }
}
