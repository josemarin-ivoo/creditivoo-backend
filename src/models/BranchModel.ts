import { Branch } from "@prisma/client";
import prisma from "../prisma/client";

export class BranchModel {
  async getAllBranches(skip: number, take: number, tenantId?: number): Promise<Branch[]> {
    return prisma.branch.findMany({
      skip,
      take,
      where: tenantId ? { tenantId, isDeleted: false } : { isDeleted: false },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async getBranchesByUser(tenantId: number, branchIds: number[]): Promise<Branch[]> {
    return prisma.branch.findMany({
      where: { id: { in: branchIds }, tenantId },
    });
  }

  async createBranch(data: { name: string; description?: string; tenantId: number }): Promise<Branch> {
    return prisma.branch.create({
      data,
    });
  }

  async updateBranch(id: number, data: { name?: string; description?: string }): Promise<Branch> {
    return prisma.branch.update({
      where: { id },
      data,
    });
  }

  async deleteBranch(id: number): Promise<Branch> {
    return prisma.branch.delete({
      where: { id },
    });
  }

  async softDeleteBranch(id: number): Promise<Branch> {
    return prisma.branch.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  async countBranches(tenantId?: number): Promise<number> {
    return prisma.branch.count({
      where: tenantId ? { tenantId, isDeleted: false } : { isDeleted: false },

    });
  }

  async getBranchById(id: number): Promise<Branch | null> {
    return prisma.branch.findUnique({
      where: { id, isDeleted: false },
    });
  }

  async getBranchesByTenantId(tenantId: number): Promise<Branch[]> {
    return prisma.branch.findMany({
      where: { tenantId },
      orderBy: {
        createdAt: "desc",
      },
    });
  }
} 