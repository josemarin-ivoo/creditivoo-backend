import { Request, Response } from "express";
import { TenantConfigService } from "./tenantConfig.service";



export class TenantConfigController {
  public async getTenantConfig(req: Request, res: Response): Promise<void> {
    try {
      const tenantId = parseInt(req.params.tenantId, 10);
      const config = await TenantConfigService.getTenantConfigByTenantId(
        tenantId
      );
      if (config) {
        res.json(config);
      } else {
        res.status(404).json({ message: "Config not found" });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public async createTenantConfig(req: Request, res: Response): Promise<void> {
    try {
      const tenantId = parseInt(req.params.tenantId, 10);
      const config = await TenantConfigService.createTenantConfig({
        ...req.body,
        tenantId,
      });
      res.status(201).json(config);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public async updateTenantConfig(req: Request, res: Response): Promise<void> {
    try {
      const tenantId = parseInt(req.params.tenantId, 10);
      const config = await TenantConfigService.updateTenantConfig(
        tenantId,
        req.body
      );
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public async deleteTenantConfig(req: Request, res: Response): Promise<void> {
    try {
      const tenantId = parseInt(req.params.tenantId, 10);
      await TenantConfigService.deleteTenantConfig(tenantId);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}

export default new TenantConfigController();
