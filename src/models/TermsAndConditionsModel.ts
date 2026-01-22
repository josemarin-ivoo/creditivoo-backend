import { TermsAndConditions } from "@prisma/client";
import prisma from "../prisma/client";

class TermsAndConditionsModel {
  async getAllTermsAndConditions(
    skip: number,
    take: number
  ): Promise<TermsAndConditions[]> {
    const whereClause: Record<string, any> = { isDeleted: false };

    return prisma.termsAndConditions.findMany({
      skip,
      take,
      where: whereClause,
      orderBy: { createdAt: "desc" },
    });
  }

  async countTermsAndConditions(): Promise<number> {
    const whereClause: Record<string, any> = { isDeleted: false };

    return prisma.termsAndConditions.count({ where: whereClause });
  }

  async getTermsAndConditionsById(
    id: number
  ): Promise<TermsAndConditions | null> {
    return prisma.termsAndConditions.findUnique({
      where: { id, isDeleted: false },
      include: { tenant: true },
    });
  }

  async getActiveTermsAndConditions(): Promise<TermsAndConditions | null> {
    return prisma.termsAndConditions.findFirst({
      where: { isActive: true, isDeleted: false },
    });
  }

  async createTermsAndConditions(
    data: Omit<TermsAndConditions, "id">
  ): Promise<TermsAndConditions> {
    if (data.isActive) {
      return prisma.$transaction(async (tx) => {
        await tx.termsAndConditions.updateMany({
          where: {
            isActive: true,
            isDeleted: false,
          },
          data: { isActive: false },
        });
        return tx.termsAndConditions.create({ data });
      });
    }
    return prisma.termsAndConditions.create({ data });
  }

  async updateTermsAndConditions(
    id: number,
    data: Partial<TermsAndConditions>
  ): Promise<TermsAndConditions> {
    if (data.isActive) {
      return prisma.$transaction(async (tx) => {
        await tx.termsAndConditions.updateMany({
          where: {
            isActive: true,
            id: { not: id },
            isDeleted: false,
          },
          data: { isActive: false },
        });
        return tx.termsAndConditions.update({ where: { id }, data });
      });
    }
    return prisma.termsAndConditions.update({ where: { id }, data });
  }

  async deleteTermsAndConditions(id: number): Promise<TermsAndConditions> {
    return prisma.termsAndConditions.delete({ where: { id } });
  }

  async softDeleteTermsAndConditions(id: number): Promise<TermsAndConditions> {
    return prisma.termsAndConditions.update({
      where: { id },
      data: { isDeleted: true },
    });
  }
}

export const termsAndConditionsModel = new TermsAndConditionsModel();
