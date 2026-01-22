import { Router } from "express";
import { SubCategoryController } from "./subCategory.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { tenantMiddleware } from "@middleware/TenantMiddleware";
import { branchMiddleware } from "@middleware/BranchMiddleware";

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);
router.use(tenantMiddleware);

// SubCategory routes
router.post("/", SubCategoryController.create);
router.get("/", branchMiddleware, SubCategoryController.getAll);// TODO: check this on app version
router.get("/:id", SubCategoryController.getById);
router.put("/:id", SubCategoryController.update);
router.delete("/:id", SubCategoryController.delete);
router.delete("/soft-delete/:id", SubCategoryController.softDeleteSubCategory);

export default router; 