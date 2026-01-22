import { PrismaClient, PasswordResetToken } from "@prisma/client";

import prisma from "../../prisma/client";

export class PasswordResetTokenRepository {
  static async createToken(
    email: string,
    token: string,
    expiresAt: Date
  ): Promise<PasswordResetToken> {
    return await prisma.passwordResetToken.create({
      data: {
        email,
        token,
        expiresAt,
      },
    });
  }

  static async findValidToken(token: string): Promise<PasswordResetToken | null> {
    return await prisma.passwordResetToken.findFirst({
      where: {
        token,
        used: false,
        expiresAt: {
          gt: new Date(),
        },
      },
    });
  }

  static async findTokenByEmail(email: string): Promise<PasswordResetToken | null> {
    return await prisma.passwordResetToken.findFirst({
      where: {
        email,
        used: false,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  static async invalidateToken(token: string): Promise<void> {
    await prisma.passwordResetToken.update({
      where: { token },
      data: { used: true },
    });
  }

  static async invalidateAllTokensForEmail(email: string): Promise<void> {
    await prisma.passwordResetToken.updateMany({
      where: { email },
      data: { used: true },
    });
  }

  static async deleteExpiredTokens(): Promise<void> {
    await prisma.passwordResetToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
  }
}
