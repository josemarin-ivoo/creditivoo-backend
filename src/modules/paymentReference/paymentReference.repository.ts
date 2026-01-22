import { Prisma, PrismaClient } from "@prisma/client";
// import { PaymentReference } from "@prisma/client";

import prisma from "../../prisma/client";

export class PaymentReferenceRepository {
  static async create(data: any, tx?: Prisma.TransactionClient) {
    const db = tx || prisma;
    return db.paymentReference.create({
      data,
    });
  }

  static async findById(id: number) {
    return prisma.paymentReference.findUnique({
      where: { id },
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }

  static async findAll() {
    return prisma.paymentReference.findMany({
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }

  static async update(id: number, data: any) {
    return prisma.paymentReference.update({
      where: { id },
      data,
    });
  }

  static async delete(id: number) {
    return prisma.paymentReference.delete({
      where: { id },
    });
  }

  static async findByPaymentMethodTenantId(paymentMethodTenantId: number) {
    return prisma.paymentReference.findMany({
      where: { paymentMethodTenantId },
      include: {
        paymentMethodTenant: true,
        tenant: true,
      },
    });
  }
}
