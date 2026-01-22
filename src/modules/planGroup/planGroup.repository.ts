import { PlanGroup } from "@prisma/client";
import prisma from "../../prisma/client";

export class PlanGroupRepository {
  static async getAll(skip: number, take: number): Promise<PlanGroup[]> {
    return prisma.planGroup.findMany({
      skip,
      take,
      where: {
        isDeleted: false,
      },
      orderBy: [
        {
          isPlusPlan: "asc", // false/null first, true last
        },
        {
          createdAt: "desc", // Then by creation date (newest first)
        },
      ],
      include: {
        financingTypes: true,
      },
    });
  }

  static async getById(id: number): Promise<PlanGroup | null> {
    return prisma.planGroup.findFirst({
      where: { id, isDeleted: false },
      include: {
        financingTypes: true,
      },
    });
  }

  static async create(data: any): Promise<PlanGroup> {
    const { financingTypeIds, ...rest } = data;
    return prisma.planGroup.create({
      data: {
        ...rest,
        financingTypes: financingTypeIds
          ? {
              connect: financingTypeIds.map((id: number) => ({ id })),
            }
          : undefined,
      },
      include: {
        financingTypes: true,
      },
    });
  }

  static async update(id: number, data: any): Promise<PlanGroup | null> {
    const { financingTypeIds, ...rest } = data;
    const updateData: any = { ...rest };

    if (financingTypeIds) {
      updateData.financingTypes = {
        set: financingTypeIds.map((id: number) => ({ id })),
      };
    }

    const exists = await prisma.planGroup.findFirst({
      where: { id, isDeleted: false },
    });

    if (!exists) {
      return null;
    }

    return prisma.planGroup.update({
      where: { id },
      data: updateData,
      include: {
        financingTypes: true,
      },
    });
  }

  static async delete(id: number): Promise<PlanGroup> {
    return prisma.planGroup.delete({
      where: { id },
    });
  }

  static async softDelete(id: number): Promise<PlanGroup | null> {
    const exists = await prisma.planGroup.findFirst({
      where: { id, isDeleted: false },
    });

    if (!exists) {
      return null;
    }

    return prisma.planGroup.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async count(): Promise<number> {
    return prisma.planGroup.count({
      where: {
        isDeleted: false,
      },
    });
  }

  static async getFinancingTypesByGroupId(id: number): Promise<any[]> {
    const planGroup = await prisma.planGroup.findFirst({
      where: { id, isDeleted: false },
      select: {
        financingTypes: true,
      },
    });

    return planGroup?.financingTypes || [];
  }
}
