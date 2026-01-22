import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import { CreditController } from "./credit.controller";
import {
  assignCreditFromScoreSchema,
  assignCreditManualSchema,
  createScoreConfigSchema,
  updateScoreConfigSchema,
  getCreditHistorySchema,
  saveScoreSchema,
} from "./credit.validator";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Credit
 *   description: Credit assignment and management endpoints
 */

/**
 * @swagger
 * /api/credit/assign-from-score:
 *   post:
 *     summary: Assign credit to authenticated user based on score
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - score
 *             properties:
 *               score:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 1000
 *                 description: Score from 1 to 1000
 *                 example: 850
 *     responses:
 *       200:
 *         description: Credit assigned successfully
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
 *                     creditAssigned:
 *                       type: number
 *                     creditLimit:
 *                       type: number
 *                     creditAvailable:
 *                       type: number
 *                     creditUsed:
 *                       type: number
 *                     score:
 *                       type: integer
 *                     scoreRange:
 *                       type: string
 *       400:
 *         description: Bad request (invalid score)
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Score-based credit not enabled
 */
router.post(
  "/assign-from-score",
  authenticateToken,
  validateRequest(assignCreditFromScoreSchema),
  CreditController.assignFromScore
);

/**
 * @swagger
 * /api/credit/rerun-from-score:
 *   post:
 *     summary: Re-run credit assignment based on user's latest stored score
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Recalculates credit based on the user's most recent score stored in the system.
 *       If the new calculated credit is higher than what has been assigned, assigns the difference.
 *       If no additional credit is needed, returns the current state.
 *     responses:
 *       200:
 *         description: Credit re-run completed successfully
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
 *                     creditAssigned:
 *                       type: number
 *                       description: Additional credit assigned (0 if no additional credit needed)
 *                     creditLimit:
 *                       type: number
 *                     creditAvailable:
 *                       type: number
 *                     creditUsed:
 *                       type: number
 *                     score:
 *                       type: integer
 *                     scoreRange:
 *                       type: string
 *                     wasAdditionalCredit:
 *                       type: boolean
 *                       description: Whether additional credit was assigned
 *                 message:
 *                   type: string
 *       404:
 *         description: User or score not found
 */
router.post(
  "/rerun-from-score",
  authenticateToken,
  CreditController.rerunFromScore
);

/**
 * @swagger
 * /api/credit/assign-manual:
 *   post:
 *     summary: Assign credit manually to a user (admin function)
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - amount
 *             properties:
 *               userId:
 *                 type: integer
 *                 description: ID of the user to assign credit to
 *               amount:
 *                 type: number
 *                 minimum: 0
 *                 description: Credit amount to assign
 *               reason:
 *                 type: string
 *                 description: Optional reason for manual assignment
 *     responses:
 *       200:
 *         description: Credit assigned successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.post(
  "/assign-manual",
  authenticateToken,
  validateRequest(assignCreditManualSchema),
  CreditController.assignManual
);

/**
 * @swagger
 * /api/credit/summary:
 *   get:
 *     summary: Get current credit summary for authenticated user
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Credit summary retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/summary", authenticateToken, CreditController.getSummary);

/**
 * @swagger
 * /api/credit/me:
 *   get:
 *     summary: Get complete credit information for authenticated user
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns comprehensive credit information for the authenticated user.
 *       Similar to /auth/me but focused only on credit-related data.
 *       Includes credit limits, usage, outstanding balance, and payment status.
 *     responses:
 *       200:
 *         description: Credit information retrieved successfully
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
 *                     hasActiveCredit:
 *                       type: boolean
 *                       description: Whether user has active credit
 *                     creditLimit:
 *                       type: number
 *                       description: Total credit limit assigned
 *                     creditUsed:
 *                       type: number
 *                       description: Amount of credit currently used
 *                     creditAvailable:
 *                       type: number
 *                       description: Available credit (limit - used)
 *                     creditStatus:
 *                       type: string
 *                       enum: [ACTIVE, SUSPENDED, EXPIRED, CANCELLED, PENDING_APPROVAL]
 *                       description: Current credit status
 *                     lastCreditTransactionAt:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                       description: Last time a credit transaction occurred
 *                     outstandingBalance:
 *                       type: number
 *                       description: Total outstanding debt (sum of all non-completed payments)
 *                     hasPassDuePayments:
 *                       type: boolean
 *                       description: Whether user has any payments with PASS_DUE status
 *                     pendingPayment:
 *                       type: object
 *                       nullable: true
 *                       description: First pending payment found
 *                     overduePayment:
 *                       type: object
 *                       nullable: true
 *                       description: First overdue payment found
 *       401:
 *         description: Unauthorized (user not authenticated)
 */
