import { Prisma } from "@prisma/client";
import prisma from "../../prisma/client";

export class CategoryRepository {
  static async create(data: {
    name: string;
    description?: string;
    tenantId?: number;
    branchId?: number;
  }) {

    const { branchId, ...rest } = data;

    return await prisma.category.create({
      data: {
        ...rest,
        branchId: branchId || null,
      },
    });
  }

  static async findAll(
    tenantId?: number,
    skip?: number,
    take?: number,
    branchId?: number
  ) {
    return await prisma.category.findMany({
      where: {
        tenantId: tenantId || undefined,
        isDeleted: false,
        branchId: branchId !== undefined ? branchId : undefined,
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take,
    });
  }

  static async countCategories(tenantId?: number, branchId?: number) {
    return await prisma.category.count({
      where: {
        tenantId: tenantId || undefined,
        isDeleted: false,
        branchId: branchId !== undefined ? branchId : undefined,
      },
    });
  }

  static async findById(id: number) {
    return await prisma.category.findUnique({
      where: { id, isDeleted: false },
    });
  }

  static async update(id: number, data: { name?: string; description?: string }) {
    return await prisma.category.update({
      where: { id },
      data,
    });
  }

  static async delete(id: number) {
    return await prisma.category.delete({
      where: { id },
    });
  }

  static async softDeleteCategory(id: number) {
    return await prisma.category.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async updateCategory(id: number, data: Prisma.CategoryUpdateInput) {
    return await prisma.category.update({
      where: { id },
      data,
    });
  }
}
