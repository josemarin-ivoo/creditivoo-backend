import { Router } from "express";
import { CategoryController } from "./category.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

router.use(authenticateToken);
router.use(tenantMiddleware);

router.post("/", CategoryController.create);
router.get("/", branchMiddleware, CategoryController.getAll);
router.get("/:id", CategoryController.getById);
router.put("/:id", CategoryController.update);
router.delete("/:id", CategoryController.delete);
router.delete("/soft-delete/:id", CategoryController.softDeleteCategory);

export default router;
