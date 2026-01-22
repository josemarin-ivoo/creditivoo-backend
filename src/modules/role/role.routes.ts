import { Router } from "express";
import { RoleController } from "./role.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";

const router = Router();

router.post(
  "/custom-roles",
  authenticateToken,
  RoleController.createCustomRole
);

// Obtener todos los CustomRoles de un Tenant
router.get(
  "/custom-roles/tenant/:tenantId",
  authenticateToken,
  RoleController.getCustomRoles
);

// Obtener un CustomRole específico
router.get(
  "/custom-roles/:id",
  authenticateToken,
  RoleController.getCustomRoleById
);

// Actualizar un CustomRole
router.put(
  "/custom-roles/:id",
  authenticateToken,
  RoleController.updateCustomRole
);

// Eliminar un CustomRole
router.delete(
  "/custom-roles",
  authenticateToken,
  tenantMiddleware,
  RoleController.deleteCustomRole
);

export default router;
