import { Inventory } from "@prisma/client";
import prisma from "../../prisma/client";

export class InventoryRepository {
  static async getAllInventory(
    tenantId: number | null,
    skip: number,
    take: number,
    branchId?: number | null
  ): Promise<Inventory[]> {
    return prisma.inventory
      .findMany({
        where: {
          isDeleted: false,
          ...(tenantId ? { tenantId } : {}),
          ...(branchId !== undefined && branchId !== null
            ? { branchId }
            : {}),
        },
        skip,
        take,
        include: {
          device: true,
          tenant: true,
          product: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      })
      .then((inventories) =>
        inventories.map((inv) => ({
          ...inv,
          sold: 0,
        }))
      );
  }

  static async getInventoryById(id: string): Promise<Inventory | null> {
    return prisma.inventory.findUnique({
      where: { id: parseInt(id), isDeleted: false },
    });
  }

  static async updateInventory(
    id: string,
    quantity: number,
    unitCost: number
  ): Promise<Inventory> {
    return prisma.inventory.update({
      where: { id: parseInt(id) },
      data: { quantity, unitCost },
    });
  }

  static async countInventory(tenantId: number | null, branchId?: number | null): Promise<number> {
    return prisma.inventory.count({
      where: {
        isDeleted: false,
        ...(tenantId ? { tenantId } : {}),
        ...(branchId !== undefined && branchId !== null ? { branchId } : {}),
      },
    });
  }

  static async createInventory(data: any): Promise<Inventory> {
    return prisma.$transaction(async (tx) => {
      const inventory = await tx.inventory.create({
        data,
      });

      if (!data.quantity || data.quantity <= 0) {
        throw new Error("Quantity must be greater than zero");
      }

      return inventory;
    });
  }
  static async createInventoryProduct(data: any): Promise<Inventory> {
    return prisma.$transaction(async (tx) => {
      const inventory = await tx.inventory.create({
        data,
      });

      if (!data.quantity || data.quantity <= 0) {
        throw new Error("Quantity must be greater than zero");
      }

      await Promise.all(
        Array.from({ length: data.quantity }).map(() =>
          tx.productUnits.create({
            data: {
              productId: data.productId,
              inventoryId: inventory.id,
              tenantId: data.tenantId,
              status: "IN_STOCK",
              availability: "AVAILABLE",
            },
          })
        )
      );

      return inventory;
    });
  }

  static async calculateTotalInvestmentByTenant(tenantId: number): Promise<number> {
    const inventories = await prisma.inventory.findMany({
      where: {
        tenantId,
        isDeleted: false,
      },
      select: {
        quantity: true,
        unitCost: true,
      },
    });

    let totalInvestment = 0;
    for (const inv of inventories) {
      if (inv.unitCost) {
        totalInvestment += inv.quantity * inv.unitCost.toNumber();
      }
    }
    return totalInvestment;
  }

  static async softDeleteInventory(id: number): Promise<Inventory | null> {
    return prisma.inventory.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async findInventoryByProductId(productId: number): Promise<Inventory | null> {
    return prisma.inventory.findFirst({
      where: {
        productId,
        isDeleted: false,
      },
    });
  }

  static async updateInventoryByProductId(
    productId: number,
    data: any
  ): Promise<Inventory | null> {
    await prisma.inventory.updateMany({
      where: {
        productId,
        isDeleted: false,
      },
      data: data,
    });
    return this.findInventoryByProductId(productId);
  }

  static async findInventoryByDeviceId(deviceId: number): Promise<Inventory | null> {
    return prisma.inventory.findFirst({
      where: {
        deviceId,
        isDeleted: false,
      },
    });
  }

  static async updateInventoryByDeviceId(
    deviceId: number,
    data: any
  ): Promise<Inventory | null> {
    await prisma.inventory.updateMany({
      where: {
        deviceId,
        isDeleted: false,
      },
      data: data,
    });
    return this.findInventoryByDeviceId(deviceId);
  }
}
