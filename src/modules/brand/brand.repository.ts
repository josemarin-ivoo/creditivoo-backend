import { Brand } from "@prisma/client";
import prisma from "../../prisma/client";

export class BrandRepository {
  static async getAllBrands(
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

  static async countBrands(): Promise<number> {
    return prisma.brand.count({ where: { isDeleted: false } });
  }

  static async getBrandById(id: number): Promise<Brand | null> {
    return prisma.brand.findUnique({
      where: { id, isDeleted: false },
      include: { tenant: true, category: true },
    });
  }

  static async getBranByProductAndCategory(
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

  static async createBrand(data: any): Promise<Brand> {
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

  static async updateBrand(id: number, data: any): Promise<Brand | null> {
    // Extract categoryIds and filter out non-updatable fields
    const { 
      categoryIds, 
      id: _id, 
      createdAt, 
      updatedAt, 
      devices, 
      products, 
      tenant, 
      subCategories,
      is_active, // Handle snake_case from frontend
      ...brandData 
    } = data;

    const updateData: any = {
      ...brandData,
    };

    // Convert is_active (snake_case) to isActive (camelCase) if present
    if (is_active !== undefined) {
      updateData.isActive = is_active;
    }

    // Only update category relation if categoryIds is provided
    if (categoryIds !== undefined) {
      updateData.category = {
        set: categoryIds.map((catId: number) => ({ id: catId })),
      };
    }

    return prisma.brand.update({
      where: { id },
      data: updateData,
    });
  }

  static async deleteBrand(id: number): Promise<Brand | null> {
    return prisma.brand.delete({ where: { id } });
  }

  static async softDeleteBrand(id: number): Promise<Brand | null> {
    return prisma.brand.update({ where: { id }, data: { isDeleted: true } });
  }
}
