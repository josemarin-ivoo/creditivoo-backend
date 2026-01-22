import { Device, InventoryStatus } from "@prisma/client";
import prisma from "../../prisma/client";

export class DeviceRepository {
  static async getAllDevices(
    tenantId: number | null,
    skip: number,
    take: number,
    branchId?: number
  ): Promise<Device[]> {
    const whereClause: any = { isDeleted: false };

    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    const devices = await prisma.device.findMany({
      skip,
      take,
      where: whereClause,
      include: {
        brand: true,
        devicePrices: {
          where: {
            isDeleted: false,
          },
        },
        inventory: {
          select: {
            id: true,
            quantity: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return devices.map((device) => ({
      ...device,
      available: device.inventory.reduce(
        (acc: any, inv: any) => acc + (inv.quantity || 0),
        0
      ),
    }));
  }

  static async countDevices(
    tenantId: number | null,
    branchId?: number
  ): Promise<number> {
    const whereClause: any = { isDeleted: false };

    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    return prisma.device.count({ where: whereClause });
  }

  static async getDeviceById(id: number): Promise<Device | null> {
    return prisma.device.findUnique({
      where: { id, isDeleted: false },
      include: {
        devicePrices: {
          where: {
            isDeleted: false,
          },
        },
        category: true,
        brand: {
          select: {
            name: true,
          },
        },
      },
    });
  }

  static async createDevice(data: Omit<Device, "id">): Promise<Device> {
    try {
      return prisma.device.create({ data });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async updateDevice(
    id: number,
    data: Partial<Device>
  ): Promise<Device | null> {
    try {
      const {
        id: _,
        createdAt,
        updatedAt,
        brandId,
        categoryId,
        tenantId,
        productDeviceImportId,
        ...rest
      } = data;

      const updatePayload: any = { ...rest };

      // tenant
      if (tenantId) {
        updatePayload.tenant = { connect: { id: tenantId } };
      }

      // brand
      if (brandId !== undefined) {
        updatePayload.brand = { connect: { id: brandId } };
      }

      // category
      if (categoryId === null) {
        updatePayload.category = { disconnect: true };
      } else if (categoryId !== undefined) {
        updatePayload.category = { connect: { id: categoryId } };
      }

      // productDeviceImport
      if (productDeviceImportId === null) {
        updatePayload.productDeviceImport = { disconnect: true };
      } else if (productDeviceImportId !== undefined) {
        updatePayload.productDeviceImport = {
          connect: { id: productDeviceImportId },
        };
      }

      const updatedDevice = await prisma.device.update({
        where: { id },
        data: updatePayload,
      });

      return updatedDevice;
    } catch (error) {
      console.error("Error updating device:", error);
      throw error;
    }
  }

  static async deleteDevice(id: number): Promise<Device | null> {
    return prisma.device.delete({ where: { id } });
  }

  static async softDeleteDevice(id: number): Promise<Device | null> {
    return prisma.device.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async getDevicesByBrandId(brandId: number): Promise<Device[]> {
    return prisma.device.findMany({
      where: { brandId },
      include: {
        brand: {
          select: {
            name: true,
          },
        },
        inventory: {
          select: {
            id: true,
            quantity: true,
          },
        },
      },
    });
  }

  static async findDeviceByUniqueImportOrSecondaryImportId(
    uniqueImportId: string,
    secondaryImportId?: string,
    tenantId?: number
  ): Promise<Device | null> {
    if (secondaryImportId) {
      return prisma.device.findFirst({
        where: {
          OR: [{ uniqueImportId }, { secondaryImportId }],
          tenantId: tenantId || undefined,
        },
      });
    } else {
      return prisma.device.findFirst({
        where: { uniqueImportId },
      });
    }
  }

  static async createImportedDeviceIfNotExistsByUniqueImportOrSecondaryImportId(
    uniqueImportId: string,
    deviceData: Omit<Device, "id">,
    secondaryImportId?: string,
    tenantId?: number
  ): Promise<Device | null> {
    const device = await this.findDeviceByUniqueImportOrSecondaryImportId(
      uniqueImportId,
      secondaryImportId,
      tenantId
    );
    if (device) {
      return device;
    }
    return this.createDevice(deviceData);
  }
}
