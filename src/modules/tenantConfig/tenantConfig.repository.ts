import { PrismaClient, TenantConfig } from "@prisma/client";

const prisma = new PrismaClient();

export class TenantConfigRepository {
  static async findByTenantId(tenantId: number): Promise<TenantConfig | null> {
    return prisma.tenantConfig.findUnique({
      where: { tenantId },
    });
  }

  static async create(data: any): Promise<TenantConfig> {
    return prisma.tenantConfig.create({
      data,
    });
  }

  static async update(tenantId: number, data: any): Promise<TenantConfig | null> {
    return prisma.tenantConfig.update({
      where: { tenantId },
      data,
    });
  }

  static async delete(tenantId: number): Promise<void> {
    await prisma.tenantConfig.delete({
      where: { tenantId },
    });
  }
}

