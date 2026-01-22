import { Request, Response } from "express";
import { CategoryService } from "./category.service";



export class CategoryController {
  static async create(req: Request, res: Response) {
    try {
      const { name, description, branchId } = req.body;
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const category = await CategoryService.createCategory({
        name,
        description,
        tenantId,
        branchId,
      });

      res.status(201).json(category);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const isDeviceParam = req.query.is_device;
      const isDevice = isDeviceParam === "true";
      const page = Number(req.query.page) || 1;
      const pageSize = Number(req.query.pageSize) || 10;

      
      const categories = await CategoryService.getAllCategories(
        tenantId,
        page,
        pageSize,
        isDevice,
        branchId
      );
      res.json(categories);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const category = await CategoryService.getCategoryById(Number(id));
      res.json(category);
    } catch (error: any) {
      res.status(404).json({ message: error.message });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { name, description } = req.body;

      const category = await CategoryService.updateCategory(Number(id), {
        name,
        description,
      });

      res.json(category);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await CategoryService.deleteCategory(Number(id));
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }

  static async softDeleteCategory(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await CategoryService.softDeleteCategory(Number(id));
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }
}
