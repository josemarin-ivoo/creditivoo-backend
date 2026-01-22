import { FcmPlatform, UserFcmToken } from "@prisma/client";
import prisma from "../../prisma/client";

export class UserFcmTokenRepository {
  /**
   * Find FCM token by token string
   */
  static async findByToken(token: string): Promise<UserFcmToken | null> {
    return prisma.userFcmToken.findUnique({
      where: { token },
    });
  }

  /**
   * Find all active FCM tokens for a user
   */
  static async findActiveTokensByUserId(
    userId: number
  ): Promise<UserFcmToken[]> {
    return prisma.userFcmToken.findMany({
      where: {
        userId,
        isActive: true,
      },
      orderBy: {
        lastUsedAt: "desc",
      },
    });
  }

  /**
   * Find all FCM tokens for a user (active and inactive)
   */
  static async findAllTokensByUserId(
    userId: number
  ): Promise<UserFcmToken[]> {
    return prisma.userFcmToken.findMany({
      where: {
        userId,
      },
      orderBy: {
        lastUsedAt: "desc",
      },
    });
  }

  /**
   * Create a new FCM token
   */
  static async create(data: {
    userId: number;
    token: string;
    platform?: FcmPlatform;
    deviceId?: string;
    appVersion?: string;
    registeredDeviceId?: number;
    tenantId?: number;
    branchId?: number;
  }): Promise<UserFcmToken> {
    return prisma.userFcmToken.create({
      data: {
        userId: data.userId,
        token: data.token,
        platform: data.platform || FcmPlatform.ANDROID,
        deviceId: data.deviceId,
        appVersion: data.appVersion,
        registeredDeviceId: data.registeredDeviceId,
        tenantId: data.tenantId,
        branchId: data.branchId,
        isActive: true,
      },
    });
  }

  /**
   * Update FCM token (reactivate if inactive, update lastUsedAt)
   */
  static async updateToken(
    token: string,
    data: {
      isActive?: boolean;
      lastUsedAt?: Date;
      deviceId?: string;
      appVersion?: string;
      platform?: FcmPlatform;
    }
  ): Promise<UserFcmToken> {
    return prisma.userFcmToken.update({
      where: { token },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Deactivate a token (mark as inactive)
   */
  static async deactivateToken(token: string): Promise<UserFcmToken> {
    return prisma.userFcmToken.update({
      where: { token },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Delete a token
   */
  static async deleteToken(token: string): Promise<void> {
    await prisma.userFcmToken.delete({
      where: { token },
    });
  }

  /**
   * Find tokens by user IDs
   */
  static async findTokensByUserIds(
    userIds: number[]
  ): Promise<UserFcmToken[]> {
    return prisma.userFcmToken.findMany({
      where: {
        userId: { in: userIds },
        isActive: true,
      },
    });
  }

  /**
   * Find tokens by tenant ID
   */
  static async findTokensByTenantId(
    tenantId: number
  ): Promise<UserFcmToken[]> {
    return prisma.userFcmToken.findMany({
      where: {
        tenantId,
        isActive: true,
      },
    });
  }
}

