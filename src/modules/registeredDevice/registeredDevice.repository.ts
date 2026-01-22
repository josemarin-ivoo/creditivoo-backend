import {
  PrismaClient,
  RegisteredDevice,
  DeviceRegisteredStatus,
  DeviceLog,
  PaymentStatus,
} from "@prisma/client";
import * as Sentry from "@sentry/node";
import moment from "moment-timezone";
import prisma from "../../prisma/client";

const registeredDeviceIncludeForExport = {
  user: true,
  branch: true,
};

export class RegisteredDeviceRepository {
  private filterLocationFromDevice(device: any): any {
    const { deviceInfo, location, ...deviceWithoutLocation } = device;

    // If deviceInfo exists, filter out location from it
    let filteredDeviceInfo = deviceInfo;
    if (deviceInfo && typeof deviceInfo === "object" && deviceInfo !== null) {
      const { location: deviceInfoLocation, ...deviceInfoWithoutLocation } =
        deviceInfo as any;
      filteredDeviceInfo = deviceInfoWithoutLocation;
    }

    return {
      ...deviceWithoutLocation,
      deviceInfo: filteredDeviceInfo,
      location: null, // Explicitly set location to null
    };
  }
  static async countRegisteredDevices(filters: any, tenantId: number | null) {
    return prisma.registeredDevice.count({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        isDeleted: false,
      },
    });
  }

  static async getRegisteredDevicesChunk({
    filters,
    tenantId,
    cursorId,
    take,
  }: {
    filters: any;
    tenantId: number | null;
    cursorId?: number;
    take: number;
  }) {
    return prisma.registeredDevice.findMany({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        id: cursorId ? { gt: cursorId } : undefined,
        isDeleted: false,
      },
      include: registeredDeviceIncludeForExport,
      orderBy: { id: "asc" },
      take,
    });
  }

  static async getAllDevices(
    tenantId: number | null,
    skip: number,
    take: number,
    imei?: string,
    status?: string,
    inactiveDays?: number,
    randomId?: string,
    withOverduePayments?: boolean,
    createdAtFrom?: string,
    createdAtTo?: string,
    sortField?: string,
    sortOrder?: string
  ): Promise<any[]> {
    const whereClause: any = {};
    const orderBy: any = {};

    if (tenantId) {
      whereClause.tenantId = tenantId;
    }

    if (imei) {
      whereClause.imei = {
        contains: imei,
        mode: "insensitive",
      };
    }

    if (randomId) {
      whereClause.randomId = {
        contains: randomId,
        mode: "insensitive",
      };
    }

    if (status) {
      whereClause.status = status;
    }

    if (inactiveDays) {
      // Calculate the date X days ago in Venezuela timezone
      const venezuelaTime = moment().tz("America/Caracas");
      const inactiveDate = venezuelaTime
        .subtract(inactiveDays, "days")
        .toDate();

      whereClause.lastConnectedAt = {
        lte: inactiveDate,
      };
    }

    if (sortField && sortOrder) {
      // if sortField is lastConnectedAt, then orderBy.lastConnectedAt = sortOrder
      orderBy[sortField] = sortOrder.toLowerCase();
    } else {
      orderBy.createdAt = "desc";
    }

    if (createdAtFrom && createdAtTo) {
      whereClause.createdAt = {
        gte: new Date(createdAtFrom + "T00:00:00.000Z"),
        lte: new Date(createdAtTo + "T23:59:59.999Z"),
      };
    } else if (createdAtFrom) {
      whereClause.createdAt = {
        gte: new Date(createdAtFrom + "T00:00:00.000Z"),
      };
    } else if (createdAtTo) {
      whereClause.createdAt = {
        lte: new Date(createdAtTo + "T23:59:59.999Z"),
      };
    }

    const devices = await prisma.registeredDevice.findMany({
      skip,
      take,
      where: {
        ...(Object.keys(whereClause).length > 0 ? whereClause : undefined),
        isDeleted: false,
        ...(withOverduePayments
          ? {
              purchase: {
                payments: {
                  some: {
                    status: PaymentStatus.PASS_DUE,
                  },
                },
              },
            }
          : {}),
      },
      orderBy: {
        ...orderBy,
      },
      include: {
        purchase: {
          include: {
            user: true,
            payments: true,
            device: true,
            financingType: true,
            tenant: true,
          },
        },
      },
    });

    // Filter out location and deviceInfo from the response
    return devices ;
  }

  static async getRegisteredDeviceByImei(
    imei: string
  ): Promise<RegisteredDevice | null> {
    return prisma.registeredDevice.findFirst({
      where: {
        imei,
        isDeleted: false,
      },
    });
  }

  static async findRegisteredDeviceByPurchaseId(
    purchaseId: number
  ): Promise<RegisteredDevice | null> {
    return prisma.registeredDevice.findFirst({
      where: {
        purchaseId,
        isDeleted: false,
      },
    });
  }

  static async findRegisteredDevicesByPurchaseIds(
    purchaseIds: number[]
  ): Promise<RegisteredDevice[]> {
    return prisma.registeredDevice.findMany({
      where: {
        purchaseId: { in: purchaseIds },
        isDeleted: false,
      },
    });
  }

  static async getRegisteredDevicesCountByTenantId(tenantId: number): Promise<number> {
    return prisma.registeredDevice.count({
      where: { tenantId, isDeleted: false },
    });
  }

  static async delete(id: number): Promise<RegisteredDevice> {
    // return prisma.registeredDevice.delete({
    //   where: { id },
    // });
    // soft delete
    return prisma.registeredDevice.update({
      where: { id },
      data: {
        isDeleted: true,
      },
    });
  }

  static async countDevices(
    tenantId: number | null,
    imei?: string,
    status?: string,
    inactiveDays?: number,
    randomId?: string,
    withOverduePayments?: boolean,
    createdAtFrom?: string,
    createdAtTo?: string,
    sortField?: string,
    sortOrder?: string
  ): Promise<number> {
    const whereClause: any = {};

    if (tenantId) {
      whereClause.tenantId = tenantId;
    }

    if (imei) {
      whereClause.imei = {
        contains: imei,
        mode: "insensitive",
      };
    }

    if (randomId) {
      whereClause.randomId = {
        contains: randomId,
        mode: "insensitive",
      };
    }

    if (status) {
      whereClause.status = status;
    }

    if (inactiveDays) {
      // Calculate the date X days ago in Venezuela timezone
      const venezuelaTime = moment().tz("America/Caracas");
      const inactiveDate = venezuelaTime
        .subtract(inactiveDays, "days")
        .toDate();

      whereClause.lastConnectedAt = {
        lte: inactiveDate,
      };
    }

    if (createdAtFrom && createdAtTo) {
      whereClause.createdAt = {
        gte: new Date(createdAtFrom + "T00:00:00.000Z"),
        lte: new Date(createdAtTo + "T23:59:59.999Z"),
      };
    } else if (createdAtFrom) {
      whereClause.createdAt = {
        gte: new Date(createdAtFrom + "T00:00:00.000Z"),
      };
    } else if (createdAtTo) {
      whereClause.createdAt = {
        lte: new Date(createdAtTo + "T23:59:59.999Z"),
      };
    }

    return prisma.registeredDevice.count({
      where: {
        ...(Object.keys(whereClause).length > 0 ? whereClause : undefined),
        isDeleted: false,
        ...(withOverduePayments
          ? {
              purchase: {
                payments: {
                  some: {
                    status: PaymentStatus.PASS_DUE,
                  },
                },
              },
            }
          : {}),
      },
    });
  }

  static async findAllByTenantId(tenantId: number): Promise<any[]> {
    const devices = await prisma.registeredDevice.findMany({
      where: { tenantId, isDeleted: false },
      include: {
        purchase: true,
      },
    });

    // Filter out location and deviceInfo from the response
    return devices 
  }

  static async registeredDeviceHasOverduePaymentsAndIsNotLocked(
    deviceId: number
  ): Promise<boolean> {
    const device = await prisma.registeredDevice.findUnique({
      where: { id: deviceId },
      include: {
        purchase: {
          include: {
            payments: true,
          },
        },
      },
    });
    if (!device) {
      return false;
    }
    return (
      (device.purchase?.payments.some(
        (payment) => payment.status === PaymentStatus.PASS_DUE
      ) ??
        false) &&
      device.status !== DeviceRegisteredStatus.LOCKED
    );
  }

  static async findAll(): Promise<RegisteredDevice[]> {
    return prisma.registeredDevice.findMany({
      where: { isDeleted: false },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        purchase: true,
      },
    });
  }

  static async findById(id: number): Promise<RegisteredDevice | null> {
    return prisma.registeredDevice.findUnique({
      where: { id, isDeleted: false },
      include: {
        purchase: true,
      },
    });
  } //

  static async getDeviceLogs(id: number, skip: number, take: number) {
    const [logs, total] = await prisma.$transaction([
      prisma.deviceLog.findMany({
        where: { registeredDeviceId: id },
        skip,
        take,
        orderBy: {
          createdAt: "desc",
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.deviceLog.count({
        where: { registeredDeviceId: id },
      }),
    ]);

    return { logs, total };
  }

  static async findAllByIds(ids: number[]): Promise<RegisteredDevice[]> {
    return prisma.registeredDevice.findMany({
      where: { id: { in: ids }, isDeleted: false },
    });
  }

  static async create(data: any): Promise<RegisteredDevice> {
    const randomUnlockCode = Math.random().toString(36).substring(2, 15);
    const randomAdminRemoveLockPin = Math.floor(
      1000000 + Math.random() * 9000000
    );

    if (data.tenantId) data.tenantId = Number(data.tenantId);
    if (data.purchaseId) data.purchaseId = Number(data.purchaseId);

    try {
      const device = await prisma.registeredDevice.create({
        data: {
          ...data,
          status: DeviceRegisteredStatus.ACTIVE,
          unlockCode: randomUnlockCode,
          adminRemoveLockPin: randomAdminRemoveLockPin.toString(),
        },
      });

      console.info("✅ Dispositivo creado correctamente", {
        id: device.id,
        token: data.token,
        imei: data.imei,
        tenantId: data.tenantId,
        purchaseId: data.purchaseId,
      });

      return device;
    } catch (error: any) {
      Sentry.captureException(error);

      console.error("❌ Error crítico al crear dispositivo", {
        token: data.token,
        imei: data.imei,
        tenantId: data.tenantId,
        purchaseId: data.purchaseId,
        message: error.message,
        stack: error.stack,
      });

      throw new Error("No se pudo crear el dispositivo");
    }
  }

  static async update(id: number, data: any): Promise<RegisteredDevice> {
    return prisma.registeredDevice.update({
      where: { id },
      data,
    });
  }

  static async getDeviceByToken(token: string): Promise<RegisteredDevice | null> {
    return prisma.registeredDevice.findFirst({
      where: { token, registrationToken: token, isDeleted: false },
    });
  }

  static async deviceLog({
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
  }): Promise<DeviceLog> {
    return prisma.deviceLog.create({
      data: {
        registeredDeviceId,
        status,
        message,
        metadata,
        userId,
      },
    });
  }

  static async findByAndroidId(androidId: string): Promise<RegisteredDevice | null> {
    return prisma.registeredDevice.findFirst({
      where: { androidId, isDeleted: false },
    });
  }

  static async checkLocationAccess(
    deviceId: number,
    userId: number,
    tenantId?: number
  ): Promise<boolean> {
    if (!tenantId) {
      return false;
    }
    

    return false;
  }

  static async getDeviceLocation(deviceId: number): Promise<any> {
    const device = await prisma.registeredDevice.findUnique({
      where: { id: deviceId },
      select: {
        id: true,
        location: true,
        deviceInfo: true,
      },
    });

    return device;
  }

  static async grantLocationAccess(
    deviceId: number,
    userId: number,
    tenantId: number,
    expiresAt?: Date
  ): Promise<any> {
    return ""
  }

  static async revokeLocationAccess(
    deviceId: number,
    userId: number,
    tenantId: number
  ): Promise<any> {
    return  ""
  }
}
