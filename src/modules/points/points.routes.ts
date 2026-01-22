import { Router } from "express";
import { PointsController } from "./points.controller";
import { authenticateToken } from "../../middleware/AuthMiddleware";

const router = Router();

/**
 * @swagger
 * /api/points/me:
 *   get:
 *     summary: Get points information for authenticated user
 *     tags: [Points]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns current points, experience level, and progress information for the authenticated user.
 *     responses:
 *       200:
 *         description: Points information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalPoints:
 *                       type: integer
 *                       description: Total points accumulated (historical)
 *                     currentPoints:
 *                       type: integer
 *                       description: Current available points
 *                     experienceLevel:
 *                       type: integer
 *                       description: Current experience level
 *                     experiencePoints:
 *                       type: integer
 *                       description: Total experience points
 *                     nextLevelExp:
 *                       type: integer
 *                       description: Experience required for next level
 *                     expToNextLevel:
 *                       type: integer
 *                       description: Experience points needed to reach next level
 *                     levelProgress:
 *                       type: integer
 *                       description: Progress percentage to next level (0-100)
 *                     lastPointsEarnedAt:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *       401:
 *         description: Unauthorized
 */
router.get("/me", authenticateToken, PointsController.getMe);

/**
 * @swagger
 * /api/points/transactions:
 *   get:
 *     summary: Get point transactions for authenticated user
 *     tags: [Points]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Maximum number of transactions to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of transactions to skip
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [POINTS_EARNED, POINTS_SPENT, POINTS_EXPIRED, POINTS_ADJUSTED, POINTS_REFUNDED]
 *         description: Filter by transaction type
 *     responses:
 *       200:
 *         description: Transactions retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
  "/transactions",
  authenticateToken,
  PointsController.getTransactions
);

export default router;
