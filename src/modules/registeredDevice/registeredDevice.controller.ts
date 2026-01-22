import { Request, Response } from "express";
import { RegisteredDeviceService } from "./registeredDevice.service";
import { jsonToXlsxBuffer } from "@/utils/excel";
 
import { RoleName } from "@prisma/client";



export class RegisteredDeviceController {
  public static async exportRegisteredDevices(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const {
        status,
        inactiveDays,
        createdAtFrom,
        createdAtTo,
        withOverduePayments,
      } = req.query;

      if (!tenantId) {
        res.status(400).json({ message: "Tenant ID is required" });
        return;
      }

      if (!createdAtFrom || !createdAtTo) {
        res.status(400).json({
          message: "Es necesario seleccionar un rango de fecha de creación",
        });
        return;
      }

      if (createdAtFrom > createdAtTo) {
        res.status(400).json({
          message:
            "La fecha de creación desde no puede ser mayor a la fecha de creación hasta",
        });
        return;
      }

      const from = new Date(createdAtFrom as string);
      const to = new Date(createdAtTo as string);
      const diffTime = Math.abs(to.getTime() - from.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 100) {
        res.status(400).json({
          message: "El rango de fecha no puede ser mayor a 100 días",
        });
        return;
      }

      const filters = {
        status: status ? String(status) : undefined,
        inactiveDays: inactiveDays ? Number(inactiveDays) : undefined,
        withOverduePayments: withOverduePayments === "true",
        createdAtFrom: createdAtFrom ? String(createdAtFrom) : undefined,
        createdAtTo: createdAtTo ? String(createdAtTo) : undefined,
      };

      const devices =
        await RegisteredDeviceService.getAllRegisteredDevicesForExport(
          filters,
          tenantId,
          branchId
        );

      const buffer = jsonToXlsxBuffer(devices, "Dispositivos");

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader(
        "Content-Disposition",
        "attachment; filename=dispositivos.xlsx"
      );
      res.setHeader("Content-Encoding", "identity");

      res.end(buffer);
    } catch (error: any) {
      console.error("Error in exportRegisteredDevices:", error);

      if (error.message === "MAX_ROWS_EXCEEDED") {
        res.status(400).json({
          message:
            "El reporte excede el límite de 50 000 filas; refine los filtros.",
        });
        return;
      }

      res.status(500).json({
        message: "An error occurred while exporting the registered devices",
      });
    }
  }

  public static async getAllDevices(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;

      //extract sort ex: sortField=lastConnectedAt&sortOrder=ASC
      const {
        page,
        pageSize,
        imei,
        randomId,
        withOverduePayments,
        createdAtFrom,
        createdAtTo,
        sortField,
        sortOrder,
      } = req.query;
      const { status, inactiveDays } = req.query;
      const paginationResponse = await RegisteredDeviceService.getAllDevices(
        tenantId,
        Number(page) || 1,
        Number(pageSize) || 50,
        imei as string,
        status as string,
        Number(inactiveDays) || 0,
        randomId as string,
        withOverduePayments === "true",
        createdAtFrom ? String(createdAtFrom) : undefined,
        createdAtTo ? String(createdAtTo) : undefined,
        sortField ? String(sortField) : undefined,
        sortOrder ? String(sortOrder) : undefined
      );

      res.json(paginationResponse);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async exchangeAndroidId(req: Request, res: Response) {
    try {
      const { androidId } = req.body;
      const device = await RegisteredDeviceService.exchangeAndroidId(androidId);
      res.status(200).json({
        randomId: device?.randomId,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error al obtener el dispositivo" });
    }
  }

  public static async getDeviceById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const device = await RegisteredDeviceService.getDeviceById(Number(id));
      res.status(200).json(device);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error al obtener el dispositivo" });
    }
  }

  public static async getDeviceLogs(req: Request, res: Response) {
    try {
      const { page, pageSize } = req.query;
      const { id } = req.params;
      const log = await RegisteredDeviceService.getDeviceLogs(
        Number(id),
        Number(page) || 1,
        Number(pageSize) || 10
      );
      res.status(200).json(log);
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: "Error al obtener el log del dispositivo" });
    }
  }

  public static async deleteDevice(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const device = await RegisteredDeviceService.deleteDevice(Number(id));
      res.status(201).json(device);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error al eliminar el dispositivo" });
    }
  }

  public static async createDevice(req: Request, res: Response) {
    try {
      const payload: any = req;
      const data = req.body;

      console.log("Provisionando", data);

      const device = await RegisteredDeviceService.createDevice({
        ...data,
        token: payload.device?.token,
        imei: data?.imei || payload?.device.imei,
        imeiSource: data?.imei ? "data.imei" : "payload.device.imei",
      });
      res.status(201).json(device);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error al crear el dispositivo" });
    }
  }

  // update
  public static async updateDevice(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ message: "ID is required" });
      }
      const data = req.body;

      console.log("Dataaaaaaaaaaaa", data);

      if (data.lastUnlockTime) {
        data.lastConnectedAt = new Date(
          new Date(data.lastUnlockTime).toLocaleString("en-US", {
            timeZone: "America/Caracas",
          })
        );
        delete data.lastUnlockTime;
      }

      if (data.lastHeartbeat) {
        data.lastHeartbeat = new Date(
          new Date(data.lastHeartbeat).toLocaleString("en-US", {
            timeZone: "America/Caracas",
          })
        );
      }

      if (data.location) {
        data.location = {
          ...data.location,
          updatedAt: new Date(),
        };
      }

      const device = await RegisteredDeviceService.updateRegisteredDevice(
        Number(id),
        data
      );
      res.status(201).json(device);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error al actualizar el dispositivo" });
    }
  }

  public static async findNotSupportDevices(req: Request, res: Response) {
    try {
      //TODO: get from db
      const notSupported = [
        "2409BRN2CL",
        "2409BRN2CA",
        "2409BRN2CG",
        "2409BRN2C",
      ];
      res.status(200).json(notSupported);
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: "Error al obtener los dispositivos no soportados" });
    }
  }

  public static async getLocation(req: Request, res: Response) {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const userId = requestWithTenant.user?.id;
      const { id } = req.params;

      if (!userId) {
        res.status(400).json({ message: "Tenant ID and User ID are required" });
        return;
      }

      const isUserSuperAdmin =
        requestWithTenant.user?.role?.name === RoleName.SUPER_ADMIN;

      if (!isUserSuperAdmin && !tenantId) {
        res.status(400).json({ message: "Tenant ID is required" });
        return;
      }

      const location = await RegisteredDeviceService.getDeviceLocation(
        Number(id),
        userId,
        tenantId,
        isUserSuperAdmin
      );

      res.json(location);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  public static async deviceLog(req: Request, res: Response) {
    try {
      const data = req.body;
      const log = await RegisteredDeviceService.deviceLog(data);
      res.status(201).json(log);
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: "Error al crear el log del dispositivo" });
    }
  }
}
