import { Brand } from "@prisma/client";
import prisma from "../prisma/client";

export class BrandModel {
  async getAllBrands(
    skip?: number,
    take?: number,
    tenantId: any = null,
    branchId?: number
  ): Promise<Brand[]> {
    const whereClause: any = { isDeleted: false };

    if (tenantId) {
      whereClause.tenantId = parseInt(tenantId, 10);
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    return prisma.brand.findMany({
      skip,
      take,
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: { tenant: true, category: true },
    });
  }

  async countBrands(tenantId: any, branchId?: number): Promise<number> {
    const whereClause: any = { isDeleted: false };

    if (tenantId) {
      whereClause.tenantId = parseInt(tenantId, 10);
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    return prisma.brand.count({ where: whereClause });
  }

  async getBrandById(id: number): Promise<Brand | null> {
    return prisma.brand.findUnique({
      where: { id, isDeleted: false },
      include: { tenant: true, category: true },
    });
  }

  async getBranByProductAndCategory(
    productId: number,
    categoryId: number
  ): Promise<Brand | null> {
    return prisma.brand.findFirst({
      where: {
        products: { some: { id: productId } },
        category: { some: { id: categoryId } },
      },
    });
  }

  async createBrand(data: any): Promise<Brand> {
    const { categoryIds, ...brandData } = data;

    return prisma.brand.create({
      data: {
        ...brandData,
        category: {
          connect: categoryIds.map((id: number) => ({ id })),
        },
      },
    });
  }

  async updateBrand(id: number, data: any): Promise<Brand | null> {
    const { categoryIds, ...brandData } = data;

    return prisma.brand.update({
      where: { id },
      data: {
        ...brandData,
        category: {
          set: categoryIds ? categoryIds.map((id: number) => ({ id })) : [],
        },
      },
    });
  }

  async deleteBrand(id: number): Promise<Brand | null> {
    return prisma.brand.delete({ where: { id } });
  }

  async softDeleteBrand(id: number): Promise<Brand | null> {
    return prisma.brand.update({ where: { id }, data: { isDeleted: true } });
  }
}
