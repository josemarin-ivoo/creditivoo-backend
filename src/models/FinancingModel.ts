import { FinancingType, PrismaClient } from "@prisma/client";

import prisma from "../prisma/client";

export class FinancingModel {
  async getAllFinancing(
    tenantId: number | null,
    skip: number,
    take: number,
    branchId?: number,
    withoutCustom?: boolean
  ): Promise<FinancingType[]> {
    const whereClause: any = { isDeleted: false };

    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    if (withoutCustom) {
      whereClause.isCustom = false;
    }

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

  async getFinancingById(id: number): Promise<FinancingType | null> {
    return prisma.financingType.findUnique({
      where: { id },
    });
  }

  async getFinancingNotPaginated(): Promise<FinancingType[]> {
    return prisma.financingType.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async countFinancing(
    tenantId: number | null,
    branchId?: number,
    withoutCustom?: boolean
  ): Promise<number> {
    const whereClause: any = { isDeleted: false };

    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    if (withoutCustom) {
      whereClause.isCustom = false;
    }

    return prisma.financingType.count({ where: whereClause });
  }

  async getFinancing(id: number): Promise<FinancingType | null> {
    return prisma.financingType.findUnique({
      where: { id, isDeleted: false },
    });
  }

  async createFinancing(financing: FinancingType): Promise<FinancingType> {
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

  async updateFinancing(
    id: number,
    financing: FinancingType
  ): Promise<FinancingType | null> {
    return prisma.financingType.update({
      where: { id },
      data: financing,
    });
  }

  async deleteFinancing(id: number): Promise<FinancingType | null> {
    return prisma.financingType.delete({
      where: { id },
    });
  }

  async softDeleteFinancing(id: number): Promise<FinancingType | null> {
    return prisma.financingType.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}
