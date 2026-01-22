import {
  DeviceRegisteredStatus,
} from "@prisma/client";
import { RegisteredDeviceModel } from "./RegisteredDeviceModel";
import prisma from "../prisma/client";
const registeredDeviceModel = new RegisteredDeviceModel();
export class LicenseModel {
  async createLicense(data: any): Promise<any> {
    return await (prisma as any).licensePool.create({
      data: {
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
  }

  async getAllLicenses(
    skip: number,
    take: number,
    tenantId: number
  ): Promise<any[]> {
    return await (prisma as any).licensePool.findMany({
      where: {
        tenantId: tenantId || undefined,
      },
      skip,
      take,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            licenseAssignments: true,
          },
        },
        licenseAssignments: {
          select: {
            id: true,
            status: true,
            tenantId: true,
            assignedAt: true,
            expiresAt: true,
            renewedUntil: true,
          },
        },
      },
    });
  }

  async countLicenses(tenantId: number): Promise<number> {
    return await (prisma as any).licensePool.count({
      where: {
        tenantId: tenantId || undefined,
      },
    });
  }
  async getLicenseById(licenseId: number): Promise<any> {
    return await (prisma as any).licensePool.findUnique({
      where: { id: licenseId },
    });
  }

  async findNextAvailableLicensePool(): Promise<any | null> {
    const pools = await (prisma as any).licensePool.findMany({
      where: {
        OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
      },
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: {
            licenseAssignments: true,
          },
        },
      },
    });

    return (
      pools.find((pool: any) => pool.quantity > pool._count.licenseAssignments) ||
      null
    );
  }

  public async getLicenseStats(tenantId: number): Promise<{
    totalLicenses: number;
    assignedLicenses: number;
    availableLicenses: number;
    totalValue: number;
    lockedDevices: number;
    completedDevices: number;
  }> {
    const totalLicenses =
      await this.countLicensePoolQuantityByTenantId(tenantId);
    const assignedLicenses = await this.countAssignedLicenses(tenantId);
    const availableLicenses = totalLicenses - assignedLicenses;
    const totalValue = await this.getTotalValueByTenantId(tenantId);
    const totalLockedLicenses = await this.countLockedLicenses(tenantId);
    const totalCompletedLicenses = await this.countCompletedLicenses(tenantId);

    return {
      totalLicenses,
      assignedLicenses,
      availableLicenses,
      totalValue,
      lockedDevices: totalLockedLicenses,
      completedDevices: totalCompletedLicenses,
    };
  }

  public async getTotalValueByTenantId(tenantId: number): Promise<number> {
    const tenantPools = await (prisma as any).licensePool.findMany({
      where: {
        tenantId: tenantId || undefined,
      },
    });

    return tenantPools.reduce(
      (acc: any, pool: any) => acc + Number(pool.unitPrice) * pool.quantity,
      0
    );
  }

  public async countLicensePoolQuantityByTenantId(
    tenantId: number
  ): Promise<number> {
    const tenantPools = await (prisma as any).licensePool.findMany({
      where: {
        tenantId: tenantId || undefined,
      },
    });
    return tenantPools.reduce((acc: any, pool: any) => acc + pool.quantity, 0);
  }

  public async countLicensePoolValueByTenantId(
    tenantId: number
  ): Promise<number> {
    const tenantPools = await (prisma as any).licensePool.findMany({
      where: {
        tenantId: tenantId || undefined,
      },
    });
    return tenantPools.reduce(
      (acc: any, pool: any) => acc + Number(pool.unitPrice) * pool.quantity,
      0
    );
  }

  public async countAssignedLicenses(tenantId: number): Promise<number> {
    const registeredDevices =
      await registeredDeviceModel.getRegisteredDevicesCountByTenantId(tenantId);
    return registeredDevices;
  }

  public async assignLicensesToTenant(
    tenantId: number,
    count: number
  ): Promise<number> {
    let remaining = count;
    let assigned = 0;

    const pools = await (prisma as any).licensePool.findMany({
      where: {
        OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
      },
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: { licenseAssignments: true },
        },
      },
    });

    for (const pool of pools) {
      const used = pool._count.licenseAssignments;
      const available = pool.quantity - used;

      if (available <= 0) continue;

      const toAssign = Math.min(remaining, available);

      const data = Array.from({ length: toAssign }).map(() => ({
        tenantId,
        licensePoolId: pool.id,
        type: pool.type,
        status: "ACTIVE" as any,
      }));

      await (prisma as any).licenseAssignment.createMany({ data });

      assigned += toAssign;
      remaining -= toAssign;

      if (remaining === 0) break;
    }

    return assigned;
  }

  public async countLockedLicenses(tenantId: number): Promise<number> {
    const lockedLicenses = await prisma.registeredDevice.count({
      where: {
        tenantId: tenantId || undefined,
        status: DeviceRegisteredStatus.LOCKED,
        isDeleted: false,
      },
    });
    return lockedLicenses;
  }

  public async countCompletedLicenses(tenantId: number): Promise<number> {
    const completedLicenses = await prisma.registeredDevice.count({
      where: {
        tenantId: tenantId || undefined,
        status: {
          in: [
            DeviceRegisteredStatus.COMPLETED,
            DeviceRegisteredStatus.DEPROVISIONED_BY_ADMIN,
          ],
        },
        isDeleted: false,
      },
    });
    return completedLicenses;
  }
}
