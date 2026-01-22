import { TermsAndConditions } from "@prisma/client";
import prisma from "../../prisma/client";

class TermsAndConditionsModel {
  static async getAllTermsAndConditions(
    skip: number,
    take: number,
    tenantId: any,
    branchId?: number
  ): Promise<TermsAndConditions[]> {
    const whereClause: Record<string, any> = { isDeleted: false };

    // Agregar tenantId si fue proporcionado
    if (tenantId !== undefined && tenantId !== null) {
      // Parsear solo si llega como string
      whereClause.tenantId =
        typeof tenantId === "string" ? parseInt(tenantId, 10) : tenantId;
    }

    // Agregar branchId si fue proporcionado (puede ser 0)
    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    return prisma.termsAndConditions.findMany({
      skip,
      take,
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: { tenant: true },
    });
  }

  static async countTermsAndConditions(
    tenantId: any,
    branchId?: number
  ): Promise<number> {
    const whereClause: Record<string, any> = { isDeleted: false };

    if (tenantId !== undefined && tenantId !== null) {
      whereClause.tenantId =
        typeof tenantId === "string" ? parseInt(tenantId, 10) : tenantId;
    }

    if (branchId !== undefined && branchId !== null) {
      whereClause.branchId = branchId;
    }

    return prisma.termsAndConditions.count({ where: whereClause });
  }

  static async getTermsAndConditionsById(
    id: number
  ): Promise<TermsAndConditions | null> {
    return prisma.termsAndConditions.findUnique({
      where: { id, isDeleted: false },
      include: { tenant: true },
    });
  }

  static async createTermsAndConditions(
    data: Omit<TermsAndConditions, "id">
  ): Promise<TermsAndConditions> {
    return prisma.termsAndConditions.create({ data });
  }

  static async updateTermsAndConditions(
    id: number,
    data: Partial<TermsAndConditions>
  ): Promise<TermsAndConditions> {
    return prisma.termsAndConditions.update({ where: { id }, data });
  }

  static async deleteTermsAndConditions(id: number): Promise<TermsAndConditions> {
    return prisma.termsAndConditions.delete({ where: { id } });
  }

  static async softDeleteTermsAndConditions(id: number): Promise<TermsAndConditions> {
    return prisma.termsAndConditions.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}

export const termsAndConditionsModel = new TermsAndConditionsModel();
