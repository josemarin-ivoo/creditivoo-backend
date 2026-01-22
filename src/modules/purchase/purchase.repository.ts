import { Prisma } from "@prisma/client";
import {
  Purchase,
  PaymentStatus,
  PurchaseStatus,
  Payment,
} from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import moment from "moment";
import prisma from "../../prisma/client";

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

export class PurchaseRepository {
  static async getAllPurchases(
    skip: number,
    take: number,
    filters: any
  ): Promise<Purchase[]> {
    let whereClause: any = {
      ...filters,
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
        seller: true,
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

  static async getPendingPurchasesWithAllPaymentsCompleted(): Promise<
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

  static async countPurchases(filters: any): Promise<number> {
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
    };

    return prisma.purchase.count({ where: whereClause });
  }

  static async getPurchaseById(purchaseId: number): Promise<any> {
    return prisma.purchase.findUnique({
      where: { id: purchaseId },
      include: {
        user: true,
        device: true,
        financingType: true,
        payments: true,
        tenant: true,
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
        product: true,
        device: true,
        tenant: true,
      },
    });
  }

  static async findPurchaseDraftByUserId(
    userId: number
  ): Promise<Purchase | null> {
    return await prisma.purchase.findFirst({
      where: {
        userId: userId,
        status: {
          in: [PurchaseStatus.DRAFT, PurchaseStatus.IN_REVIEW_BY_CLIENT],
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

  static async createPurchase(
    data: any,
    tx?: Prisma.TransactionClient
  ): Promise<Purchase> {
    // check if the purchase already exists in draft status
    // Use string literals directly to avoid enum compilation issues in production
    const statuses: PurchaseStatus[] = [
      "DRAFT",
      "IN_REVIEW_BY_CLIENT",
    ] as PurchaseStatus[];

    const existingPurchase = await prisma.purchase.findMany({
      where: {
        userId: data.userId,
        // check if the purchase is in draft status or in review status
        status: {
          in: statuses,
        },
      },
    });
    if (existingPurchase.length > 0) {
      // delete the purchase
      await prisma.purchase.deleteMany({
        where: {
          userId: data.userId,
          status: {
            in: statuses,
          },
          isForPlanSubscription: data.isForPlanSubscription || false,
        },
      });
    }
    return await prisma.purchase.create({ data });
  }

  static async updatePurchase(
    id: number,
    data: Partial<Purchase>,
    tx?: Prisma.TransactionClient
  ): Promise<Purchase | null> {
    const db = tx || prisma;
    return db.purchase.update({ where: { id }, data });
  }

  static async deletePurchase(id: number): Promise<Purchase | null> {
    return prisma.purchase.delete({ where: { id } });
  }

  static async calculateTotalSoldByTenant(tenantId: number): Promise<Decimal> {
    const result = await prisma.purchase.aggregate({
      where: {
        tenantId,
      },
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  static async calculateTotalCreditSalesByTenant(
    tenantId: number
  ): Promise<Decimal> {
    const result = await prisma.purchase.aggregate({
      where: {
        tenantId,
      },
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  static async calculateTotalSoldInDateRange(
    tenantId: number,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const result = await prisma.purchase.aggregate({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  static async calculateTotalCreditSalesInDateRange(
    tenantId: number,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const result = await prisma.purchase.aggregate({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        totalAmount: true,
      },
    });
    return result._sum.totalAmount || new Decimal(0);
  }

  static async getPurchasesChunk({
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
