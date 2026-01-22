import { Currency, RateSource } from "@prisma/client";
import prisma from "../../prisma/client";

export class ExchangeRateRepository {
  static async findAll(tenantId?: number) {
    return prisma.exchangeRate.findMany({
      where: {
        ...(tenantId && { tenantId }),
      },
    });
  }

  static async findFirst() {
    return prisma.exchangeRate.findFirst({
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  static async findFirstWithUser(tenantId?: number) {
    return prisma.exchangeRate.findFirst({
      where: {
        ...(tenantId && { tenantId }),
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastname: true,
            email: true,
          },
        },
      },
    });
  }

  static async findManyWithUser(tenantId?: number) {
    return prisma.exchangeRate.findMany({
      where: {
        ...(tenantId && { tenantId }),
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastname: true,
            email: true,
          },
        },
      },
    });
  }

  static async create(data: {
    currency: Currency;
    rate: number;
    source: RateSource;
    tenantId?: number;
    userId?: number;
  }) {
    return prisma.exchangeRate.create({
      data: {
        currency: data.currency,
        rate: data.rate,
        source: data.source,
        tenantId: data.tenantId,
        userId: data.userId,
      },
    });
  }

  static async findById(id: number) {
    return prisma.exchangeRate.findUnique({
      where: {
        id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastname: true,
            email: true,
          },
        },
      },
    });
  }

  static async update(id: number, data: { rate: number; userId?: number }) {
    return prisma.exchangeRate.update({
      where: {
        id,
      },
      data: {
        rate: data.rate,
        userId: data.userId,
      },
    });
  }

  static async delete(id: number) {
    return prisma.exchangeRate.delete({
      where: {
        id,
      },
    });
  }

  static async findLatestVesRate(tenantId?: number) {
    return prisma.exchangeRate.findFirst({
      where: {
        currency: Currency.VES,
        ...(tenantId && { tenantId }),
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }
}
