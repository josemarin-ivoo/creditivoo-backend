import {
  DeviceRegisteredStatus,
  PaymentStatus,
  RegisteredDevice,
} from "@prisma/client";
import { RegisteredDeviceModel } from "@models/RegisteredDeviceModel";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import * as Sentry from "@sentry/node";
   import { generateRandomId } from "@utils/auth.util";
import { registeredDeviceExportMapper } from "@response/RegisteredDeviceExportMapper";
import moment from "moment";
import { NotificationService } from "../notification/notification.service";
 
const registeredDeviceModel = new RegisteredDeviceModel();
 const notificationService = new NotificationService();

export class RegisteredDeviceService {
  public static async getAllRegisteredDevicesForExport(
    {
      status,
      inactiveDays,
      withOverduePayments,
      createdAtFrom,
      createdAtTo,
    }: any,
    tenantId: number | null,
    branchId?: number
  ): Promise<any> {
    try {
      const filters: any = {};

      if (status) {
        filters.status = status;
      }

      if (createdAtFrom && createdAtTo) {
        filters.createdAt = {
          gte: new Date(createdAtFrom + "T00:00:00.000Z"),
          lte: new Date(createdAtTo + "T23:59:59.999Z"),
        };
      }

      if (inactiveDays) {
        // Calculate the date X days ago in Venezuela timezone
        const venezuelaTime = moment().tz("America/Caracas");
        const inactiveDate = venezuelaTime
          .subtract(inactiveDays, "days")
          .toDate();

        filters.lastConnectedAt = {
          lte: inactiveDate,
        };
      }

      if (withOverduePayments) {
        filters.purchase = {
          payments: {
            some: {
              status: PaymentStatus.PASS_DUE,
            },
          },
        };
      }

      if (branchId !== undefined && branchId !== null) {
        filters.branchId = branchId;
      }

      const CHUNK_SIZE = 1000;
      const MAX_ROWS = 50_000;

      const totalRows = await registeredDeviceModel.countRegisteredDevices(
        filters,
        tenantId
      );
      if (totalRows > MAX_ROWS) {
        console.log(
          "El reporte excede el límite de 50 000 filas. Es necesario refinar los filtros."
        );
        throw new Error("MAX_ROWS_EXCEEDED");
      }

      let cursorId: number | undefined;
      const result: any[] = [];

      while (true) {
        const chunk = await registeredDeviceModel.getRegisteredDevicesChunk({
          filters,
          tenantId,
          cursorId,
          take: CHUNK_SIZE,
        });

        if (!chunk.length) break;

        result.push(...chunk.map(registeredDeviceExportMapper));

        cursorId = chunk[chunk.length - 1].id;

        if (result.length >= MAX_ROWS) {
          console.log(
            "El reporte excede el límite de 50 000 filas. Es necesario refinar los filtros."
          );
          throw new Error("MAX_ROWS_EXCEEDED");
        }
      }

      return result;
    } catch (error) {
      console.error(
        "Error retrieving all registered devices for export:",
        error
      );
      if (error instanceof Error && error.message === "MAX_ROWS_EXCEEDED") {
        throw error;
      }
      throw new Error(
        "An error occurred while retrieving the registered devices for export."
      );
    }
  }

