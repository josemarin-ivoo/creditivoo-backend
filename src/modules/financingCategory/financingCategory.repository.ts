import { FinancingCategory } from "@prisma/client";
import prisma from "../../prisma/client";

export class FinancingCategoryRepository {
  static async getAll(
    skip: number,
    take: number,
    tenantId: number,
    branchId?: number
  ): Promise<FinancingCategory[]> {
    const where: any = {
      tenantId,
      isDeleted: false,
    };

    if (branchId) {
      where.branchId = branchId;
    }

    return prisma.financingCategory.findMany({
      skip,
      take,
      where,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        financingTypes: {
          where: {
            isDeleted: false,
          },
        },
      },
    });
  }

  static async getById(id: number): Promise<FinancingCategory | null> {
    return prisma.financingCategory.findUnique({
      where: { id, isDeleted: false },
      include: {
        financingTypes: {
          where: {
            isDeleted: false,
          },
        },
      },
    });
  }

  static async create(data: any): Promise<FinancingCategory> {
    return prisma.financingCategory.create({
      data,
    });
  }

  static async update(
    id: number,
    data: Partial<FinancingCategory>
  ): Promise<FinancingCategory> {
    return prisma.financingCategory.update({
      where: { id },
      data,
    });
  }

  static async delete(id: number): Promise<FinancingCategory> {
    return prisma.financingCategory.delete({
      where: { id },
    });
  }

  static async softDelete(id: number): Promise<FinancingCategory> {
    return prisma.financingCategory.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async count(tenantId: number, branchId?: number): Promise<number> {
    const where: any = {
      tenantId,
      isDeleted: false,
    };

    if (branchId) {
      where.branchId = branchId;
    }

    return prisma.financingCategory.count({
      where,
    });
  }
}

