import { Router } from "express";
import { PlanGroupController } from "./planGroup.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: PlanGroup
 *   description: PlanGroup management endpoints
 */

/**
 * @swagger
 * /api/planGroups:
 *   get:
 *     summary: Get all planGroups
 *     tags: [PlanGroup]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: List of planGroups
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/PlanGroup'
 *                 total:
 *                   type: integer
 *                 page:
 *                   type: integer
 *                 pageSize:
 *                   type: integer
 */
router.get(
  "/",
  authenticateToken,
  PlanGroupController.getAll
);

/**
 * @swagger
 * /api/planGroups/{id}:
 *   get:
 *     summary: Get planGroup by ID
 *     tags: [PlanGroup]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: PlanGroup found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PlanGroup'
 *       404:
 *         description: PlanGroup not found
 */
router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  PlanGroupController.getById
);

/**
 * @swagger
 * /api/planGroups/{id}/plans:
 *   get:
 *     summary: Get financing plans by PlanGroup ID
 *     tags: [PlanGroup]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of financing plans found
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/FinancingType'
 *       404:
 *         description: PlanGroup not found
 */
router.get(
  "/:id/plans",
  authenticateToken,
  PlanGroupController.getFinancingTypesByGroupId
);

/**
 * @swagger
 * /api/planGroups:
 *   post:
 *     summary: Create a new planGroup
 *     tags: [PlanGroup]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreatePlanGroup'
 *     responses:
 *       201:
 *         description: PlanGroup created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PlanGroup'
 *       400:
 *         description: Bad request
 */
router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  PlanGroupController.create
);

/**
 * @swagger
 * /api/planGroups/{id}:
 *   put:
 *     summary: Update a planGroup
 *     tags: [PlanGroup]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdatePlanGroup'
 *     responses:
 *       200:
 *         description: PlanGroup updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PlanGroup'
 *       404:
 *         description: PlanGroup not found
 */
router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  PlanGroupController.update
);

/**
 * @swagger
 * /api/planGroups/{id}:
 *   delete:
 *     summary: Delete a planGroup
 *     tags: [PlanGroup]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: PlanGroup deleted successfully
 *       404:
 *         description: PlanGroup not found
 */
router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  PlanGroupController.delete
);

/**
 * @swagger
 * /api/planGroups/soft-delete/{id}:
 *   delete:
 *     summary: Soft delete a planGroup
 *     tags: [PlanGroup]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: PlanGroup soft deleted successfully
 *       404:
 *         description: PlanGroup not found
 */
router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  PlanGroupController.softDelete
);

export default router;
