import { User } from "@prisma/client";
import prisma from "../../prisma/client";
import moment from "moment";

export class UserRepository {
  static async getAllUsers(): Promise<User[]> {
    return prisma.user.findMany({
      include: { role: true },
      orderBy: {
        role: {
          name: "asc",
        },
      },
    });
  }

  static async getAdminUsers(
    skip: number,
    take: number,
    tenantId?: null | number,
    branchId?: number
  ): Promise<User[]> {
    return prisma.user.findMany({
      skip,
      take,
      orderBy: {
        createdAt: "desc",
      },
      where: {
        isDeleted: false,
        role: {
          OR: [{ name: "SUPER_ADMIN" }, { name: "SALES" }, { name: "ADMIN" }],
        },
        tenantId: tenantId || undefined,
        ...(branchId !== undefined && {
          branchs: {
            some: {
              id: branchId,
            },
          },
        }),
      },
      include: {
        role: true,
        tenant: true,
        branchs: { select: { id: true, name: true } },
      },
    });
  }

  static async countAdminUsers(
    tenantId?: number | null,
    branchId?: number
  ): Promise<number> {
    return prisma.user.count({
      where: {
        isDeleted: false,
        role: {
          OR: [{ name: "SUPER_ADMIN" }, { name: "SALES" }, { name: "ADMIN" }],
        },
        tenantId: tenantId || undefined,
        ...(branchId !== undefined && {
          branchs: {
            some: {
              id: branchId,
            },
          },
        }),
      },
    });
  }

  static async getCustomerUsers(
    offset: number,
    limit: number,
    filters: any,
    userName?: string
  ): Promise<User[]> {
    return prisma.user.findMany({
      skip: offset,
      take: limit,
      orderBy: {
        createdAt: "asc",
      },
      where: {
        isDeleted: false,
        role: {
          name: "CUSTOMER",
        },
        ...filters,
      },
      include: {
        purchases: true,
        kycVerification: {
          select: {
            id: true,
            isVerified: true,
            status: true,
            verifiedAt: true,
            uploadStatus: true,
            createdAt: true,
            updatedAt: true,
            // Don't include sensitive data like S3 keys or full verification results
            // Only include essential status information
          },
        },
        // Credit information is already in User model (denormalized fields)
        // so it will be included automatically: creditLimit, creditUsed, creditAvailable,
        // creditStatus, hasActiveCredit, lastCreditTransactionAt
      },
    });
  }

  static async countUsers(
    filters: any,
    role: string,
    tenantId?: number | null,
    branchId?: number
  ): Promise<number> {
    return prisma.user.count({
      where: {
        isDeleted: false,
        tenantId: tenantId || undefined,
        AND: [
          {
            role: {
              name: role,
            },
          },
          {
            ...filters,
          },
          ...(branchId !== undefined
            ? [
                {
                  branchs: {
                    some: {
                      id: branchId,
                    },
                  },
                },
              ]
            : []),
        ],
      },
    });
  }

  static async countCustomerUsers(
    filters: any,
    tenantId?: number | null,
    branchId?: number
  ): Promise<number> {
    return prisma.user.count({
      where: {
        isDeleted: false,
        AND: [
          {
            role: {
              name: "CUSTOMER",
            },
          },
          {
            purchases: {
              some: {
                ...(tenantId && { tenantId: tenantId }),
                ...(branchId && { branchId: branchId }),
              },
            },
          },
          {
            ...filters,
          },
          ...(branchId !== undefined
            ? [
                {
                  branchs: {
                    some: {
                      id: branchId,
                    },
                  },
                },
              ]
            : []),
        ],
      },
    });
  }

  static async createUser(data: Omit<User, "id">): Promise<User> {
    return prisma.user.create({
      data: {
        ...data,
        dob: new Date(),
      },
      include: { role: true },
    });
  }

  static async getUserById(id: number): Promise<User | null> {
    return prisma.user.findUnique({ where: { id }, include: { role: true } });
  }

  static async getUserByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
      include: {
        role: true,
        kycVerification: true,
        otpVerification: true,
        purchases: true,
        payments: true,
      },
    });
  }

  static async updateUser(id: number, user: any): Promise<User | null> {
    return prisma.user.update({
      where: { id },
      data: user,
    });
  }

  static async updateAdminUser(id: number, data: Partial<User>): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        ...data,
      },
      include: { role: true },
    });
  }

  static async deleteUser(id: number): Promise<User | null> {
    return await prisma.user.delete({ where: { id } });
  }

  static async findUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  static async findUserByDocument(document: string) {
    return prisma.user.findFirst({
      where: { document },
      include: {
        role: true,
        tenant: true,
        kycVerification: true,
        otpVerification: true,
      },
    });
  }

  static async softDeleteUser(userId: number): Promise<User | null> {
    return await prisma.user.update({
      where: { id: userId },
      data: { isDeleted: true },
    });
  }
}
