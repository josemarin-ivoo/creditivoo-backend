import prisma from "../../prisma/client";

export class PaymentOwnerDataRepository {
  static async create(data: {
    data: string;
    isActive?: boolean;
    paymentMethodTenantId: number;
    tenantId?: number;
  }) {
    return prisma.paymentOwnerData.create({
      data: {
        data: data.data,
        isActive: data.isActive !== undefined ? data.isActive : true,
        paymentMethodTenantId: data.paymentMethodTenantId,
        tenantId: data.tenantId,
      },
    });
  }

  static async findById(id: number) {
    return prisma.paymentOwnerData.findUnique({
      where: { id },
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }

  static async findAll() {
    return prisma.paymentOwnerData.findMany({
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }

  static async update(
    id: number,
    data: {
      data?: string;
      isActive?: boolean;
    }
  ) {
    return prisma.paymentOwnerData.update({
      where: { id },
      data: {
        data: data.data,
        isActive: data.isActive,
      },
    });
  }

  static async delete(id: number) {
    return prisma.paymentOwnerData.delete({
      where: { id },
    });
  }

  static async findByPaymentMethodTenantId(paymentMethodTenantId: number) {
    return prisma.paymentOwnerData.findMany({
      where: { paymentMethodTenantId },
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }
}
