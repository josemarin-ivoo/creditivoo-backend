import { Request, Response } from "express";
import { InventoryService } from "./inventory.service";


export class InventoryController {
  public static async getAllInventory(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const { page, pageSize } = req.query;
      const paginationResponse = await InventoryService.getAllInventory(
        tenantId,
        Number(page) || 1,
        Number(pageSize) || 50,
        branchId
      );

      res.json(paginationResponse);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async getInventoryById(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { id } = req.params;
      const inventory = await InventoryService.getInventoryById(id);
      res.json(inventory);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async updateInventory(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { id } = req.params;
      const { quantity, unitCost } = req.body;
      const inventory = await InventoryService.updateInventory(id, quantity, unitCost);
      res.json(inventory);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async createInventory(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { deviceId, tenantId, quantity , unitCost , branchId } = req.body;
      const inventory = await InventoryService.createInventory({
        tenantId,
        deviceId,
        quantity,
        unitCost,
        branchId
      });
      res.json(inventory);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async createInventoryProduct(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { productId, tenantId, quantity, unitCost } = req.body;
      const inventory = await InventoryService.createInventoryProduct({
        productId,
        tenantId,
        quantity,
        unitCost
      });
      res.json(inventory);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async getInventorySummary(
    req: any,
    res: Response
  ): Promise<void> {
    try {
      const tenantId = req.tenantId
      if (tenantId === undefined || tenantId === null) {
        res.status(400).json({ error: "Tenant ID is required" });
        return;
      }

      const summary = await InventoryService.getInventorySummary(Number(tenantId));
      res.json(summary);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async softDeleteInventory(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { id } = req.params;
      const inventory = await InventoryService.softDeleteInventory(Number(id));
      res.json(inventory);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
}
