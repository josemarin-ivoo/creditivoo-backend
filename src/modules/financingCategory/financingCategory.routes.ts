import { Router } from "express";
import { FinancingCategoryController } from "./financingCategory.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: FinancingCategory
 *   description: Financing Category management endpoints
 */

/**
 * @swagger
 * /api/financing-categories:
 *   get:
 *     summary: Get all financing categories
 *     tags: [FinancingCategory]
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
 *         description: List of financing categories
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/FinancingCategory'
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
  tenantMiddleware,
  branchMiddleware,
  FinancingCategoryController.getAll
);

/**
 * @swagger
 * /api/financing-categories/{id}:
 *   get:
 *     summary: Get financing category by ID
 *     tags: [FinancingCategory]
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
 *         description: Financing category found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FinancingCategory'
 *       404:
 *         description: Financing category not found
 */
router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  FinancingCategoryController.getById
);

/**
 * @swagger
 * /api/financing-categories:
 *   post:
 *     summary: Create a new financing category
 *     tags: [FinancingCategory]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateFinancingCategory'
 *     responses:
 *       201:
 *         description: Financing category created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FinancingCategory'
 *       400:
 *         description: Bad request
 */
router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  FinancingCategoryController.create
);

/**
 * @swagger
 * /api/financing-categories/{id}:
 *   put:
 *     summary: Update a financing category
 *     tags: [FinancingCategory]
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
 *             $ref: '#/components/schemas/UpdateFinancingCategory'
 *     responses:
 *       200:
 *         description: Financing category updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FinancingCategory'
 *       404:
 *         description: Financing category not found
 */
router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  FinancingCategoryController.update
);

/**
 * @swagger
 * /api/financing-categories/{id}:
 *   delete:
 *     summary: Delete a financing category
 *     tags: [FinancingCategory]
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
 *         description: Financing category deleted successfully
 *       404:
 *         description: Financing category not found
 */
router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  FinancingCategoryController.delete
);

/**
 * @swagger
 * /api/financing-categories/soft-delete/{id}:
 *   delete:
 *     summary: Soft delete a financing category
 *     tags: [FinancingCategory]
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
 *         description: Financing category soft deleted successfully
 *       404:
 *         description: Financing category not found
 */
router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  FinancingCategoryController.softDelete
);

export default router;

