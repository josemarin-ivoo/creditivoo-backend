import {
  PaymentMethodTenant,
  PrismaClient,
  Prisma,
  Currency,
} from "@prisma/client";

import prisma from "../../prisma/client";

export class PaymentMethodRepository {
  static async getPaymentMethods(): Promise<PaymentMethodTenant[]> {
    try {
      return prisma.paymentMethodTenant.findMany();
    } catch (error) {
      console.log(error);
      return [];
    }
  }
  static async getAllPaymentMethods(
    skip: number,
    take: number,
    filters?: any,
  ): Promise<PaymentMethodTenant[]> {
    try {
      return prisma.paymentMethodTenant.findMany({
        skip,
        take,
        where: {
          ...filters,
          isDeleted: false,
        },
        include: {
          tenant: true,
          paymentOwnerFields: true,
          paymentOwnerData: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    } catch (error) {
      console.log(error);
      return [];
    }
  }

  static async countPaymentMethods(
    filters?: any,
  ): Promise<number> {
    try {
      return prisma.paymentMethodTenant.count({
        where: {
          ...filters,
          isDeleted: false,
        },
      });
    } catch (error) {
      console.log(error);
      return 0;
    }
  }

  static async getPaymentMethodById(id: number): Promise<PaymentMethodTenant | null> {
    try {
      return prisma.paymentMethodTenant.findUnique({
        where: { id, isDeleted: false },
        include: {
          tenant: true,
          paymentOwnerFields: true,
          paymentOwnerData: true,
        },
      });
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  static async createPaymentMethod(data: {
    name: string;
    description?: string;
    reference?: string;
    isActive?: boolean;
    tenantId?: number;
    showRate?: boolean;
    defaultCurrency?: Currency;
    allowSwapCurrency?: boolean;
    showCustomMessage?: boolean;
    customMessage?: string;
    customMessageColor?: string;
  }): Promise<PaymentMethodTenant> {
    try {
      return prisma.paymentMethodTenant.create({
        data: {
          name: data.name,
          description: data.description,
          reference: data.reference,
          isActive: data.isActive !== undefined ? data.isActive : true,
          tenant: data.tenantId
            ? {
                connect: { id: data.tenantId },
              }
            : undefined,
          showRate: data.showRate,
          defaultCurrency: data.defaultCurrency,
          allowSwapCurrency: data.allowSwapCurrency,
          showCustomMessage:
            data.showCustomMessage !== undefined
              ? data.showCustomMessage
              : false,
          customMessage: data.customMessage,
          customMessageColor: data.customMessageColor,
        },
        include: {
          tenant: true,
        },
      });
    } catch (error) {
      console.log(error);
      throw new Error("Failed to create payment method");
    }
  }

  static async updatePaymentMethod(
    id: number,
    data: {
      name?: string;
      description?: string;
      reference?: string;
      isActive?: boolean;
      defaultCurrency?: Currency;
      allowSwapCurrency?: boolean;
      showRate?: boolean;
      showCustomMessage?: boolean;
      customMessage?: string;
      customMessageColor?: string;
    }
  ): Promise<PaymentMethodTenant | null> {
    try {
      return prisma.paymentMethodTenant.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description,
          reference: data.reference,
          isActive: data.isActive,
          defaultCurrency: data.defaultCurrency,
          allowSwapCurrency: data.allowSwapCurrency,
          showRate: data.showRate,
          showCustomMessage:
            data.showCustomMessage !== undefined
              ? data.showCustomMessage
              : false,
          customMessage: data.customMessage,
          customMessageColor: data.customMessageColor,
        },
        include: {
          tenant: true,
        },
      });
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  static async deletePaymentMethod(id: number): Promise<PaymentMethodTenant | null> {
    try {
      return prisma.paymentMethodTenant.delete({
        where: { id },
      });
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  static async softDeletePaymentMethod(
    id: number
  ): Promise<PaymentMethodTenant | null> {
    return prisma.paymentMethodTenant.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  static async getPaymentMethodsByTenantId(
    tenantId: number
  ): Promise<PaymentMethodTenant[]> {
    try {
      return prisma.paymentMethodTenant.findMany({
        where: { tenantId },
        orderBy: { name: "asc" },
      });
    } catch (error) {
      console.log(error);
      return [];
    }
  }
}
