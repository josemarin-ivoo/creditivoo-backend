import {
  PaymentMethodTenant,
  PrismaClient,
  Prisma,
  Currency,
} from "@prisma/client";

import prisma from "../prisma/client";

export class PaymentMethodModel {
  async getAllPaymentMethods(
    skip: number,
    take: number,
    filters?: any,
    tenantId?: number | null
  ): Promise<PaymentMethodTenant[]> {
    try {
      return prisma.paymentMethodTenant.findMany({
        skip,
        take,
        where: {
          ...filters,
          isDeleted: false,
          tenantId: tenantId || undefined,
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

  async countPaymentMethods(
    filters?: any,
    tenantId?: number | null
  ): Promise<number> {
    try {
      return prisma.paymentMethodTenant.count({
        where: {
          ...filters,
          isDeleted: false,
          tenantId: tenantId || undefined,
        },
      });
    } catch (error) {
      console.log(error);
      return 0;
    }
  }

  async getPaymentMethodById(id: number): Promise<PaymentMethodTenant | null> {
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

  async createPaymentMethod(data: {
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

  async updatePaymentMethod(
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

  async deletePaymentMethod(id: number): Promise<PaymentMethodTenant | null> {
    try {
      return prisma.paymentMethodTenant.delete({
        where: { id },
      });
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  async softDeletePaymentMethod(
    id: number
  ): Promise<PaymentMethodTenant | null> {
    return prisma.paymentMethodTenant.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  async getPaymentMethodsByTenantId(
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
