import { Product, Prisma, InventoryStatus } from "@prisma/client";
import prisma from "../../prisma/client";

export class ProductRepository {
  static async getAllProducts(
    tenantId: number | null,
    skip: number,
    take: number,
    branchId?: number
  ): Promise<Product[]> {
    const whereClause: Prisma.ProductWhereInput = { isDeleted: false };

    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    const products = await prisma.product.findMany({
      skip,
      take,
      where: whereClause,
      include: {
        category: true,
        brand: { select: { id: true, name: true } },
        productPrices: {
          where: {
            isDeleted: false,
          },
        },
        inventory: {
          select: {
            id: true,
            productUnits: {
              where: {
                status: InventoryStatus.IN_STOCK,
              },
              select: {
                id: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    return products.map((product) => {
      if (product.haveUnits) {
        return {
          ...product,
          available: product.inventory.reduce(
            (acc: any, inv: any) => acc + inv.productUnits.length,
            0
          ),
        };
      }
      return {
        ...product,
        available: null,
      };
    });
  }

  static async countProducts(
    tenantId: number | null,
    branchId?: number
  ): Promise<number> {
    const whereClause: Prisma.ProductWhereInput = { isDeleted: false };

    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    return prisma.product.count({ where: whereClause });
  }

  static async getProductById(id: number): Promise<Product | null> {
    return prisma.product.findUnique({
      where: { id, isDeleted: false },
      include: {
        productPrices: {
          where: {
            isDeleted: false,
          },
        },
        category: true,
      },
    });
  }

  static async createProduct(data: Omit<Product, "id">): Promise<Product> {
    try {
      return prisma.product.create({ data });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async findProductByUniqueImportOrSecondaryImportId(
    uniqueImportId: string,
    secondaryImportId?: string,
    tenantId?: number
  ): Promise<Product | null> {
    if (secondaryImportId) {
      return prisma.product.findFirst({
        where: {
          OR: [{ uniqueImportId }, { secondaryImportId }],
          tenantId: tenantId || undefined,
        },
      });
    } else {
      return prisma.product.findFirst({
        where: { uniqueImportId },
      });
    }
  }

  static async updateProductPrice(data: any): Promise<any> {
    return prisma.productPrice.update({
      where: { id: data.id },
      data: { price: data.price },
    });
  }

  static async createImportedProductIfNotExistsByUniqueImportOrSecondaryImportId(
    uniqueImportId: string,
    productData: Omit<Product, "id">,
    secondaryImportId?: string,
    tenantId?: number
  ): Promise<Product | null> {
    const product = await this.findProductByUniqueImportOrSecondaryImportId(
      uniqueImportId,
      secondaryImportId,
      tenantId
    );
    if (product) {
      return product;
    }
    return this.createProduct(productData);
  }

  static async updateProduct(
    id: number,
    data: Partial<Product>
  ): Promise<Product | null> {
    try {
      const {
        id: _,
        createdAt,
        updatedAt,
        tenantId,
        categoryId,
        ...rest
      } = data;

      const updatePayload: Prisma.ProductUpdateInput = { ...rest };

      if (tenantId) {
        updatePayload.tenant = { connect: { id: tenantId } };
      }

      if (categoryId === null) {
        updatePayload.category = { disconnect: true };
      } else if (categoryId) {
        updatePayload.category = { connect: { id: categoryId } };
      }

      const updatedProduct = await prisma.product.update({
        where: { id },
        data: updatePayload,
      });

      return updatedProduct;
    } catch (error) {
      console.error("Error updating product:", error);
      throw error;
    }
  }

  static async deleteProduct(id: number): Promise<Product | null> {
    return prisma.product.delete({ where: { id } });
  }

  static async softDeleteProduct(id: number): Promise<Product | null> {
    return prisma.product.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}
