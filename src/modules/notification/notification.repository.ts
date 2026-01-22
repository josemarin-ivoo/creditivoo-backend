import { NotificationStatus, Notification } from "@prisma/client";
import prisma from "../../prisma/client";

export class NotificationRepository {
  /**
   * Create a new notification record
   */
  static async create(data: {
    userId: number;
    title: string;
    body: string;
    data?: Record<string, any>;
    fcmTokenId?: number;
    notificationType?: string;
    metadata?: Record<string, any>;
  }): Promise<Notification> {
    return prisma.notification.create({
      data: {
        userId: data.userId,
        title: data.title,
        body: data.body,
        data: data.data || {},
        fcmTokenId: data.fcmTokenId,
        notificationType: data.notificationType,
        metadata: data.metadata,
        status: NotificationStatus.PENDING,
      },
    });
  }

  /**
   * Update notification status
   */
  static async updateStatus(
    id: number,
    status: NotificationStatus,
    errorMessage?: string,
    errorCode?: string
  ): Promise<Notification> {
    return prisma.notification.update({
      where: { id },
      data: {
        status,
        sentAt: status === NotificationStatus.SENT ? new Date() : undefined,
        errorMessage,
        errorCode,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(id: number): Promise<Notification> {
    return prisma.notification.update({
      where: { id },
      data: {
        readAt: new Date(),
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Get notifications for a user
   */
  static async findByUserId(
    userId: number,
    options?: {
      limit?: number;
      offset?: number;
      status?: NotificationStatus;
    }
  ): Promise<Notification[]> {
    return prisma.notification.findMany({
      where: {
        userId,
        ...(options?.status && { status: options.status }),
      },
      orderBy: {
        createdAt: "desc",
      },
      take: options?.limit,
      skip: options?.offset,
    });
  }

  /**
   * Get notification by ID
   */
  static async findById(id: number): Promise<Notification | null> {
    return prisma.notification.findUnique({
      where: { id },
    });
  }
}

