import { Prisma } from "@prisma/client";
import {
  Purchase,
  PaymentStatus,
  PurchaseStatus,
  Payment,
} from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import moment from "moment";
import prisma from "../prisma/client";

const purchaseIncludeForExport = {
  user: {
    select: {
      id: true,
      name: true,
      lastname: true,
      document: true,
      phone: true,
      secondaryPhone: true,
      email: true,
      address: true,
      hasWhatsApp: true,
    },
  },
  device: {
    select: {
      id: true,
      name: true,
    },
  },
  product: {
    select: {
      id: true,
      name: true,
    },
  },
  tenant: {
    select: {
      id: true,
      name: true,
    },
  },
  branch: {
    select: {
      id: true,
      name: true,
    },
  },
  store: {
    select: {
      id: true,
      name: true,
    },
  },
};

export class PurchaseModel {
  async getAllPurchases(
    skip: number,
    take: number,
    filters: any,
    tenantId: number | null
  ): Promise<Purchase[]> {
    let whereClause: any = {
      ...filters,
      tenantId: tenantId || undefined,
    };

    if (filters.hasOverdueInstallments !== undefined) {
      if (filters.hasOverdueInstallments) {
        whereClause = {
          ...whereClause,
          payments: {
            some: { status: PaymentStatus.PASS_DUE },
          },
        };
      }
    }

    if (filters.allPaymentsCompleted !== undefined) {
      if (filters.allPaymentsCompleted) {
        whereClause = {
          ...whereClause,
          payments: { every: { status: PaymentStatus.COMPLETED } },
        };
      }
    }

    delete whereClause.hasOverdueInstallments;
    delete whereClause.allPaymentsCompleted;

    // --- consulta a BD ---
    const purchases = await prisma.purchase.findMany({
      skip,
      take,
      include: {
        user: true,
        device: true,
        financingType: true,
        payments: {
          include: {
            partialPayments: true,
          },
          orderBy: {
            paymentDate: "asc",
          },
        },
        tenant: true,
        product: true,
      },
      orderBy: { createdAt: "desc" },
      where: whereClause,
    });

    // --- normalizar fechas a la zona horaria de Caracas ---
    const timeZone = "America/Caracas";
    purchases.forEach((purchase) => {
      purchase.payments.forEach((payment) => {
        payment.paymentDate = moment(payment.paymentDate).tz(timeZone).toDate();
      });
      purchase.createdAt = moment(purchase.createdAt).tz(timeZone).toDate();
      purchase.updatedAt = moment(purchase.updatedAt).tz(timeZone).toDate();
    });

    return purchases;
  }

  async getPendingPurchasesWithAllPaymentsCompleted(): Promise<
    (Purchase & { payments: Payment[] })[]
  > {
    return prisma.purchase.findMany({
      where: {
        status: PurchaseStatus.IN_PROGRESS,
        payments: { every: { status: PaymentStatus.COMPLETED } },
      },
      include: {
        payments: true,
      },
    });
  }

  async countPurchases(filters: any, tenantId: number | null): Promise<number> {
    if (filters.hasOverdueInstallments !== undefined) {
      if (filters.hasOverdueInstallments) {
        //obtener las compras con pagos pasados por fecha
        filters = {
          ...filters,
          payments: {
            some: { status: PaymentStatus.PASS_DUE },
          },
        };
      }
    }

    if (filters.allPaymentsCompleted !== undefined) {
      if (filters.allPaymentsCompleted) {
        filters = {
          ...filters,
          payments: {
            every: { status: PaymentStatus.COMPLETED },
          },
        };
      }
    }

    delete filters.allPaymentsCompleted;
    delete filters.hasOverdueInstallments;

    const whereClause: Prisma.PurchaseWhereInput = {
      ...filters,
      tenantId: tenantId || undefined,
    };

    return prisma.purchase.count({ where: whereClause });
  }

  async getPurchaseById(purchaseId: number): Promise<any> {
    return prisma.purchase.findUnique({
      where: { id: purchaseId },
      include: {
        user: true,
        device: true,
        financingType: true,
        payments: true,
      },
    });
  }

  static async getPurchasesByUserId(userId: number): Promise<Purchase[]> {
    return await prisma.purchase.findMany({
      where: { userId: userId },
      include: {
        payments: {
          //sort by paymentDate more recent to less recent
          orderBy: {
            paymentDate: "asc",
          },
        },
        device: {
          include: {
            brand: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });
  }

  static async getPurchasesBySellerId(sellerId: number): Promise<Purchase[]> {
    return await prisma.purchase.findMany({
      where: { sellerId: sellerId },
      include: {
        device: {
          include: {
            brand: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });
  }

  async createPurchase(
    data: any,
    tx?: Prisma.TransactionClient
  ): Promise<Purchase> {
    const db = tx || prisma;
    return db.purchase.create({ data });
  }

  async updatePurchase(
    id: number,
    data: Partial<Purchase>,
    tx?: Prisma.TransactionClient
  ): Promise<Purchase | null> {
    const db = tx || prisma;
    return db.purchase.update({ where: { id }, data });
  }

  async deletePurchase(id: number): Promise<Purchase | null> {
    return prisma.purchase.delete({ where: { id } });
  }

  async calculateTotalSoldByTenant(tenantId: number | null): Promise<Decimal> {
    const whereClause: any = {};
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    const result = await prisma.purchase.aggregate({
      where: whereClause,
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  async calculateTotalCreditSalesByTenant(
    tenantId: number | null
  ): Promise<Decimal> {
    const result = await prisma.purchase.aggregate({
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  async calculateTotalSoldInDateRange(
    tenantId: number | null,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const whereClause: any = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    const result = await prisma.purchase.aggregate({
      where: whereClause,
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  async calculateTotalCreditSalesInDateRange(
    tenantId: number | null,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const whereClause: any = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    const result = await prisma.purchase.aggregate({
      where: whereClause,
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  async getPurchasesChunk({
    filters,
    tenantId,
    cursorId,
    take,
  }: {
    filters: any;
    tenantId: number | null;
    cursorId?: number;
    take: number;
  }) {
    return prisma.purchase.findMany({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        id: cursorId ? { gt: cursorId } : undefined,
      },
      include: purchaseIncludeForExport,
      orderBy: { id: "asc" },
      take,
    });
  }
}
