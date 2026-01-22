import { Request, Response } from "express";
import { BranchService } from "./branch.service";
 import { AuthUser } from "@/types/prismaTypes";




export class BranchController {
  public static async getAllBranches(
    req: any,
    res: Response
  ): Promise<void> {
    try {
      const { page, pageSize, tenantId } = req.query;
      const user: AuthUser = req.user;
      const response = await BranchService.getAllBranches(
        user,
        Number(page) || 1,
        Number(pageSize) || 50,
        tenantId ? Number(tenantId) : undefined
      );
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  // public static async getBranchesByUser(
  //   req: any,
  //   res: Response
  // ): Promise<void> {
  //   try {
  //     const user = req.user as User;
  //     const tenantId = user.tenantId;
  //     const branchIds = user.branchs.map((branch: any) => branch.id);
  //     const response = await BranchService.getBranchesByUser(tenantId, branchIds);
  //     res.json(response);
  //   } catch (error: any) {
  //     res.status(500).json({ error: error.message });
  //   }
  // }

  public static async getBranchById(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      if (!req.params.id) {
        res.status(400).json({ error: "Branch ID is required" });
        return;
      }
      const branchId = Number(req.params.id);
      const response = await BranchService.getBranchById(branchId);
      if (!response) {
        res.status(404).json({ error: "Branch not found" });
        return;
      }
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async createBranch(req: Request, res: Response): Promise<void> {
    try {
      const { name, description, tenantId } = req.body;
      
      if (!name || !tenantId) {
        res.status(400).json({ error: "Name and tenantId are required" });
        return;
      }

      const response = await BranchService.createBranch({
        name,
        description,
        tenantId: Number(tenantId),
      });
      res.status(201).json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async updateBranch(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const { name, description } = req.body;

      if (!name && !description) {
        res.status(400).json({ error: "At least one field to update is required" });
        return;
      }

      const response = await BranchService.updateBranch(id, { name, description });
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async deleteBranch(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      await BranchService.deleteBranch(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async softDeleteBranch(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      await BranchService.softDeleteBranch(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getBranchesByTenantId(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const tenantId = Number(req.params.tenantId);
      const response = await BranchService.getBranchesByTenantId(tenantId);
      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
} 