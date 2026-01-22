import { Prisma } from "@prisma/client";
import prisma from "../../prisma/client";

export class SubCategoryRepository {
  static async create(data: {
    name: string;
    description?: string;
    htmlText?: string;
    tenantId?: number;
    categoryId?: number;
    brandIds: number[];
    metadata?: any;
    branchId?: number | null;
  }) {

    const { name, description, htmlText, tenantId, categoryId, brandIds, metadata, branchId } = data;
    
    return await prisma.subCategory.create({
      data: {
        name,
        description,
        htmlText: htmlText,
        metadata,
        tenantId,
        categoryId,
        brands: {
          connect: brandIds.map((id) => ({ id })),
        },
        branchId,
      },
    });
  }

  static async findAll(
    skip?: number,
    take?: number,
    filters?: any,
    tenantId?: number | null
  ) {
    return await prisma.subCategory.findMany({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        isDeleted: false,
      },
      include: {
        category: true,
        brands: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take,
    });
  }

  static async countSubCategories(filters?: any, tenantId?: number | null) {
    return await prisma.subCategory.count({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        isDeleted: false,
      },
    });
  }

  static async findById(id: number) {
    return await prisma.subCategory.findUnique({
      where: { id, isDeleted: false },
      include: {
        category: true,
        brands: true,
      },
    });
  }

  static async update(
    id: number,
    data: {
      name?: string;
      description?: string;
      htmlText?: string;
      categoryId?: number;
      brandIds?: number[];
    }
  ) {
    const { name, description, htmlText, categoryId, brandIds } = data;
    return await prisma.subCategory.update({
      where: { id },
      data: {
        name,
        description,
        htmlText: htmlText,
        categoryId,
        brands: brandIds ? { set: brandIds.map((id) => ({ id })) } : undefined,
      },
    });
  }

  static async delete(id: number) {
    return await prisma.subCategory.delete({
      where: { id },
    });
  }

  static async softDeleteSubCategory(id: number) {
    return await prisma.subCategory.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async updateSubCategory(id: number, data: Prisma.SubCategoryUpdateInput) {
    return await prisma.subCategory.update({
      where: { id },
      data,
    });
  }
}
