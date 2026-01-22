import { Request, Response } from "express";
import { DeviceService } from "./device.service";



export class DeviceController {
  public static async getAllDevices(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const { page, pageSize } = req.query;
      const paginationResponse = await DeviceService.getAllDevices(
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

  public static async importDevices(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;

      const userId = requestWithTenant?.user?.id;
      if (!req.file) {
        res.status(400).json({ message: "No file uploaded" });
        return;
      }
      console.log("userId", userId);
      const devices = await DeviceService.importDevices(
        tenantId,
        req.file,
        userId
      );
      res.json(devices);
    } catch (error: any) {
      if (
        error.message?.includes("no es un Excel válido") ||
        error.message?.includes("no contiene una tabla") ||
        error.message?.includes("no son válidas")
      ) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: error.message });
      }
    }
  }
  public static async validateImeiAvailability(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { imei, type } = req.body;
      const isAvailable = await DeviceService.validateImeiAvailability(
        imei,
        type as "purchase" | "enrollment"
      );
      res.json({ isAvailable: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async getDeviceById(
    req: Request,
    res: Response
  ): Promise<void> {
    const device = await DeviceService.getDeviceById(Number(req.params.id));
    if (device) {
      res.json(device);
    } else {
      res.status(404).json({ message: "Device not found" });
    }
  }

  public static async getDevicesByBrandId(
    req: Request,
    res: Response
  ): Promise<void> {
    const devices = await DeviceService.getDevicesByBrandId(
      Number(req.params.brandId)
    );
    res.json(devices);
  }

  public static async createDevice(req: Request, res: Response): Promise<void> {
    try {
      const device = await DeviceService.createDevice(req.body);
      res.status(201).json(device);
    } catch (error: any) {
      console.error("Error in cron job", error);
      res.status(500).json({ message: error.message });
    }
  }

  public static async updateDevice(req: Request, res: Response): Promise<void> {
    const device = await DeviceService.updateDevice(
      Number(req.params.id),
      req.body
    );
    if (device) {
      res.json(device);
    } else {
      res.status(404).json({ message: "Device not found" });
    }
  }

  public static async deleteDevice(req: Request, res: Response): Promise<void> {
    try {
      const brand = await DeviceService.deleteDevice(Number(req.params.id));
      res.json({ message: "Dispositivo eliminado exitosamente", brand });
    } catch (error: any) {
      if (error.message.includes("No se puede eliminar")) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({
          message:
            "Error interno del servidor al intentar eliminar dispositivo",
        });
      }
    }
  }

  public static async softDeleteDevice(
    req: Request,
    res: Response
  ): Promise<void> {
    const device = await DeviceService.softDeleteDevice(Number(req.params.id));
    res.json(device);
  }
}
