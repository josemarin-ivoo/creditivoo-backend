import { Router } from "express";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { checkRole } from "@middleware/RoleMiddleware";
import TenantConfigController from "./tenantConfig.controller";

const router = Router();



router.get(
    "/:tenantId",
    authenticateToken,
    checkRole(["SUPER_ADMIN", "ADMIN"]),
    TenantConfigController.getTenantConfig
  );
  
  router.post(
    "/:tenantId",
    authenticateToken,
    checkRole(["SUPER_ADMIN"]),
    TenantConfigController.createTenantConfig
  );
  
  router.put(
    "/:tenantId",
    authenticateToken,
    checkRole(["SUPER_ADMIN"]),
    TenantConfigController.updateTenantConfig
  );
  
  router.delete(
    "/:tenantId",
    authenticateToken,
    checkRole(["SUPER_ADMIN"]),
    TenantConfigController.deleteTenantConfig
  );
  
  export default router;