router.get("/me", authenticateToken, CreditController.getMe);

/**
 * @swagger
 * /api/credit/movements:
 *   get:
 *     summary: Get all credit movements for authenticated user
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Returns all credit movements (transactions) for the authenticated user.
 *       Includes purchases, payments, refunds, and credit assignments.
 *       Movements are ordered by date (most recent first).
 *
 *       Each movement includes:
 *       - Type: purchase, payment, refund, credit_granted
 *       - Amount: negative for purchases/debits, positive for payments/credits
 *       - Description: Human-readable description
 *       - Status: Status of the movement
 *       - Related purchase or payment information
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 100
 *         description: Maximum number of movements to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of movements to skip (for pagination)
 *     responses:
 *       200:
 *         description: Credit movements retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         description: Transaction ID
 *                       type:
 *                         type: string
 *                         enum: [purchase, payment, refund, credit_granted]
 *                         description: Type of movement
 *                       amount:
 *                         type: number
 *                         description: Amount (negative for purchases, positive for payments)
 *                       description:
 *                         type: string
 *                         description: Human-readable description (e.g., "Compra en IVOO APP")
 *                       status:
 *                         type: string
 *                         description: Status (e.g., "Compra Exitosa", "Abono Exitoso")
 *                       date:
 *                         type: string
 *                         format: date-time
 *                         description: Date of the movement (ISO 8601)
 *                       purchase:
 *                         type: object
 *                         nullable: true
 *                         description: Purchase information if movement is related to a purchase
 *                         properties:
 *                           id:
 *                             type: integer
 *                           totalAmount:
 *                             type: number
 *                           status:
 *                             type: string
 *                           store:
 *                             type: object
 *                             nullable: true
 *                             properties:
 *                               id:
 *                                 type: integer
 *                               name:
 *                                 type: string
 *                           product:
 *                             type: object
 *                             nullable: true
 *                           device:
 *                             type: object
 *                             nullable: true
 *                       payment:
 *                         type: object
 *                         nullable: true
 *                         description: Payment information if movement is related to a payment
 *                         properties:
 *                           id:
 *                             type: integer
 *                           amount:
 *                             type: number
 *                           status:
 *                             type: string
 *                           paymentDate:
 *                             type: string
 *                             format: date-time
 *                       balanceAfter:
 *                         type: number
 *                         description: Credit balance after this transaction
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                 count:
 *                   type: integer
 *                   description: Number of movements returned
 *       401:
 *         description: Unauthorized (user not authenticated)
 */
router.get("/movements", authenticateToken, CreditController.getMovements);

/**
 * @swagger
 * /api/credit/save-score:
 *   post:
 *     summary: Save user score without assigning credit
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Stores the user's score in the system without automatically assigning credit.
 *       This allows storing the score first, then assigning credit later via rerun or assign-from-score.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - score
 *             properties:
 *               score:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 1000
 *                 description: Score from 1 to 1000
 *                 example: 850
 *               source:
 *                 type: string
 *                 description: Source of the score (e.g., "external_api", "manual", "system")
 *                 example: "external_api"
 *               metadata:
 *                 type: object
 *                 description: Additional metadata about the score
 *               notes:
 *                 type: string
 *                 description: Optional notes about this score
 *     responses:
 *       200:
 *         description: Score saved successfully
 *       400:
 *         description: Bad request (invalid score)
 *       401:
 *         description: Unauthorized
 */
router.post(
  "/save-score",
  authenticateToken,
  validateRequest(saveScoreSchema),
  CreditController.saveScore
);

/**
 * @swagger
 * /api/credit/latest-score:
 *   get:
 *     summary: Get user's latest score
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Latest score retrieved successfully
 *       404:
 *         description: No score found for user
 */
router.get("/latest-score", authenticateToken, CreditController.getLatestScore);

