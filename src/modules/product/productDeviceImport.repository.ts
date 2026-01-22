import { DevicePrice, Prisma, PrismaClient } from "@prisma/client";

import prisma from "../../prisma/client";

export class ProductDeviceImportRepository {
  static async createProductDeviceImport(data: any): Promise<any> {
    return prisma.productDeviceImport.create({ data });
  }
}