  static async getAllDevices(
    tenantId: number | null,
    page: number,
    pageSize: number,
    imei?: string,
    status?: string,
    inactiveDays?: number,
    randomId?: string,
    withOverduePayments?: boolean,
    createdAtFrom?: string,
    createdAtTo?: string,
    sortField?: string,
    sortOrder?: string
  ): Promise<PaginationResponse<RegisteredDevice>> {
    const pagination = new PaginationRequest(page, pageSize);

    const total = await registeredDeviceModel.countDevices(
      tenantId,
      imei,
      status,
      inactiveDays,
      randomId,
      withOverduePayments,
      createdAtFrom,
      createdAtTo
    );
    const data = await registeredDeviceModel.getAllDevices(
      tenantId,
      pagination.skip,
      pagination.take,
      imei,
      status,
      inactiveDays,
      randomId,
      withOverduePayments,
      createdAtFrom,
      createdAtTo,
      sortField,
      sortOrder
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  public static async exchangeAndroidId(androidId: string) {
    try {
      const device = await registeredDeviceModel.findByAndroidId(androidId);
      return {
        randomId: device?.randomId,
      };
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  public static async getDeviceLocation(
    deviceId: number,
    userId: number,
    tenantId?: number,
    isSuperAdmin?: boolean
  ): Promise<any> {
    try {
      const hasAccess = isSuperAdmin
        ? true
        : await registeredDeviceModel.checkLocationAccess(
            deviceId,
            userId,
            tenantId
          );

      if (!hasAccess) {
        throw new Error("User does not have access to this device's location");
      }

      const location = await registeredDeviceModel.getDeviceLocation(deviceId);

      if (!location) {
        throw new Error("Device location not found");
      }

      return location;
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  public static async grantLocationAccess(
    deviceId: number,
    tenantId: number,
    userId: number,
    expiresAt?: Date
  ): Promise<any> {
    try {
      return await registeredDeviceModel.grantLocationAccess(
        deviceId,
        userId,
        tenantId,
        expiresAt
      );
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  public static async revokeLocationAccess(
    deviceId: number,
    tenantId: number,
    userId: number
  ): Promise<any> {
    try {
      return await registeredDeviceModel.revokeLocationAccess(
        deviceId,
        userId,
        tenantId
      );
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  public static async getDeviceById(id: number) {
    const device = await registeredDeviceModel.findById(id);
    return device;
  }

  public static async getDeviceLogs(id: number, page: number, pageSize: number) {
    const pagination = new PaginationRequest(page, pageSize);
    const { logs, total } = await registeredDeviceModel.getDeviceLogs(
      id,
      pagination.skip,
      pagination.take
    );
    return PaginationResponseMapper.map(
      logs,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  public static async deleteDevice(id: number) {
    try {
      const device = await registeredDeviceModel.delete(id);
      return device;
    } catch (error) {
      console.error(error);
      throw new Error("Error al eliminar el dispositivo");
    }
  }

  public static async updateRegisteredDevice(registeredDeviceId: number, data: any) {
    
  }

  public static async createDevice(data: any) {
    
  }

  public static async findRegisteredDeviceByPurchaseId(
    purchaseId: number
  ): Promise<any> {
     
  }

  public static async updateLockCode(registeredDeviceId: number) {
    // create 9 digits random code alpha numeric
    const randomUnlockCode = Math.random().toString(36).substring(2, 15);
    await registeredDeviceModel.update(registeredDeviceId, {
      unlockCode: randomUnlockCode,
    });
    return randomUnlockCode;
  }

  public static async getRegisteredDevicesByPurchaseIds(
    purchaseIds: number[]
  ): Promise<RegisteredDevice[]> {
    const devices =
      await registeredDeviceModel.findRegisteredDevicesByPurchaseIds(
        purchaseIds
      );
    return devices;
  }

  public static async deviceLog({
    registeredDeviceId,
    status,
    message,
    metadata,
    userId,
  }: {
    registeredDeviceId: number;
    status?: DeviceRegisteredStatus;
    message: string;
    metadata: any;
    userId?: number;
  }) {
    try {
      const log = await registeredDeviceModel.deviceLog({
        registeredDeviceId,
        status,
        message,
        metadata,
        userId,
      });
      return log;
    } catch (error) {
      console.error(error);
      // Don't throw error
      //throw new Error("Error al crear el log del dispositivo");
    }
  }

  private validateAndProcessDeviceInfo(deviceInfo: any): any {
    try {
      // If deviceInfo is already an object, return it as is
      if (typeof deviceInfo === "object" && deviceInfo !== null) {
        return deviceInfo;
      }

      // If deviceInfo is a string, try to parse it as JSON
      if (typeof deviceInfo === "string") {
        try {
          return JSON.parse(deviceInfo);
        } catch (parseError) {
          console.warn("Failed to parse deviceInfo JSON:", parseError);
          return null;
        }
      }

      // If deviceInfo is not valid, return null
      return null;
    } catch (error: any) {
      console.error("Error validating deviceInfo:", error);
      Sentry.captureException(error);
      return null;
    }
  }
  
}
