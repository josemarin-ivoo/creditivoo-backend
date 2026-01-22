import { Request, Response } from "express";
import { StoreService } from "./store.service";

export class StoreController {
  public static async getAllStores(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId
        ? requestWithTenant.tenantId
        : req.query.tenantId;

      const { page, pageSize } = req.query;
      const response = await StoreService.getAllStores(
        Number(page) || 1,
        Number(pageSize) || 50,
        tenantId as any
      );

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getStoreById(
    req: Request,
    res: Response
  ): Promise<void> {
    const store = await StoreService.getStoreById(Number(req.params.id));
    if (store) {
      res.json(store);
    } else {
      res.status(404).json({ message: "Store not found" });
    }
  }

  public static async createStore(req: Request, res: Response): Promise<void> {
    const store = await StoreService.createStore(req.body);
    res.status(201).json(store);
  }

  public static async updateStore(req: Request, res: Response): Promise<void> {
    const store = await StoreService.updateStore(
      Number(req.params.id),
      req.body
    );
    res.json(store);
  }

  public static async deleteStore(req: Request, res: Response): Promise<void> {
    await StoreService.deleteStore(Number(req.params.id));
    res.status(204).send();
  }

  public static async softDeleteStore(
    req: Request,
    res: Response
  ): Promise<void> {
    await StoreService.softDeleteStore(Number(req.params.id));
    res.status(204).send();
  }
} 