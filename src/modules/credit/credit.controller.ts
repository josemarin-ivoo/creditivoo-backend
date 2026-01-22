import { Request, Response } from "express";
import { CreditScoreService } from "./credit-score.service";
import { CreditService } from "./credit.service";

interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    role?: { name: string };
    tenantId?: number;
  };
  tenantId?: number; // Only used for score-config endpoints that need tenantMiddleware
}

export class CreditController {
  /**
   * Assign credit to authenticated user based on score
   * @route POST /api/credit/assign-from-score
   */
  public static async assignFromScore(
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

      const userId = user.id;
      const { score } = req.body;

      const result = await CreditScoreService.assignCreditFromScore(
        userId,
        score
      );

      console.log("result assignFromScore", result);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      console.error("Error in assignFromScore:", error);
      const statusCode = error.message.includes("not found")
        ? 404
        : error.message.includes("not enabled")
          ? 403
          : error.message.includes("must be between")
            ? 400
            : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error assigning credit from score",
      });
    }
  }

  /**
   * Assign credit manually to a user (admin function)
   * @route POST /api/credit/assign-manual
   */
  public static async assignManual(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const adminUser = authenticatedReq.user;

      if (!adminUser || !adminUser.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const { userId, amount, reason } = req.body;
      const createdById = adminUser.id;

      const result = await CreditScoreService.assignCreditManual(
        userId,
        amount,
        createdById,
        reason
      );

      res.status(200).json({
        success: true,
        data: {
          ...result,
          source: "MANUAL",
        },
      });
    } catch (error: any) {
      console.error("Error in assignManual:", error);
      const statusCode = error.message.includes("not found")
        ? 404
        : error.message.includes("must be greater")
          ? 400
          : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error assigning credit manually",
      });
    }
  }

  /**
   * Get credit assignment history for a user
   * @route GET /api/credit/history/:userId
   */
  public static async getHistory(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      // Users can only see their own history unless they're admin
      const requestedUserId = parseInt(req.params.userId);
      const isAdmin =
        user.role?.name === "SUPER_ADMIN" || user.role?.name === "ADMIN";

      if (!isAdmin && requestedUserId !== user.id) {
        res.status(403).json({
          error: "Forbidden: You can only view your own credit history",
        });
        return;
      }

      const { source, limit, offset } = req.query;

      const history = await CreditScoreService.getCreditHistory(
        requestedUserId,
        {
          source: source as any,
          limit: limit ? parseInt(limit as string) : undefined,
          offset: offset ? parseInt(offset as string) : undefined,
        }
      );

      res.status(200).json({
        success: true,
        data: history,
      });
    } catch (error: any) {
      console.error("Error in getHistory:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving credit history",
      });
    }
  }

  /**
   * Get current credit summary for authenticated user
   * @route GET /api/credit/summary
   */
  public static async getSummary(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const summary = await CreditService.getUserCreditSummary(user.id);

      res.status(200).json({
        success: true,
        data: summary,
      });
    } catch (error: any) {
      console.error("Error in getSummary:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving credit summary",
      });
    }
  }

  /**
   * Get complete credit information for authenticated user
   * Similar to /me but focused only on credit information
   * @route GET /api/credit/me
   */
  public static async getMe(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const creditInfo = await CreditService.getUserCreditInfo(user.id);

      console.log(`[CREDIT_ME] User ${user.id} credit info:`, creditInfo);

      res.status(200).json({
        success: true,
        data: creditInfo,
      });
    } catch (error: any) {
      console.error("Error in credit getMe:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving credit information",
      });
    }
  }

  /**
   * Get all credit movements for authenticated user
   * Returns formatted credit transactions (purchases, payments, refunds, etc.)
   * @route GET /api/credit/movements
   */
  public static async getMovements(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const { limit, offset } = req.query;

      const movements = await CreditService.getUserCreditMovements(user.id, {
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
      });

      console.log(
        `[CREDIT_MOVEMENTS] User ${user.id} movements: ${movements.length} found`
      );

      res.status(200).json({
        success: true,
        data: movements,
        count: movements.length,
      });
    } catch (error: any) {
      console.error("Error in getMovements:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving credit movements",
      });
    }
  }

  /**
   * Get global score configuration (admin function)
   * @route GET /api/credit/score-config
   */
  public static async getScoreConfig(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const config = await CreditScoreService.getScoreConfig();

      res.status(200).json({
        success: true,
        data: config,
      });
    } catch (error: any) {
      console.error("Error in getScoreConfig:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving score configuration",
      });
    }
  }

  /**
   * Re-run credit assignment based on user's latest score
   * @route POST /api/credit/rerun-from-score
   */
  public static async rerunFromScore(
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

      const userId = user.id;

      const result =
        await CreditScoreService.rerunCreditFromLatestScore(userId);

      res.status(200).json({
        success: true,
        data: result,
        message: result.wasAdditionalCredit
          ? "Additional credit assigned based on latest score"
          : "No additional credit needed. Current credit is up to date.",
      });
    } catch (error: any) {
      console.error("Error in rerunFromScore:", error);
      const statusCode = error.message.includes("not found")
        ? 404
        : error.message.includes("No score found")
          ? 404
          : error.message.includes("not enabled")
            ? 403
            : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error re-running credit from score",
      });
    }
  }

  /**
   * Save user score without assigning credit
   * @route POST /api/credit/save-score
   */
  public static async saveScore(req: Request, res: Response): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user || !user.id) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const { score, source, metadata, notes } = req.body;

      if (!score || score < 1 || score > 1000) {
        res.status(400).json({
          error: "Score is required and must be between 1 and 1000",
        });
        return;
      }

      const result = await CreditScoreService.saveUserScore(
        user.id,
        score,
        source || "external_api",
        metadata,
        notes
      );

      res.status(200).json({
        success: true,
        data: result,
        message: "Score saved successfully",
      });
    } catch (error: any) {
      console.error("Error in saveScore:", error);
      const statusCode = error.message.includes("not found")
        ? 404
        : error.message.includes("must be between")
          ? 400
          : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error saving score",
      });
    }
  }

  /**
   * Get user's latest score
   * @route GET /api/credit/latest-score
   */
  public static async getLatestScore(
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

      const latestScore = await CreditScoreService.getLatestScore(user.id);

      if (!latestScore) {
        res.status(404).json({
          success: false,
          error: "No score found for this user",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: latestScore,
      });
    } catch (error: any) {
      console.error("Error in getLatestScore:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving latest score",
      });
    }
  }

  /**
   * Get user's score history
   * @route GET /api/credit/score-history
   */
  public static async getScoreHistory(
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

      const { limit, offset } = req.query;

      const history = await CreditScoreService.getScoreHistory(user.id, {
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
      });

      res.status(200).json({
        success: true,
        data: history,
      });
    } catch (error: any) {
      console.error("Error in getScoreHistory:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Error retrieving score history",
      });
    }
  }

  /**
   * Create new score configuration (admin function)
   * @route POST /api/credit/score-config
   */
  public static async createScoreConfig(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const {
        name,
        scoreRanges,
        isEnabled,
        defaultCreditAmount,
        notes,
        metadata,
      } = req.body;

      const config = await CreditScoreService.createScoreConfig({
        name,
        scoreRanges,
        isEnabled,
        defaultCreditAmount,
        notes,
        metadata,
      });

      res.status(201).json({
        success: true,
        data: config,
        message: "Score configuration created successfully",
      });
    } catch (error: any) {
      console.error("Error in createScoreConfig:", error);
      const statusCode = error.message.includes("required")
        ? 400
        : error.message.includes("overlap")
          ? 400
          : error.message.includes("between")
            ? 400
            : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error creating score configuration",
      });
    }
  }

  /**
   * Update existing score configuration (admin function)
   * @route PUT /api/credit/score-config/:id
   */
  public static async updateScoreConfig(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({
          success: false,
          error: "Invalid configuration ID",
        });
        return;
      }

      const {
        id: bodyId,
        name,
        scoreRanges,
        isEnabled,
        defaultCreditAmount,
        notes,
        metadata,
      } = req.body;

      // Verify that body id matches path id if provided
      if (bodyId !== undefined && bodyId !== id) {
        res.status(400).json({
          success: false,
          error: "Configuration ID in path does not match ID in body",
        });
        return;
      }

      const config = await CreditScoreService.updateScoreConfig(id, {
        name,
        scoreRanges,
        isEnabled,
        defaultCreditAmount,
        notes,
        metadata,
      });

      res.status(200).json({
        success: true,
        data: config,
        message: "Score configuration updated successfully",
      });
    } catch (error: any) {
      console.error("Error in updateScoreConfig:", error);
      const statusCode = error.message.includes("not found")
        ? 404
        : error.message.includes("required")
          ? 400
          : error.message.includes("overlap")
            ? 400
            : error.message.includes("between")
              ? 400
              : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error updating score configuration",
      });
    }
  }

  /**
   * Soft delete score configuration (admin function)
   * @route DELETE /api/credit/score-config/:id
   */
  public static async deleteScoreConfig(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({
          success: false,
          error: "Invalid configuration ID",
        });
        return;
      }

      const config = await CreditScoreService.softDeleteScoreConfig(id);

      res.status(200).json({
        success: true,
        data: config,
        message: "Score configuration deleted successfully",
      });
    } catch (error: any) {
      console.error("Error in deleteScoreConfig:", error);
      const statusCode = error.message.includes("not found")
        ? 404
        : error.message.includes("already deleted")
          ? 400
          : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error deleting score configuration",
      });
    }
  }

  /**
   * Restore soft deleted score configuration (admin function)
   * @route POST /api/credit/score-config/:id/restore
   */
  public static async restoreScoreConfig(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      const user = authenticatedReq.user;

      if (!user) {
        res.status(401).json({ error: "User not authenticated" });
        return;
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({
          success: false,
          error: "Invalid configuration ID",
        });
        return;
      }

      const config = await CreditScoreService.restoreScoreConfig(id);

      res.status(200).json({
        success: true,
        data: config,
        message: "Score configuration restored successfully",
      });
    } catch (error: any) {
      console.error("Error in restoreScoreConfig:", error);
      const statusCode = error.message.includes("not found")
        ? 404
        : error.message.includes("not deleted")
          ? 400
          : 500;

      res.status(statusCode).json({
        success: false,
        error: error.message || "Error restoring score configuration",
      });
    }
  }
}
