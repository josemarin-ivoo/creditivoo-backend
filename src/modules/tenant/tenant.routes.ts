import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { TenantController } from "./tenant.controller";
import { checkRole } from "@middleware/RoleMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import {
  createTenantSchema,
  updateTenantSchema,
  checkSlugAvailabilitySchema,
} from "./tenant.validator";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Tenant
 *   description: Tenant management endpoints
 */

/**
 * @swagger
 * /api/tenants/check-slug-availability:
 *   get:
 *     summary: Check if a slug is available for use
 *     tags: [Tenant]
 *     description: Verifies if a slug is available for creating or updating a tenant. Optionally excludes a tenant ID from the check (useful when updating).
 *     parameters:
 *       - in: query
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$'
 *         description: The slug to check (lowercase letters, numbers, and hyphens only)
 *         example: mi-tenant-123
 *       - in: query
 *         name: excludeId
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Optional tenant ID to exclude from the check (useful when updating an existing tenant)
 *         example: 5
 *     responses:
 *       200:
 *         description: Slug availability check result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 available:
 *                   type: boolean
 *                   description: Whether the slug is available
 *                   example: true
 *       400:
 *         description: Bad request (invalid slug format or missing slug parameter)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Slug parameter is required"
 */
router.get(
  "/check-slug-availability",
  validateRequest(checkSlugAvailabilitySchema, "query"),
  TenantController.checkSlugAvailability
);

/**
 * @swagger
 * /api/tenants/by-domain/data:
 *   get:
 *     summary: Get tenant by subdomain
 *     tags: [Tenant]
 *     description: Retrieve tenant information by subdomain
 *     responses:
 *       200:
 *         description: Tenant data retrieved successfully
 */
router.get("/by-domain/data", TenantController.getTenantBySubdomain);

/**
 * @swagger
 * /api/tenants:
 *   get:
 *     summary: Get all tenants
 *     tags: [Tenant]
 *     security:
 *       - bearerAuth: []
 *     description: Retrieve a paginated list of all tenants
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number for pagination
 *         example: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 50
 *           minimum: 1
 *           maximum: 100
 *         description: Number of items per page
 *         example: 50
 *     responses:
 *       200:
 *         description: List of tenants retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       name:
 *                         type: string
 *                         example: "Mi Tenant"
 *                       slug:
 *                         type: string
 *                         example: "mi-tenant"
 *                       description:
 *                         type: string
 *                         nullable: true
 *                       address:
 *                         type: string
 *                         nullable: true
 *                       latitude:
 *                         type: number
 *                         nullable: true
 *                       longitude:
 *                         type: number
 *                         nullable: true
 *                       isDeleted:
 *                         type: boolean
 *                         example: false
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                       updatedAt:
 *                         type: string
 *                         format: date-time
 *                 total:
 *                   type: integer
 *                   description: Total number of tenants
 *                   example: 100
 *                 page:
 *                   type: integer
 *                   description: Current page number
 *                   example: 1
 *                 pageSize:
 *                   type: integer
 *                   description: Items per page
 *                   example: 50
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get(
  "/",
  authenticateToken,
  tenantMiddleware,
  TenantController.getAllTenants
);

/**
 * @swagger
 * /api/tenants/{id}:
 *   get:
 *     summary: Get tenant by ID
 *     tags: [Tenant]
 *     security:
 *       - bearerAuth: []
 *     description: Retrieve a specific tenant by its ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Tenant ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Tenant retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 name:
 *                   type: string
 *                   example: "Mi Tenant"
 *                 slug:
 *                   type: string
 *                   example: "mi-tenant"
 *                 description:
 *                   type: string
 *                   nullable: true
 *                 address:
 *                   type: string
 *                   nullable: true
 *                 latitude:
 *                   type: number
 *                   nullable: true
 *                 longitude:
 *                   type: number
 *                   nullable: true
 *                 isDeleted:
 *                   type: boolean
 *                   example: false
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Bad request (missing or invalid tenant ID)
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Tenant not found
 */
router.get(
  "/:id",
  authenticateToken,
  tenantMiddleware,
  TenantController.getTenantById
);

/**
 * @swagger
 * /api/tenants:
 *   post:
 *     summary: Create a new tenant
 *     tags: [Tenant]
 *     security:
 *       - bearerAuth: []
 *     description: Create a new tenant. Requires SUPER_ADMIN role. The slug must be unique and follow the pattern (lowercase letters, numbers, and hyphens only).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - slug
 *             properties:
 *               name:
 *                 type: string
 *                 description: Tenant name
 *                 example: "Mi Tenant"
 *               slug:
 *                 type: string
 *                 pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$'
 *                 description: Unique slug for the tenant (lowercase letters, numbers, and hyphens only)
 *                 example: "mi-tenant"
 *               description:
 *                 type: string
 *                 nullable: true
 *                 description: Tenant description
 *                 example: "Descripción del tenant"
 *               address:
 *                 type: string
 *                 nullable: true
 *                 description: Tenant address
 *                 example: "123 Main St"
 *               latitude:
 *                 type: number
 *                 nullable: true
 *                 description: Latitude coordinate
 *                 example: 40.7128
 *               longitude:
 *                 type: number
 *                 nullable: true
 *                 description: Longitude coordinate
 *                 example: -74.0060
 *     responses:
 *       200:
 *         description: Tenant created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 name:
 *                   type: string
 *                   example: "Mi Tenant"
 *                 slug:
 *                   type: string
 *                   example: "mi-tenant"
 *                 description:
 *                   type: string
 *                   nullable: true
 *                 address:
 *                   type: string
 *                   nullable: true
 *                 latitude:
 *                   type: number
 *                   nullable: true
 *                 longitude:
 *                   type: number
 *                   nullable: true
 *                 isDeleted:
 *                   type: boolean
 *                   example: false
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Bad request (validation error or slug already in use)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Slug \"mi-tenant\" is already in use"
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (requires SUPER_ADMIN role)
 *       500:
 *         description: Internal server error
 */
