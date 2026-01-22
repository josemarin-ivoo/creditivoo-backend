import { Request, Response } from "express";
import { PlanGroupService } from "./planGroup.service";

export class PlanGroupController {
  public static async getAll(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { page, pageSize } = req.query;

      const response = await PlanGroupService.getAll(
        Number(page) || 1,
        Number(pageSize) || 50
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
        res.status(400).json({ error: "PlanGroup ID is required" });
        return;
      }

      const id = Number(req.params.id);
      const response = await PlanGroupService.getById(id);

      if (!response) {
        res.status(404).json({ error: "PlanGroup not found" });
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
      console.log(req.body);
      const response = await PlanGroupService.create(req.body);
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

      const response = await PlanGroupService.update(id, data);

      if (!response) {
        res.status(404).json({ error: "PlanGroup not found" });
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
      await PlanGroupService.delete(id);
      res.status(200).json({ message: "PlanGroup deleted successfully" });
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
      const response = await PlanGroupService.softDelete(id);

      if (!response) {
        res.status(404).json({ error: "PlanGroup not found" });
        return;
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getFinancingTypesByGroupId(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!id) {
         res.status(400).json({ error: "PlanGroup ID is required" });
         return;
      }
      const response = await PlanGroupService.getFinancingTypesByGroupId(id);
      res.json(response);
    } catch (error: any) {
      if (error.message?.includes("not found")) {
        res.status(404).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message });
      }
    }
  }
}
