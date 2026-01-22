import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { BranchController } from "./branch.controller";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Branch
 *   description: Branch (Sede) management endpoints
 */

/**
 * @swagger
 * /api/branches:
 *   get:
 *     summary: Get all branches
 *     tags: [Branch]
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
 *         description: List of branches
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Branch'
 */
router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  BranchController.getAllBranches
);

/**
 * @swagger
 * /api/branches/{id}:
 *   get:
 *     summary: Get branch by ID
 *     tags: [Branch]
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
 *         description: Branch found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Branch'
 *       404:
 *         description: Branch not found
 */
router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  BranchController.getBranchById
);

/**
 * @swagger
 * /api/branches/tenant/{tenantId}:
 *   get:
 *     summary: Get all branches by tenant ID (Super Admin only)
 *     tags: [Branch]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: tenantId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of branches for tenant
 */
router.get(
  "/tenant/:tenantId",
  authenticateToken,
  checkRole(["SUPER_ADMIN"]),
  BranchController.getBranchesByTenantId
);

/**
 * @swagger
 * /api/branches:
 *   post:
 *     summary: Create a new branch
 *     tags: [Branch]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateBranch'
 *     responses:
 *       201:
 *         description: Branch created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Branch'
 *       400:
 *         description: Bad request
 */
router.post(
  "/",
  authenticateToken,
  tenantMiddleware,
  checkRole(["SUPER_ADMIN", "ADMIN"]),
  BranchController.createBranch
);

/**
 * @swagger
 * /api/branches/{id}:
 *   put:
 *     summary: Update a branch
 *     tags: [Branch]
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
 *             $ref: '#/components/schemas/UpdateBranch'
 *     responses:
 *       200:
 *         description: Branch updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Branch'
 *       404:
 *         description: Branch not found
 */
router.put(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  checkRole(["SUPER_ADMIN", "ADMIN"]),
  BranchController.updateBranch
);

/**
 * @swagger
 * /api/branches/{id}:
 *   delete:
 *     summary: Delete a branch (hard delete)
 *     tags: [Branch]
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
 *         description: Branch deleted successfully
 *       404:
 *         description: Branch not found
 */
router.delete(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  checkRole(["SUPER_ADMIN"]),
  BranchController.deleteBranch
);

/**
 * @swagger
 * /api/branches/soft-delete/{id}:
 *   delete:
 *     summary: Soft delete a branch
 *     tags: [Branch]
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
 *         description: Branch soft deleted successfully
 *       404:
 *         description: Branch not found
 */
router.delete(
  "/soft-delete/:id",
  authenticateToken,
  tenantMiddleware,
  checkRole(["SUPER_ADMIN"]),
  BranchController.softDeleteBranch 
);

export default router; 