import { DevicePrice, Prisma } from "@prisma/client";
import prisma from "../../prisma/client";

export class DevicePriceRepository {
  static async createDevicePrice(data: any): Promise<any> {
    try {
      return prisma.devicePrice.create({ data });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async createBulkDevicePrice(data: any): Promise<any> {
    try {
      return prisma.devicePrice.createMany({ data });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async getDevicePriceById(id: number): Promise<DevicePrice | null> {
    try {
      return prisma.devicePrice.findUnique({ where: { id } });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async getDevicePricesByDeviceId(deviceId: number): Promise<DevicePrice[]> {
    try {
      return prisma.devicePrice.findMany({
        where: { deviceId },
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async deleteDevicePricesByDeviceId(deviceId: number): Promise<void> {
    try {
      await prisma.devicePrice.deleteMany({
        where: { deviceId },
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async softDeleteDevicePricesByDeviceId(deviceId: number): Promise<void> {
    try {
      await prisma.devicePrice.updateMany({
        where: { deviceId },
        data: { isDeleted: true },
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async updateDevicePrice(id: number, data: any): Promise<DevicePrice> {
    try {
      return prisma.devicePrice.update({
        where: { id },
        data,
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async bulkUpdateDevicePrice(prices: any[]): Promise<any> {
    try {
      const updatePromises = prices.map((price) =>
        prisma.devicePrice.update({
          where: { id: price.id },
          data: {
            isActive: price.isActive,
            price: new Prisma.Decimal(price.price),
            description: price.description,
          },
        })
      );

      return await Promise.all(updatePromises);
    } catch (error) {
      console.error("Error updating device prices:", error);
      throw error;
    }
  }
}
