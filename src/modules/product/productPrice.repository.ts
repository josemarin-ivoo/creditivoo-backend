import { Prisma, PrismaClient, ProductPrice } from "@prisma/client";

import prisma from "../../prisma/client";

export class ProductPriceRepository {
  static async createProductPrice(data: any): Promise<any> {
    try {
      return prisma.productPrice.create({ data });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async createProductPriceIfNotExists(data: any): Promise<any> {
    try {
      const productPrice = await prisma.productPrice.findFirst({
        where: {
          productId: data.productId,
          price: new Prisma.Decimal(data.price),
        },
      });
      if (productPrice) {
        return productPrice;
      }
      return prisma.productPrice.create({ data });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async createBulkProductPrice(data: any): Promise<any> {
    try {
      return prisma.productPrice.createMany({ data });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async getProductPriceById(id: number): Promise<ProductPrice | null> {
    try {
      return prisma.productPrice.findUnique({ where: { id } });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async getProductPricesByProductId(
    productId: number
  ): Promise<ProductPrice[]> {
    try {
      return prisma.productPrice.findMany({
        where: { productId },
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async deleteProductPricesByProductId(productId: number): Promise<void> {
    try {
      await prisma.productPrice.deleteMany({
        where: { productId },
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async softDeleteDevicePricesByProductId(productId: number): Promise<void> {
    try {
      await prisma.productPrice.updateMany({
        where: { productId },
        data: { isDeleted: true },
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async updateProductPrice(id: number, data: any): Promise<ProductPrice> {
    try {
      return prisma.productPrice.update({
        where: { id },
        data,
      });
    } catch (error: any) {
      throw new Error(error);
    }
  }

  static async bulkUpdateProductPrice(prices: any[]): Promise<any> {
    try {
      const updatePromises = prices.map((price) =>
        prisma.productPrice.update({
          where: { id: price.id },
          data: {
            isActive: price.isActive,
            price: new Prisma.Decimal(price.price),
          },
        })
      );

      return await Promise.all(updatePromises);
    } catch (error) {
      console.error("Error updating product prices:", error);
      throw error;
    }
  }
}
