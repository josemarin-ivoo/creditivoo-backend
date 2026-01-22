import { Request, Response } from "express";
import { FinancingCategoryService } from "./financingCategory.service";

export class FinancingCategoryController {
  public static async getAll(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const { page, pageSize } = req.query;

      const response = await FinancingCategoryService.getAll(
        tenantId,
        Number(page) || 1,
        Number(pageSize) || 50,
        branchId ? Number(branchId) : undefined
      );

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getById(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      if (!req.params.id) {
        res.status(400).json({ error: "FinancingCategory ID is required" });
        return;
      }

      const id = Number(req.params.id);
      const response = await FinancingCategoryService.getById(id);

      if (!response) {
        res.status(404).json({ error: "FinancingCategory not found" });
        return;
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async create(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;

      if (!tenantId) {
        res.status(400).json({ error: "Tenant ID is required" });
        return;
      }

      const data = {
        ...req.body,
        tenantId,
        ...(branchId && { branchId: Number(branchId) }),
      };

      const response = await FinancingCategoryService.create(data);
      res.status(201).json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async update(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      const data = req.body;

      const response = await FinancingCategoryService.update(id, data);

      if (!response) {
        res.status(404).json({ error: "FinancingCategory not found" });
        return;
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async delete(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      await FinancingCategoryService.delete(id);
      res.status(200).json({ message: "FinancingCategory deleted successfully" });
    } catch (error: any) {
      if (error.message?.includes("not found")) {
        res.status(404).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message });
      }
    }
  }

  public static async softDelete(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      const response = await FinancingCategoryService.softDelete(id);

      if (!response) {
        res.status(404).json({ error: "FinancingCategory not found" });
        return;
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}

