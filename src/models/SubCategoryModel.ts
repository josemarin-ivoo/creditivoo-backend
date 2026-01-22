import { Prisma } from "@prisma/client";
import prisma from "../prisma/client";

export class SubCategoryModel {
  async create(data: {
    name: string;
    description?: string;
    categoryId?: number;
  }) {

    const { name, description, categoryId} = data;
    
    return await prisma.subCategory.create({
      data: {
        name,
        description,
        categoryId,
      },
    });
  }

  async findAll(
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

  async countSubCategories(filters?: any, tenantId?: number | null) {
    return await prisma.subCategory.count({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        isDeleted: false,
      },
    });
  }

  async findById(id: number) {
    return await prisma.subCategory.findUnique({
      where: { id, isDeleted: false },
      include: {
        category: true,
        brands: true,
      },
    });
  }

  async update(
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

  async delete(id: number) {
    return await prisma.subCategory.delete({
      where: { id },
    });
  }

  async softDeleteSubCategory(id: number) {
    return await prisma.subCategory.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  async updateSubCategory(id: number, data: Prisma.SubCategoryUpdateInput) {
    return await prisma.subCategory.update({
      where: { id },
      data,
    });
  }
}
