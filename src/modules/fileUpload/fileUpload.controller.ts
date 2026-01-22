import { Request, Response } from "express";
import { FileUploadService } from "./fileUpload.service";



export class FileUploadController {
  public static async uploadFile(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ error: "No file uploaded" });
        return;
      }

      const request = req as any;

      const { entityType, entityId, metadata } = req.body;
      const tenantId = request.user?.tenantId;

      const fileUpload = await FileUploadService.uploadFile(
        req.file,
        entityType,
        entityId ? Number(entityId) : undefined,
        tenantId,
        metadata ? JSON.parse(metadata) : undefined
      );

      res.json(fileUpload);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getFile(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const file = await FileUploadService.getFile(id);

      if (!file) {
        res.status(404).json({ error: "File not found" });
        return;
      }

      res.json(file);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getFilesByEntity(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { entityType, entityId } = req.params;
      const files = await FileUploadService.getFilesByEntity(
        entityType,
        Number(entityId)
      );
      res.json(files);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async getFilesByTenant(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const request = req as any;
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        res.status(400).json({ error: "Tenant ID is required" });
        return;
      }

      const files = await FileUploadService.getFilesByTenant(tenantId);
      res.json(files);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async deleteFile(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      await FileUploadService.deleteFile(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async updateFileMetadata(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = Number(req.params.id);
      const { metadata } = req.body;
      const file = await FileUploadService.updateFileMetadata(id, metadata);
      res.json(file);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
