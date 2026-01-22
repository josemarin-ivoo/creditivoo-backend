import { Product, Prisma, InventoryStatus } from "@prisma/client";
import prisma from "../prisma/client";

export class ProductUnitModel {
  async createProductUnit(data: any): Promise<any> {
    return prisma.productUnits.create({ data });
  }

  async getActiveUnitsByProductId(productId: number) {
    return prisma.productUnits.findMany({
      where: { productId, status: "IN_STOCK" },
      orderBy: { id: "asc" },
    });
  }

  async softDeleteUnitsByIds(ids: number[]) {
    return prisma.productUnits.updateMany({
      where: { id: { in: ids } },
      data: { status: "SOLD" },
    });
  }

  async countSoldUnitsByTenant(tenantId: number): Promise<number> {
    return prisma.productUnits.count({
      where: {
        tenantId,
        status: "SOLD",
        isDeleted: false,
      },
    });
  }

  async countActiveUnitsByTenant(tenantId: number): Promise<number> {
    return prisma.productUnits.count({
      where: {
        tenantId,
        status: "IN_STOCK",
        isDeleted: false,
      },
    });
  }
}
