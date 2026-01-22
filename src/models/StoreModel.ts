import { Store } from "@prisma/client";
import prisma from "../prisma/client";

class StoreModel {
  async getAllStores(
    skip: number,
    take: number,
    tenantId: any
  ): Promise<Store[]> {
    const whereClause: Record<string, any> = { isDeleted: false };

    // Agregar tenantId si fue proporcionado
    if (tenantId !== undefined && tenantId !== null) {
      // Parsear solo si llega como string
      whereClause.tenantId =
        typeof tenantId === "string" ? parseInt(tenantId, 10) : tenantId;
    }

    return prisma.store.findMany({
      skip,
      take,
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: { tenant: true },
    });
  }

  async countStores(tenantId: any): Promise<number> {
    const whereClause: Record<string, any> = { isDeleted: false };

    if (tenantId !== undefined && tenantId !== null) {
      whereClause.tenantId =
        typeof tenantId === "string" ? parseInt(tenantId, 10) : tenantId;
    }

    return prisma.store.count({ where: whereClause });
  }

  async getStoreById(id: number): Promise<Store | null> {
    return prisma.store.findUnique({
      where: { id, isDeleted: false },
      include: { tenant: true },
    });
  }

  async createStore(
    data: Omit<Store, "id" | "createdAt" | "updatedAt">
  ): Promise<Store> {
    return prisma.store.create({ data });
  }

  async updateStore(id: number, data: Partial<Store>): Promise<Store> {
    return prisma.store.update({ where: { id }, data });
  }

  async deleteStore(id: number): Promise<Store> {
    return prisma.store.delete({ where: { id } });
  }

  async softDeleteStore(id: number): Promise<Store> {
    return prisma.store.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}

export const storeModel = new StoreModel();
