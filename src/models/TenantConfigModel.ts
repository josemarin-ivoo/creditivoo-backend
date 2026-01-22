import { PrismaClient, TenantConfig } from "@prisma/client";

const prisma = new PrismaClient();

export class TenantConfigModel {
  async findByTenantId(tenantId: number): Promise<TenantConfig | null> {
    return prisma.tenantConfig.findUnique({
      where: { tenantId },
    });
  }

  async create(data: any): Promise<TenantConfig> {
    return prisma.tenantConfig.create({
      data,
    });
  }

  async update(tenantId: number, data: any): Promise<TenantConfig | null> {
    return prisma.tenantConfig.update({
      where: { tenantId },
      data,
    });
  }

  async delete(tenantId: number): Promise<void> {
    await prisma.tenantConfig.delete({
      where: { tenantId },
    });
  }
}

