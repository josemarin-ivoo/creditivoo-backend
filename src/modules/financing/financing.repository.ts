import { FinancingType, PrismaClient } from "@prisma/client";

import prisma from "../../prisma/client";

export class FinancingRepository {
  static async getAllFinancing(
    skip: number,
    take: number
  ): Promise<FinancingType[]> {
    const whereClause: any = { isDeleted: false, isCustom: false };

    return prisma.financingType.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
          },
        },
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  static async getFinancingById(id: number): Promise<FinancingType | null> {
    return prisma.financingType.findUnique({
      where: { id },
    });
  }

  static async getFinancingNotPaginated(): Promise<FinancingType[]> {
    return prisma.financingType.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  static async countFinancing(): Promise<number> {
    return prisma.financingType.count({ where: { isDeleted: false } });
  }

  static async getFinancing(id: number): Promise<FinancingType | null> {
    return prisma.financingType.findUnique({
      where: { id, isDeleted: false },
    });
  }

  static async createFinancing(
    financing: FinancingType
  ): Promise<FinancingType> {
    return prisma.financingType.create({
      data: financing,
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
          },
        },
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  static async updateFinancing(
    id: number,
    financing: FinancingType
  ): Promise<FinancingType | null> {
    return prisma.financingType.update({
      where: { id },
      data: financing,
    });
  }

  static async getFinancingByPurchaseId(
    purchaseId: number
  ): Promise<FinancingType | null> {
    const purchase = await prisma.purchase.findUnique({
      where: { id: purchaseId },
      include: {
        financingType: true,
      },
    });
    if (!purchase) {
      return null;
    }
    return purchase.financingType;
  }

  static async deleteFinancing(id: number): Promise<FinancingType | null> {
    return prisma.financingType.delete({
      where: { id },
    });
  }

  static async softDeleteFinancing(id: number): Promise<FinancingType | null> {
    return prisma.financingType.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}
