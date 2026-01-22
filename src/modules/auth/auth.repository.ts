import { RoleName } from "@prisma/client";
import prisma from "../../prisma/client";
export class AuthRepository {
  static async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: {
        role: true,
        tenant: { select: { id: true } },
      },
    });
  }

  static async findUserByPhone(phone: string) {
    return prisma.user.findFirst({
      where: { phone },
      include: {
        role: true,
        tenant: { select: { id: true } },
      },
    });
  }

  static async findUserById(id: number) {
    return prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
        tenant: true,
        purchases: true,
        kycVerification: {
          select: {
            verificationData: true,
          },
        },
        customRole: {
          include: {
            accessControls: true,
          },
        },
      },
    });
  }

  static async findRoleByName(name: RoleName) {
    return prisma.role.findUnique({
      where: { name },
    });
  }

  static async createUser(data: {
    email: string;
    phone: string;
    password: string;
    username: string;
    roleId: number;
    isFirstLogin: boolean;
    tenantId: number;
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
    emailVerifiedAt: Date;
    phoneVerifiedAt: Date;
    status: any;
    name?: string;
    lastname?: string;
    document?: string;
    dob?: Date;
  }) {
    return prisma.user.create({
      data,
      include: { role: true },
    });
  }

  static async updateUserPassword(id: number, password: string) {
    return prisma.user.update({
      where: { id },
      data: { password },
    });
  }

  static async updateUserByEmail(email: string, data: any) {
    return prisma.user.update({
      where: { email },
      data,
    });
  }

  static async updateUserById(id: number, data: any) {
    return prisma.user.update({
      where: { id },
      data,
    });
  }
}