router.post(
  "/",
  authenticateToken,
  checkRole(["SUPER_ADMIN"]),
  validateRequest(createTenantSchema),
  TenantController.createTenant
);

/**
 * @swagger
 * /api/tenants/{id}:
 *   put:
 *     summary: Update a tenant
 *     tags: [Tenant]
 *     security:
 *       - bearerAuth: []
 *     description: Update an existing tenant. Requires SUPER_ADMIN or ADMIN role. All fields are optional. If slug is provided, it must be unique and follow the pattern.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Tenant ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Tenant name
 *                 example: "Mi Tenant Actualizado"
 *               slug:
 *                 type: string
 *                 pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$'
 *                 description: Unique slug for the tenant (lowercase letters, numbers, and hyphens only)
 *                 example: "mi-tenant-actualizado"
 *               description:
 *                 type: string
 *                 nullable: true
 *                 description: Tenant description
 *                 example: "Nueva descripción"
 *               address:
 *                 type: string
 *                 nullable: true
 *                 description: Tenant address
 *                 example: "456 New St"
 *               latitude:
 *                 type: number
 *                 nullable: true
 *                 description: Latitude coordinate
 *                 example: 41.8781
 *               longitude:
 *                 type: number
 *                 nullable: true
 *                 description: Longitude coordinate
 *                 example: -87.6298
 *     responses:
 *       200:
 *         description: Tenant updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 name:
 *                   type: string
 *                   example: "Mi Tenant Actualizado"
 *                 slug:
 *                   type: string
 *                   example: "mi-tenant-actualizado"
 *                 description:
 *                   type: string
 *                   nullable: true
 *                 address:
 *                   type: string
 *                   nullable: true
 *                 latitude:
 *                   type: number
 *                   nullable: true
 *                 longitude:
 *                   type: number
 *                   nullable: true
 *                 isDeleted:
 *                   type: boolean
 *                   example: false
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Bad request (validation error or slug already in use)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Slug \"mi-tenant-actualizado\" is already in use"
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (requires SUPER_ADMIN or ADMIN role)
 *       404:
 *         description: Tenant not found
 *       500:
 *         description: Internal server error
 */
router.put(
  "/:id",
  authenticateToken,
  checkRole(["SUPER_ADMIN", "ADMIN"]),
  validateRequest(updateTenantSchema),
  TenantController.updateTenant
);

/**
 * @swagger
 * /api/tenants/{id}:
 *   delete:
 *     summary: Delete a tenant (hard delete)
 *     tags: [Tenant]
 *     security:
 *       - bearerAuth: []
 *     description: Permanently delete a tenant from the database. Requires SUPER_ADMIN role. This action cannot be undone.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Tenant ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Tenant deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Tenant deleted successfully"
 *                 tenant:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     name:
 *                       type: string
 *                       example: "Mi Tenant"
 *                     slug:
 *                       type: string
 *                       example: "mi-tenant"
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (requires SUPER_ADMIN role)
 *       404:
 *         description: Tenant not found
 *       500:
 *         description: Internal server error
 */
router.delete(
  "/:id",
  authenticateToken,
  checkRole(["SUPER_ADMIN"]),
  TenantController.deleteTenant
);

/**
 * @swagger
 * /api/tenants/soft-delete/{id}:
 *   delete:
 *     summary: Soft delete a tenant
 *     tags: [Tenant]
 *     security:
 *       - bearerAuth: []
 *     description: Soft delete a tenant by setting isDeleted flag to true. Requires SUPER_ADMIN role. The tenant will not appear in regular queries but can be restored.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Tenant ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Tenant soft deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 name:
 *                   type: string
 *                   example: "Mi Tenant"
 *                 slug:
 *                   type: string
 *                   example: "mi-tenant"
 *                 isDeleted:
 *                   type: boolean
 *                   example: true
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (requires SUPER_ADMIN role)
 *       404:
 *         description: Tenant not found
 *       500:
 *         description: Internal server error
 */
router.delete(
  "/soft-delete/:id",
  authenticateToken,
  checkRole(["SUPER_ADMIN"]),
  TenantController.softDeleteTenant
);
export default router;
