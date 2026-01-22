import { Tenant } from "@prisma/client";
import prisma from "../../prisma/client";

export class TenantRepository {
  static async getAllTenants(
    skip: number,
    take: number,
    tenantId: number
  ): Promise<any[]> {
    const tenants = await prisma.tenant.findMany({
      skip,
      take,
      where: {
        isDeleted: false,
        id: {
          equals: tenantId,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return tenants;
  }

  static async createTenant(data: any): Promise<Tenant> {
    const { activeLicenses, consumedLicenses, ...tenantData } = data;

    // El slug debe venir del cliente y es requerido
    if (!tenantData.slug) {
      throw new Error("Slug is required");
    }

    // Validar que el slug no esté en uso
    const isAvailable = await this.isSlugAvailable(tenantData.slug);
    if (!isAvailable) {
      throw new Error(`Slug "${tenantData.slug}" is already in use`);
    }

    return prisma.tenant.create({
      data: tenantData,
    });
  }

  static async updateTenant(id: number, data: any): Promise<Tenant> {
    const { activeLicenses, consumedLicenses, ...tenantData } = data;

    // remove id from tenantData
    delete tenantData.id;

    // Si se proporciona un slug, validar que no esté en uso por otro tenant
    if (tenantData.slug) {
      const isAvailable = await this.isSlugAvailable(tenantData.slug, id);
      if (!isAvailable) {
        throw new Error(`Slug "${tenantData.slug}" is already in use`);
      }
    }

    return prisma.tenant.update({
      where: { id },
      data: tenantData,
    });
  }

  static async countTenants(tenantId: number): Promise<number> {
    return prisma.tenant.count({
      where: {
        isDeleted: false,
        id: {
          equals: tenantId,
        },
      },
    });
  }

  static async getTenantById(id: number): Promise<any> {
    const tenant = await prisma.tenant.findFirst({
      where: {
        id,
        isDeleted: false,
      },
    });

    if (!tenant) {
      return null;
    }

    return tenant;
  }

  static async getTenantByUserId(userId: number): Promise<Tenant | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { tenantId: true },
    });

    if (!user || !user.tenantId) {
      return null;
    }

    return this.getTenantById(user.tenantId);
  }

  static async deleteTenant(id: number): Promise<Tenant> {
    return prisma.tenant.delete({
      where: { id },
    });
  }

  static async softDeleteTenant(id: number): Promise<Tenant | null> {
    return prisma.tenant.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async isSlugAvailable(
    slug: string,
    excludeId?: number
  ): Promise<boolean> {
    const where: any = {
      slug,
      isDeleted: false,
    };

    if (excludeId) {
      where.NOT = { id: excludeId };
    }

    const existing = await prisma.tenant.findFirst({
      where,
    });

    return !existing;
  }

  static async getTenantBySlug(slug: string): Promise<any | null> {
    return prisma.tenant.findFirst({
      where: {
        slug,
        isDeleted: false,
      },
    });
  }
}
