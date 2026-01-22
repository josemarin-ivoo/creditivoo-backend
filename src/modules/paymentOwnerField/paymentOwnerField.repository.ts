// import { PaymentOwnerField } from "@prisma/client";

import prisma from "../../prisma/client";

export class PaymentOwnerFieldRepository {
  static async create(data: any) {
    return prisma.paymentOwnerField.create({
      data,
    });
  }

  static async findById(id: number) {
    return prisma.paymentOwnerField.findUnique({
      where: { id },
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }

  static async findAll() {
    return prisma.paymentOwnerField.findMany({
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }

  static async update(id: number, data: any) {
    return prisma.paymentOwnerField.update({
      where: { id },
      data,
    });
  }

  static async delete(id: number) {
    return prisma.paymentOwnerField.delete({
      where: { id },
    });
  }

  static async findByPaymentMethodTenantId(paymentMethodTenantId: number) {
    return prisma.paymentOwnerField.findMany({
      where: { paymentMethodTenantId },
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }
}
