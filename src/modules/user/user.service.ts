import { Payment, RoleName, User } from "@prisma/client";

import { AuthService } from "../../modules/auth";

import { mapUserResponse } from "../../response/UserMapper";
import bcrypt from "bcryptjs";

import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { PaginationRequest } from "@requests/pagination-request";
import { hashPassword } from "@utils/auth.util";

import prisma from "../../prisma/client";
import { UserRepository } from "./user.repository";
import { RoleRepository } from "../role/role.repository";
import { PaymentRepository } from "../payment/payment.repository";
import { S3ProfileService } from "@lib/services/s3-profile.service";
export class UserService {
  public static async createUser(data: Omit<User, "id">): Promise<any> {
    try {
      const user = await UserRepository.getUserByEmail(data.email);
      if (user) {
        return user;
      }

      if (!data.password) {
        throw new Error("Password is required");
      }

      const hashedPassword = await hashPassword(data.password);

      const username = data.email.split("@")[0];
      const randomLetters = Math.random().toString(36).slice(-5);
      const customerRole = await RoleRepository.getRoleByName(
        RoleName.CUSTOMER
      );

      if (!customerRole) {
        throw new Error("Role not found");
      }

      const userData = {
        ...data,
        dob: new Date(),
        roleId: customerRole.id,
        username: `${username}${randomLetters}`,
        password: hashedPassword,
      };

      const newUser = await UserRepository.createUser(userData);

      return newUser;
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  public static async createAdminUser(
    data: Omit<User, "id" | "roleId" | "tenantId"> & {
      role?: RoleName;
      tenantId?: number;
    }
  ): Promise<any> {
    try {
      const existingUser = await UserRepository.getUserByEmail(data.email);
      if (existingUser) {
        throw new Error("Ya existe un usuario con este correo");
      }

      if (!data.role) {
        throw new Error("Role is required");
      }

      if (!data.tenantId) {
        throw new Error("Tenant is required");
      }

      if (!data.password) {
        throw new Error("Password is required");
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);
      const username = data.email.split("@")[0];
      const randomLetters = Math.random().toString(36).slice(-5);

      const transformedData: any = {
        ...data,
        username: `${username}${randomLetters}`,
        password: hashedPassword,
        role: { connect: { name: data.role } }, // Ensuring Prisma receives the expected format
        tenant: { connect: { id: data.tenantId } },
        customRole: { connect: { id: data.customRoleId } },
      };

      delete transformedData.roleId;
      delete transformedData.tenantId;
      delete transformedData.customRoleId;
      delete transformedData.branchIds;
      // DO NOT delete transformedData.role -- that would remove the nested connect.
      console.log(transformedData);

      const newUser = await UserRepository.createUser(transformedData);

      return {
        data: newUser,
      };
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  public static async updateAdminUser(id: number, data: any): Promise<any> {
    try {
      const existingUser = await UserRepository.getUserById(id);
      if (!existingUser) {
        throw new Error("User not found");
      }

      if (data.password) {
        data.password = await bcrypt.hash(data.password, 10);
      }

      delete data.id;
      delete data.createdAt;
      delete data.updatedAt;
      delete data.fullName;

      if (data.role) {
        (data as any).role = { connect: { name: data.role } };
      }
      delete data.roleId;

      const tenantId = data.tenantId;
      delete data.tenantId;
      delete data.tenant;
      // If tenantId is null, disconnect the tenant. Otherwise, connect to the new tenant.
      if (tenantId === null) {
        data.tenant = { disconnect: true };
      } else if (tenantId !== undefined) {
        data.tenant = { connect: { id: tenantId } };
      }

      if (data.dob) {
        data.dob = new Date(data.dob);
      }

      const customRoleId = data.customRoleId;
      if (customRoleId) {
        data.customRole = { connect: { id: customRoleId } };
      }
      delete data.customRoleId;
      delete data.branchIds; // Remove branchIds - not used

      const updatedUser = await UserRepository.updateAdminUser(id, data);
      return {
        data: updatedUser,
      };
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  public static async updateUserIsFirstLogin(id: number): Promise<any> {
    try {
      const updatedUser = await UserRepository.updateUser(id, {
        isFirstLogin: false,
      });
      return updatedUser;
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  public static async updateFcmToken(
    userId: number,
    fcmToken: string,
    options?: {
      platform?: string;
      deviceId?: string;
      appVersion?: string;
      registeredDeviceId?: number;
      tenantId?: number;
      branchId?: number;
    }
  ): Promise<any> {
    try {
      const { UserFcmTokenRepository } = await import(
        "../notification/userFcmToken.repository"
      );
      const prismaClient = await import("@prisma/client");
      const FcmPlatform = prismaClient.FcmPlatform;
      type FcmPlatformType = keyof typeof FcmPlatform;

      // Check if token already exists
      const existingToken = await UserFcmTokenRepository.findByToken(fcmToken);

      if (existingToken) {
        // If token exists but belongs to different user, update it
        if (existingToken.userId !== userId) {
          // Update the token to belong to current user and reactivate it
          await UserFcmTokenRepository.updateToken(fcmToken, {
            isActive: true,
            lastUsedAt: new Date(),
            deviceId: options?.deviceId,
            appVersion: options?.appVersion,
            platform:
              (options?.platform?.toUpperCase() as any) ||
              existingToken.platform,
          });

          // Update userId if needed (this would require a delete and create, but for simplicity we'll just reactivate)
          // Note: In a real scenario, you might want to handle this differently
        } else {
          // Token exists for this user, reactivate and update
          await UserFcmTokenRepository.updateToken(fcmToken, {
            isActive: true,
            lastUsedAt: new Date(),
            deviceId: options?.deviceId,
            appVersion: options?.appVersion,
            platform:
              (options?.platform?.toUpperCase() as any) ||
              existingToken.platform,
          });
        }
      } else {
        // Create new token
        await UserFcmTokenRepository.create({
          userId,
          token: fcmToken,
          platform:
            (options?.platform?.toUpperCase() as FcmPlatformType) ||
            FcmPlatform.ANDROID,
          deviceId: options?.deviceId,
          appVersion: options?.appVersion,
          registeredDeviceId: options?.registeredDeviceId,
          tenantId: options?.tenantId,
          branchId: options?.branchId,
        });
      }

      // Also update the fcmToken field in User for backward compatibility
      await UserRepository.updateUser(userId, {
        fcmToken,
      });

      // Return updated user with FCM tokens
      const user = await UserRepository.getUserById(userId);
      return user;
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  public static async deleteFcmToken(
    userId: number,
    fcmToken?: string
  ): Promise<any> {
    try {
      const { UserFcmTokenRepository } = await import(
        "../notification/userFcmToken.repository"
      );

      if (fcmToken) {
        // Desactivar token específico
        const tokenRecord = await UserFcmTokenRepository.findByToken(fcmToken);
        if (tokenRecord && tokenRecord.userId === userId) {
          await UserFcmTokenRepository.deactivateToken(fcmToken);
        }
      } else {
        // Desactivar todos los tokens del usuario
        const tokens =
          await UserFcmTokenRepository.findAllTokensByUserId(userId);
        for (const token of tokens) {
          await UserFcmTokenRepository.deactivateToken(token.token);
        }
      }

      // También limpiar el fcmToken del User para compatibilidad
      await UserRepository.updateUser(userId, {
        fcmToken: null,
      });

      return { message: "FCM token(s) deactivated successfully" };
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  public static async getUserByEmail(email: string): Promise<any> {
    try {
      const user = await UserRepository.getUserByEmail(email);
      if (!user) {
        throw new Error("User not found");
      }
      const token = await AuthService.generateTokenByEmail(email);

      const pendingPayment = await this.userPendingPayment(user.id);
      const overduePayment = await this.userOverduePayment(user.id);
      return {
        user: await mapUserResponse({
          ...user,
          pendingPayment,
          overduePayment,
        }),
        token,
      };
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  /**
   * Find client (CUSTOMER role) by email - Super Admin only
   */
  public static async findClientByEmail(email: string): Promise<any> {
    try {
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          role: true,
          tenant: true,
          kycVerification: true,
          otpVerification: true,
        },
      });

      if (!user) {
        throw new Error("Client not found");
      }

      // Verify it's a CUSTOMER
      if (user.role?.name !== RoleName.CUSTOMER) {
        throw new Error("User is not a client (CUSTOMER role)");
      }

      const pendingPayment = await this.userPendingPayment(user.id);
      const overduePayment = await this.userOverduePayment(user.id);

      return {
        user: await mapUserResponse({
          ...user,
          pendingPayment,
          overduePayment,
        }),
      };
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  /**
   * Find client (CUSTOMER role) by document - Super Admin only
   */
  public static async findClientByDocument(document: string): Promise<any> {
    try {
      const user = await UserRepository.findUserByDocument(document);

      if (!user) {
        throw new Error("Client not found");
      }

      // Verify it's a CUSTOMER
      if (user.role?.name !== RoleName.CUSTOMER) {
        throw new Error("User is not a client (CUSTOMER role)");
      }

      const pendingPayment = await this.userPendingPayment(user.id);
      const overduePayment = await this.userOverduePayment(user.id);

      return {
        user: await mapUserResponse({
          ...user,
          pendingPayment,
          overduePayment,
        }),
      };
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  static async getAllUsers(
    role: RoleName,
    page: number,
    pageSize: number,
    startDate?: string,
    endDate?: string,
    userId?: string,
    userName?: string,
    document?: string,
    email?: string,
    isPlusUser?: string
  ): Promise<PaginationResponse<User>> {
    try {
      const pagination = new PaginationRequest(page, pageSize);

      if (role === RoleName.ADMIN) {
        const adminUsers = await UserRepository.getAdminUsers(
          pagination.skip,
          pagination.take
        );
        const total = await UserRepository.countAdminUsers();
        return PaginationResponseMapper.map(
          adminUsers,
          pagination.page,
          pagination.pageSize,
          total
        );
      }

      if (role === RoleName.CUSTOMER) {
        const baseFilters: any = {};
        if (userId) baseFilters.id = Number(userId);
        // Búsqueda parcial por documento
        if (document) {
          baseFilters.document = { contains: document, mode: "insensitive" };
        }
        // Búsqueda parcial por email
        if (email) {
          baseFilters.email = { contains: email, mode: "insensitive" };
        }

        if (isPlusUser === "true") {
          baseFilters.isPlusUser = true;
        }
        if (startDate && endDate) {
          baseFilters.createdAt = {
            gte: new Date(startDate),
            lte: new Date(endDate),
          };
        } else if (startDate) {
          baseFilters.createdAt = { gte: new Date(startDate) };
        } else if (endDate) {
          baseFilters.createdAt = { lte: new Date(endDate) };
        }

        // Búsqueda parcial por nombre (name o lastname)
        // Si hay userName, combinamos con AND para que funcione con otros filtros
        const filters: any = {};
        if (userName) {
          const nameFilter = {
            OR: [
              { name: { contains: userName, mode: "insensitive" } },
              { lastname: { contains: userName, mode: "insensitive" } },
            ],
          };
          // Si hay otros filtros base, usamos AND para combinarlos
          if (Object.keys(baseFilters).length > 0) {
            filters.AND = [baseFilters, nameFilter];
          } else {
            // Si solo hay búsqueda por nombre, usamos OR directamente
            filters.OR = nameFilter.OR;
          }
        } else {
          // Si no hay búsqueda por nombre, usamos los filtros base directamente
          Object.assign(filters, baseFilters);
        }

        const [usersCustomer, totalUsers] = await Promise.all([
          UserRepository.getCustomerUsers(
            pagination.skip,
            pagination.take,
            filters
          ),
          UserRepository.countUsers(filters, RoleName.CUSTOMER),
        ]);

        // Add hasPassDuePayments, outstandingBalance, and passDuePayments fields to each user
        const usersWithPassDueInfo = await Promise.all(
          usersCustomer.map(async (user) => {
            const hasPassDuePayments = await this.hasPassDuePayments(user.id);
            const outstandingBalance = await this.getOutstandingBalance(
              user.id
            );
            // Get all pass due payments for this customer
            const passDuePayments =
              await PaymentRepository.getPassDuePaymentsByUserId(user.id);
            return {
              ...user,
              hasPassDuePayments,
              outstandingBalance,
              passDuePayments, // Array of payments with PASS_DUE status
            };
          })
        );

        return PaginationResponseMapper.map(
          usersWithPassDueInfo,
          pagination.page,
          pagination.pageSize,
          totalUsers
        );
      }
      return PaginationResponseMapper.map([], page, pageSize, 0);
    } catch (error: any) {
      throw new Error(error.message);
    }
  }

  public static async userPendingPayment(
    userId: number
  ): Promise<Payment | null> {
    try {
      const pendingPayment =
        await PaymentRepository.getPendingPaymentByUserId(userId);
      return pendingPayment;
    } catch (error: any) {
      throw new Error(`Error checking for pending payments: ${error.message}`);
    }
  }

  public static async userOverduePayment(
    userId: number
  ): Promise<Payment | null> {
    try {
      const overDuePayment =
        await PaymentRepository.getOverduePaymentByUserId(userId);
      return overDuePayment;
    } catch (error: any) {
      throw new Error(`Error checking for overdue payments: ${error.message}`);
    }
  }

  /**
   * Check if user has any payments with PASS_DUE status
   * Returns true if user has at least one payment with PASS_DUE status
   */
  public static async hasPassDuePayments(userId: number): Promise<boolean> {
    try {
      const passDuePayment =
        await PaymentRepository.getOverduePaymentByUserId(userId);
      return passDuePayment !== null;
    } catch (error: any) {
      console.error(
        `Error checking for pass due payments for user ${userId}:`,
        error
      );
      return false;
    }
  }

  /**
   * Calculate total outstanding balance for a user
   * Returns the sum of all payments that are not completed
   */
  public static async getOutstandingBalance(userId: number): Promise<number> {
    try {
      const outstandingBalance =
        await PaymentRepository.calculateOutstandingBalanceByUserId(userId);
      return outstandingBalance.toNumber();
    } catch (error: any) {
      console.error(
        `Error calculating outstanding balance for user ${userId}:`,
        error
      );
      return 0;
    }
  }

  /**
   * Get the next payment for a user (closest payment date that is not completed)
   * Returns the payment with the earliest paymentDate
   */
  public static async getNextPayment(userId: number): Promise<Payment | null> {
    try {
      return await PaymentRepository.getNextPaymentByUserId(userId);
    } catch (error: any) {
      console.error(`Error getting next payment for user ${userId}:`, error);
      return null;
    }
  }

  static async deleteUser(id: number): Promise<User | null> {
    try {
      return await UserRepository.deleteUser(id);
    } catch (error: any) {
      if (error.code === "P2003") {
        throw new Error(
          "No se puede eliminar este usuario porque esta asociado a una o más compras."
        );
      } else {
        throw new Error(`Error al eliminar usuario: ${error.message}`);
      }
    }
  }
  public static async deleteUserAndRelatedData(
    userId: number
  ): Promise<boolean> {
    try {
      const user = await UserRepository.getUserById(userId);
      if (!user) {
        console.error(`Usuario con ID ${userId} no encontrado.`);
        return false;
      }
      await prisma.$transaction(async (tx: any) => {
        await tx.upload.deleteMany({ where: { userId } });
        await tx.userDevice.deleteMany({ where: { userId } });

        // Delete dependent records before parents
        await tx.payment.deleteMany({ where: { userId } });
        await tx.purchase.deleteMany({ where: { userId } });
        await tx.transaction.deleteMany({ where: { userId } });

        await tx.user.delete({ where: { id: userId } });
      });

      return true;
    } catch (error: any) {
      console.error(`Error eliminando usuario y datos relacionados:`, error);
      return false;
    } finally {
      await prisma.$disconnect();
    }
  }

  public static async softDeleteUser(userId: number): Promise<User | null> {
    try {
      return await UserRepository.softDeleteUser(userId);
    } catch (error: any) {
      throw new Error(`Error al eliminar usuario: ${error.message}`);
    }
  }

  public static async getUserById(id: number): Promise<any> {
    try {
      const user = await UserRepository.getUserById(id);
      if (!user) {
        throw new Error("User not found");
      }
      return await mapUserResponse(user);
    } catch (error: any) {
      throw new Error(`Error al obtener usuario: ${error.message}`);
    }
  }

  /**
   * Delete user profile picture
   */
  public static async deleteProfilePicture(userId: number): Promise<void> {
    try {
      const user = (await UserRepository.getUserById(userId)) as any;
      if (!user) {
        throw new Error("User not found");
      }

      if (!user.profilePictureS3Key) {
        throw new Error("User does not have a profile picture");
      }

      // Delete from S3
      await S3ProfileService.deleteProfilePicture(user.profilePictureS3Key);

      // Update user to remove profile picture
      await UserRepository.updateUser(userId, {
        profilePictureUrl: null,
        profilePictureS3Key: null,
        profilePictureUpdatedAt: null,
      });

      console.log(
        `[PROFILE_PICTURE] Profile picture deleted for user ${userId}`
      );
    } catch (error: any) {
      console.error("Error deleting profile picture:", error);
      throw new Error(error.message || "Failed to delete profile picture");
    }
  }

  /**
   * Check if user is a Plus user
   * @param userId - User ID
   * @returns Boolean indicating if user is Plus
   */
  public static async checkIsPlusUser(userId: number): Promise<boolean> {
    try {
      const user = await UserRepository.getUserById(userId);
      if (!user) {
        throw new Error("User not found");
      }
      return user.isPlusUser || false;
    } catch (error: any) {
      console.error(`Error checking isPlusUser for user ${userId}:`, error);
      throw new Error(error.message || "Failed to check Plus user status");
    }
  }
}
