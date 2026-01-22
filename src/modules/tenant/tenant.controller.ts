import { Request, Response } from "express";
import { TenantService } from "./tenant.service";

export class TenantController {
  public static async getAllTenants(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { page, pageSize } = req.query;
      const tenantId = (req as any).tenantId;
      // Default to page 1 and pageSize 10 if not provided
      const response = await TenantService.getAllTenants(
        Number(page) || 1,
        Number(pageSize) || 50,
        tenantId
      );
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getTenantBySubdomain(
    req: Request,
    res: Response
  ): Promise<any> {
    const response = "";
    res.json(response);
  }

  public static async getTenantById(
    req: Request,
    res: Response
  ): Promise<void> {
    if (!req.params.id) {
      res.status(400).json({ error: "Tenant ID is required" });
      return;
    }
    const tenantId = Number(req.params.id);
    const response = await TenantService.getTenantById(tenantId);
    res.json(response);
  }

  public static async createTenant(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body;
      const response = await TenantService.createTenant(data);
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async updateTenant(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const data = req.body;
      const response = await TenantService.updateTenant(id, data);
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async deleteTenant(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const deletedTenant = await TenantService.deleteTenant(id);
      res
        .status(200)
        .json({
          message: "Tenant deleted successfully",
          tenant: deletedTenant,
        });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async softDeleteTenant(
    req: Request,
    res: Response
  ): Promise<void> {
    const id = Number(req.params.id);
    const response = await TenantService.softDeleteTenant(id);
    res.json(response);
  }

  public static async checkSlugAvailability(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { slug } = req.query;
      const excludeId = req.query.excludeId
        ? Number(req.query.excludeId)
        : undefined;

      if (!slug || typeof slug !== "string") {
        res.status(400).json({ error: "Slug parameter is required" });
        return;
      }

      const response = await TenantService.checkSlugAvailability(
        slug,
        excludeId
      );
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