/**
 * @swagger
 * /api/credit/score-history:
 *   get:
 *     summary: Get user's score history
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *     responses:
 *       200:
 *         description: Score history retrieved successfully
 */
router.get(
  "/score-history",
  authenticateToken,
  CreditController.getScoreHistory
);

/**
 * @swagger
 * /api/credit/score-config:
 *   get:
 *     summary: Get score configuration for tenant (admin function)
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Score configuration retrieved successfully
 *       400:
 *         description: Tenant ID is required
 *       404:
 *         description: Score configuration not found
 */
router.get("/score-config", authenticateToken, CreditController.getScoreConfig);

/**
 * @swagger
 * /api/credit/score-config:
 *   post:
 *     summary: Create new score configuration (admin function)
 *     description: Creates a new score configuration without affecting existing configurations.
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - scoreRanges
 *             properties:
 *               scoreRanges:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - min
 *                     - max
 *                     - creditAmount
 *                   properties:
 *                     min:
 *                       type: integer
 *                       minimum: 1
 *                       maximum: 1000
 *                     max:
 *                       type: integer
 *                       minimum: 1
 *                       maximum: 1000
 *                     creditAmount:
 *                       type: number
 *                       minimum: 0
 *                     label:
 *                       type: string
 *               isEnabled:
 *                 type: boolean
 *               defaultCreditAmount:
 *                 type: number
 *                 minimum: 0
 *               notes:
 *                 type: string
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Score configuration created successfully
 *       400:
 *         description: Bad request (validation error)
 */
router.post(
  "/score-config",
  authenticateToken,
  validateRequest(createScoreConfigSchema),
  CreditController.createScoreConfig
);

/**
 * @swagger
 * /api/credit/score-config/{id}:
 *   put:
 *     summary: Update existing score configuration (admin function)
 *     description: Updates an existing score configuration by ID. If updating to enabled, all other configs will be disabled.
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Configuration ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *               - scoreRanges
 *             properties:
 *               id:
 *                 type: integer
 *                 description: Configuration ID (must match path parameter)
 *               name:
 *                 type: string
 *                 description: Name/identifier for this configuration
 *               scoreRanges:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - min
 *                     - max
 *                     - creditAmount
 *                   properties:
 *                     min:
 *                       type: integer
 *                       minimum: 1
 *                       maximum: 1000
 *                     max:
 *                       type: integer
 *                       minimum: 1
 *                       maximum: 1000
 *                     creditAmount:
 *                       type: number
 *                       minimum: 0
 *                     label:
 *                       type: string
 *               isEnabled:
 *                 type: boolean
 *               defaultCreditAmount:
 *                 type: number
 *                 minimum: 0
 *               notes:
 *                 type: string
 *               metadata:
 *                 type: object
 *     responses:
 *       200:
 *         description: Score configuration updated successfully
 *       400:
 *         description: Bad request (validation error)
 *       404:
 *         description: Score configuration not found
 */
router.put(
  "/score-config/:id",
  authenticateToken,
  validateRequest(updateScoreConfigSchema),
  CreditController.updateScoreConfig
);

/**
 * @swagger
 * /api/credit/score-config/{id}:
 *   delete:
 *     summary: Soft delete score configuration (admin function)
 *     description: Soft deletes a score configuration by setting isDeleted to true. The configuration will no longer appear in queries.
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Configuration ID to delete
 *     responses:
 *       200:
 *         description: Score configuration deleted successfully
 *       400:
 *         description: Bad request (already deleted)
 *       404:
 *         description: Score configuration not found
 */
router.delete(
  "/score-config/:id",
  authenticateToken,
  CreditController.deleteScoreConfig
);

/**
 * @swagger
 * /api/credit/score-config/{id}/restore:
 *   post:
 *     summary: Restore soft deleted score configuration (admin function)
 *     description: Restores a previously soft deleted score configuration by setting isDeleted to false.
 *     tags: [Credit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Configuration ID to restore
 *     responses:
 *       200:
 *         description: Score configuration restored successfully
 *       400:
 *         description: Bad request (not deleted)
 *       404:
 *         description: Score configuration not found
 */
router.post(
  "/score-config/:id/restore",
  authenticateToken,
  CreditController.restoreScoreConfig
);

export default router;
