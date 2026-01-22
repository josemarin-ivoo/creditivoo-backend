import { Request, Response } from "express";
import { SubCategoryService } from "./subCategory.service";



export class SubCategoryController {
  static async create(req: Request, res: Response) {
    try {
      const { name, description, categoryId } = req.body;
      const subCategory = await SubCategoryService.createSubCategory({
        name,
        description,
        categoryId,
      });

      res.status(201).json(subCategory);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const { page, pageSize, categoryId, brandId, is_device } = req.query;

      const filters = {
        page: Number(page) || 1,
        pageSize: Number(pageSize) || 10,
        categoryId: categoryId ? Number(categoryId) : undefined,
        brandId: brandId ? Number(brandId) : undefined,
        isDevice: is_device === "true",
        branchId,
      };

      const subCategories = await SubCategoryService.getAllSubCategories(
        filters,
        tenantId
      );
      res.json(subCategories);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const subCategory = await SubCategoryService.getSubCategoryById(
        Number(id)
      );
      res.json(subCategory);
    } catch (error: any) {
      res.status(404).json({ message: error.message });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { name, description, categoryId, brandIds, htmlText } = req.body;

      const subCategory = await SubCategoryService.updateSubCategory(
        Number(id),
        {
          name,
          description,
          categoryId,
          brandIds,
          htmlText,
        }
      );

      res.json(subCategory);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await SubCategoryService.deleteSubCategory(Number(id));
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async softDeleteSubCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await SubCategoryService.softDeleteSubCategory(Number(id));
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }
} 