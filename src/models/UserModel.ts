import { User } from "@prisma/client";
import prisma from "../prisma/client";
import moment from "moment";

export class UserModel {
  public async getAllUsers(): Promise<User[]> {
    return prisma.user.findMany({
      include: { role: true },
      orderBy: {
        role: {
          name: "asc",
        },
      },
    }); 
  }

  public async getAdminUsers(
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

  public async countAdminUsers(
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

  public async getCustomerUsers(
    offset: number,
    limit: number,
    filters: any,
    userName?: string,
    tenantId?: number | null,
    branchId?: number
  ): Promise<User[]> {
    return prisma.user.findMany({
      skip: offset,
      take: limit,
      orderBy: {
        createdAt: "asc",
      },
      where: {
        isDeleted: false,
        AND: [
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
          userName
            ? {
                OR: [
                  { name: { contains: userName, mode: "insensitive" } },
                  { lastname: { contains: userName, mode: "insensitive" } },
                ],
              }
            : {},
        ],
      },
      include: {
        tenant: true,
        branchs: { select: { id: true, name: true } },
        purchases: {
          include: {
            device: true,
            product: true,
          },
        },
      },
    });
  }

  async countUsers(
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

  async countCustomerUsers(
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

  public async createUser(data: Omit<User, "id">): Promise<User> {
    return prisma.user.create({
      data: {
        ...data,
        dob: new Date(),
      },
      include: { role: true },
    });
  }

  public async getUserById(id: number): Promise<User | null> {
    return prisma.user.findUnique({ where: { id }, include: { role: true } });
  }

  public async getUserByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });
  }

  public async updateUser(
    id: number,
    user: Partial<User>
  ): Promise<User | null> {
    return prisma.user.update({
      where: { id },
      data: user,
    });
  }

  public async updateAdminUser(id: number, data: Partial<User>): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        ...data,
      },
      include: { role: true }, // Incluye el rol en la respuesta si es necesario
    });
  }

  public async deleteUser(id: number): Promise<User | null> {
    return await prisma.user.delete({ where: { id } });
  }

  async findUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

 

  public async softDeleteUser(userId: number): Promise<User | null> {
    return await prisma.user.update({
      where: { id: userId },
      data: { isDeleted: true },
    });
  }
}
