import moment from "moment-timezone";
import { Prisma } from "@prisma/client";
import { Payment, PaymentStatus, MobilePayment } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import prisma from "../prisma/client";

 
const paymentIncludeForExport = {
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
  purchase: {
    select: {
      id: true,
      sellerName: true,
      sellerLastName: true,
      totalAmount: true,
      createdAt: true,
    },
  },
  updatedBy: {
    select: {
      id: true,
      name: true,
      lastname: true,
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
  paymentReference: {
    select: {
      paymentData: true,
      paymentMethodTenant: {
        select: {
          name: true,
        },
      },
      store: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
  partialPayments: {
    include: {
        paymentReference: {
            select: {
                paymentData: true,
                paymentMethodTenant: {
                    select: {
                        name: true,
                    },
                },
                store: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        },
    },
  },
};

export class PaymentModel {
  async getAllPayments(
    skip: number,
    take: number,
    filters?: any,
    tenantId?: number | null
  ): Promise<Payment[]> {
    try {
      return prisma.payment.findMany({
        skip,
        take,
        where: {
          ...filters,
          tenantId: tenantId || undefined,
        },
        include: {
          user: true,
          purchase: true,
          updatedBy: true,
          tenant: true,
          branch: {
            select: {
              id: true,
              name: true,
            },
          },
          partialPayments: {
            include: {
              paymentReference: {
                select: {
                  paymentData: true,
                  paymentMethodTenant: {
                    select: {
                      name: true,
                    },
                  },
                  store: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
          PaymentMethodTenant: true,
          paymentReference: {
            select: {
              paymentData: true,
              paymentMethodTenant: {
                select: {
                  name: true,
                },
              },
              store: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          mobilePayments: {
            include: {
              mobilePayment: true,
            },
          },
        },
        orderBy: {
          paymentDate: "desc",
        },
      });
    } catch (error) {
      console.log(error);
      return [];
    }
  }

  async getAllPaymentsWithoutPagination(
    filters?: any,
    tenantId?: number | null
  ): Promise<any[]> {
    try {
      const payments = await prisma.payment.findMany({
        where: {
          ...filters,
          tenantId: tenantId || undefined,
        },
        include: paymentIncludeForExport,
        orderBy: {
          paymentDate: "desc",
        },
      });
      return payments;
    } catch (error) {
      console.log(error);
      return [];
    }
  }

  // create a method to get summary payment data, will receive same filters that getAllPayments
  async getSummaryPayments(filters?: any, tenantId?: number | null) {
    const scheduledSum = await prisma.payment.aggregate({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        status: PaymentStatus.SCHEDULED,
      },
      _sum: {
        amount: true,
      },
    });

    const dueDateSum = await prisma.payment.aggregate({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        status: PaymentStatus.PENDING,
      },
      _sum: {
        amount: true,
      },
    });

    const pendingConfirmationSum = await prisma.payment.aggregate({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        status: PaymentStatus.PENDING_CONFIRMATION,
      },
      _sum: {
        amount: true,
      },
    });

    const completedSum = await prisma.payment.aggregate({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        status: PaymentStatus.COMPLETED,
      },
      _sum: {
        amount: true,
      },
    });

    // Sumar los montos de los abonos parciales asociados a los pagos filtrados
    const partialPaymentsSum = await prisma.partialPayment.aggregate({
      where: {
        isDeleted: false,
        tenantId: tenantId || undefined,
        payment: {
          ...filters,
          tenantId: tenantId || undefined,
        },
      },
      _sum: {
        amount: true,
      },
    });

    const overdueSum = await prisma.payment.aggregate({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        status: PaymentStatus.PASS_DUE,
      },
      _sum: {
        amount: true,
      },
    });

    return {
      scheduledTotal: scheduledSum._sum.amount || new Decimal(0),
      dueDateTotal: dueDateSum._sum.amount || new Decimal(0),
      pendingConfirmationTotal:
        pendingConfirmationSum._sum.amount || new Decimal(0),
      completedTotal: (completedSum._sum.amount || new Decimal(0)).plus(
        partialPaymentsSum._sum.amount || new Decimal(0)
      ),
      overdueTotal: overdueSum._sum.amount || new Decimal(0),
    };
  }

  async updatePayments(paymentIds: number[], data: any) {
    try {
      const updatedPayments = await prisma.payment.updateMany({
        where: { id: { in: paymentIds } },
        data,
      });
      return updatedPayments;
    } catch (error) {
      console.log("Error en updatePayments", error);
      throw new Error("An error occurred while updating the payments");
    }
  }

  async countPayments(
    filters?: any,
    tenantId?: number | null
  ): Promise<number> {
    try {
      return prisma.payment.count({
        where: {
          ...filters,
          tenantId: tenantId || undefined,
        },
      });
    } catch (error) {
      console.log(error);
      return 0;
    }
  }

  async getPaymentsByIds(ids: number[]): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: {
        id: {
          in: ids,
        },
      },
    });
  }

  async findLockablePurchases(): Promise<
    { id: number; androidId: string | null }[]
  > {
    const purchases = await prisma.purchase.findMany({
      where: {
        payments: {
          some: {
            status: PaymentStatus.PASS_DUE,
          },
        },
      },
      select: {
        id: true,
      },
    });

    return purchases.map((purchase: any) => ({
      id: purchase.id,
      androidId: null,
    }));
  }

  async findLockablePurchasesUnregistered(): Promise<
    { id: number; androidId: string | null }[]
  > {
    const purchases = await prisma.purchase.findMany({
      where: {
        //isLocked: false,
        payments: {
          some: {
            status: PaymentStatus.PASS_DUE,
          },
        },
      },
      select: {
        id: true,
      },
    });

    return purchases.map((purchase: any) => ({
      id: purchase.id,
      androidId: null,
    }));
  }

  async sumPaymentAmounts(
    filters: any,
    userName?: string,
    contractNumber?: string
  ): Promise<Decimal> {
    let userFilter: any = {};
    if (userName) {
      userFilter = {
        OR: [
          { name: { contains: userName, mode: "insensitive" } },
          { lastname: { contains: userName, mode: "insensitive" } },
        ],
      };
    }

    if (contractNumber) {
      userFilter = {
        contractNumber: { contains: contractNumber, mode: "insensitive" },
      };
    }
    const result = await prisma.payment.aggregate({
      where: {
        ...filters, // Mantiene los filtros existentes
        user: {
          ...userFilter,
        },
      },
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  async getUserPendingPayments(userId: number): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: {
        userId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
      },
    });
  }

  async deletePaymentById(id: number): Promise<Payment | null> {
    return prisma.payment.delete({ where: { id } });
  }

  async getPaymentById(id: number): Promise<Payment | null> {
    return prisma.payment.findUnique({ where: { id } });
  }

  async getPaymentsByUserId(userId: number): Promise<Payment[]> {
    return prisma.payment.findMany({ where: { userId } });
  }

  async getPendingPayments(): Promise<Payment[]> {
    const startOfDay = moment().startOf("day").toDate();
    const endOfDay = moment().endOf("day").toDate();
    return prisma.payment.findMany({
      where: {
        paymentDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: PaymentStatus.SCHEDULED,
      },
    });
  }

  async getPendingConfirmationPayments(): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: { status: PaymentStatus.PENDING_CONFIRMATION },
      include: {
        user: {
          select: {
            email: true, // Include the user's email
            phone: true, // Include the user's phone
            document: true, // Include the user's document
            name: true, // Include the user's name
            lastname: true, // Include the user's lastname
          },
        },
        mobilePayments: {
          include: {
            mobilePayment: {
              select: {
                reference: true, // Include the reference
                amountInBs: true, // Include the amount in Bs
                paymentDate: true, // Include the payment date
                exchangeRateBs: true, // Include the exchange rate
              },
            },
          },
        },
      },
    });
  }

  async scheduledPaymentsReadyToPayCount(): Promise<number> {
    const timeZone = "America/Caracas";

    const startOfDay = moment().tz(timeZone).startOf("day").toDate();
    const startOfNextDay = moment()
      .tz(timeZone)
      .startOf("day")
      .add(1, "day")
      .toDate();

    const scheduledPaymentsReadyToPayCount = await prisma.payment.count({
      where: {
        paymentDate: {
          gte: startOfDay,
          lt: startOfNextDay,
        },
        status: PaymentStatus.SCHEDULED,
      },
    });

    return scheduledPaymentsReadyToPayCount;
  }

  async scheduledPaymentsReadyToPay(): Promise<Payment[]> {
    const timeZone = "America/Caracas";
    const startOfDay = moment().tz(timeZone).startOf("day").toDate();
    const startOfNextDay = moment()
      .tz(timeZone)
      .startOf("day")
      .add(1, "day")
      .toDate();
    return prisma.payment.findMany({
      where: {
        paymentDate: { gte: startOfDay, lt: startOfNextDay },
        status: PaymentStatus.SCHEDULED,
      },
      include: {
        user: true,
      },
    });
  }

  async paymentsPendingTwoDaysAgo(): Promise<number> {
    const timeZone = "America/Caracas";

    const startOfTwoDaysAgoObject = moment().subtract(2, "days").startOf("day");
    const startOfNextDayObject = moment().subtract(1, "day").startOf("day");

    const startOfTwoDaysAgo = startOfTwoDaysAgoObject.tz(timeZone).toDate();
    const startOfNextDay = startOfNextDayObject.tz(timeZone).toDate();

    const pendingPaymentsCount = await prisma.payment.count({
      where: {
        paymentDate: {
          gte: startOfTwoDaysAgo,
          lt: startOfNextDay,
        },
        status: PaymentStatus.PENDING,
      },
    });

    return pendingPaymentsCount;
  }

  async paymentsPendingUntilToday(): Promise<Payment[]> {
    const timeZone = "America/Caracas";

    const startOfNextDay = moment()
      .tz(timeZone)
      .startOf("day")
      .add(1, "day")
      .toDate();

    return prisma.payment.findMany({
      where: {
        paymentDate: { lt: startOfNextDay },
        status: PaymentStatus.PENDING,
      },
    });
  }

  async paymentsPendingUntilTodayCount(): Promise<number> {
    const timeZone = "America/Caracas";

    const startOfNextDay = moment()
      .tz(timeZone)
      .startOf("day")
      .add(1, "day")
      .toDate();

    return prisma.payment.count({
      where: {
        paymentDate: { lt: startOfNextDay },
        status: PaymentStatus.PENDING,
      },
    });
  }

  async paymentsPendingForToday(): Promise<Payment[]> {
    const timeZone = "America/Caracas";
    const startOfDay = moment().tz(timeZone).startOf("day").toDate();
    const startOfNextDay = moment()
      .tz(timeZone)
      .startOf("day")
      .add(1, "day")
      .toDate();
    return prisma.payment.findMany({
      where: {
        paymentDate: { gte: startOfDay, lt: startOfNextDay },
        status: PaymentStatus.PENDING,
      },
    });
  }

  async paymentsPendingTwoDaysAgoInPassDueCount(): Promise<number> {
    const timeZone = "America/Caracas";

    const startOfTwoDaysAgoObject = moment().subtract(2, "days").startOf("day");
    const startOfNextDayObject = moment().subtract(1, "day").startOf("day");

    const startOfTwoDaysAgo = startOfTwoDaysAgoObject.tz(timeZone).toDate();
    const startOfNextDay = startOfNextDayObject.tz(timeZone).toDate();

    const pendingPaymentsCount = await prisma.payment.count({
      where: {
        paymentDate: {
          gte: startOfTwoDaysAgo,
          lt: startOfNextDay,
        },
        status: PaymentStatus.PASS_DUE,
      },
    });

    return pendingPaymentsCount;
  }

  async paymentsPendingTwoDaysAgoInPassDue(): Promise<Payment[]> {
    const timeZone = "America/Caracas";
    const startOfTwoDaysAgoObject = moment().subtract(2, "days").startOf("day");
    const startOfNextDayObject = moment().subtract(1, "day").startOf("day");

    const startOfTwoDaysAgo = startOfTwoDaysAgoObject.tz(timeZone).toDate();
    const startOfNextDay = startOfNextDayObject.tz(timeZone).toDate();

    const pendingPayments = await prisma.payment.findMany({
      where: {
        paymentDate: {
          gte: startOfTwoDaysAgo,
          lt: startOfNextDay,
        },
        status: PaymentStatus.PASS_DUE,
      },
      include: {
        user: {
          select: {
            email: true,
            phone: true,
            document: true,
          },
        },
        purchase: {
          include: {
            device: true,
            product: true,
          },
        },
      },
    });

    return pendingPayments;
  }

  async getScheduledPayments(): Promise<
    (Payment & {
      user: { email: string; phone: string | null; document: string | null };
    })[]
  > {
    const timeZone = "America/Caracas";
    const startOfDayObject = moment().startOf("day");
    const startOfNextDayObject = moment().startOf("day").add(1, "day");

    const startOfDay = startOfDayObject.tz(timeZone).toDate();
    const startOfNextDay = startOfNextDayObject.tz(timeZone).toDate();

    return prisma.payment.findMany({
      where: {
        paymentDate: {
          gte: startOfDay,
          lt: startOfNextDay,
        },
        status: PaymentStatus.SCHEDULED,
      },
      include: {
        user: {
          select: {
            email: true,
            phone: true,
            document: true,
          },
        },
        purchase: {
          include: {
            device: true,
            product: true,
          },
        },
      },
    });
  }

  async getPendingPaymentsFromOneDayAgo(): Promise<Payment[]> {
    const timeZone = "America/Caracas";

    const startOfDayOneDayAgoObject = moment()
      .startOf("day")
      .subtract(1, "days");
    const startOfNextDayOneDayAgoObject = moment().startOf("day");

    const startOfDayOneDayAgo = startOfDayOneDayAgoObject.tz(timeZone).toDate();
    const startOfNextDayOneDayAgo = startOfNextDayOneDayAgoObject
      .tz(timeZone)
      .toDate();

    const paymentsOneDayAgoCount = await prisma.payment.findMany({
      where: {
        paymentDate: {
          gte: startOfDayOneDayAgo,
          lt: startOfNextDayOneDayAgo,
        },
        status: PaymentStatus.PENDING,
      },
    });

    return paymentsOneDayAgoCount;
  }

  async getOverduePayments(): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: {
        status: PaymentStatus.PASS_DUE,
      },
    });
  }

  async bulkUpdatePayments(
    paymentIds: number[],
    data: Partial<Payment>
  ): Promise<any> {
    return prisma.payment.updateMany({
      where: {
        id: {
          in: paymentIds,
        },
      },
      data,
    });
  }

  async createMobilePayment(
    data: Omit<MobilePayment, "id" | "createdAt" | "updatedAt">
  ): Promise<MobilePayment> {
    return prisma.mobilePayment.create({
      data,
    });
  }

  async updateMobilePayment(
    paymentId: number,
    data: Partial<MobilePayment>
  ): Promise<MobilePayment> {
    // Find the associated MobilePayment ID using the paymentId
    const paymentMobilePayment = await prisma.paymentMobilePayment.findFirst({
      where: { paymentId },
      select: { mobilePaymentId: true },
    });

    if (!paymentMobilePayment) {
      throw new Error(`No MobilePayment found for payment ID: ${paymentId}`);
    }

    // Update the MobilePayment
    return prisma.mobilePayment.update({
      where: { id: paymentMobilePayment.mobilePaymentId },
      data,
    });
  }

  async deleteMobilePayment(paymentId: number): Promise<MobilePayment | null> {
    // Find the associated MobilePayment ID using the paymentId
    const paymentMobilePayment = await prisma.paymentMobilePayment.findFirst({
      where: { paymentId },
      select: { mobilePaymentId: true },
    });

    if (!paymentMobilePayment) {
      throw new Error(`No MobilePayment found for payment ID: ${paymentId}`);
    }

    // Delete all references in the PaymentMobilePayment join table
    await prisma.paymentMobilePayment.deleteMany({
      where: { mobilePaymentId: paymentMobilePayment.mobilePaymentId },
    });

    // Delete the MobilePayment
    return prisma.mobilePayment.delete({
      where: { id: paymentMobilePayment.mobilePaymentId },
    });
  }

  async getPaymentsByPurchaseId(purchaseId: number): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: { purchaseId },
      orderBy: { paymentDate: "asc" },
    });
  }
  async createPayment(
    tx: Prisma.TransactionClient,
    data: any
  ): Promise<Payment> {
    return tx.payment.create({
      data: {
        amount: data.amount,
        status: data.status,
        paymentDate: data.paymentDate,
        method: data.method,
        paidAt: data.paidAt ? data.paidAt : null,
        hasPartialPayments: data.hasPartialPayments ?? false,
        tenant: {
          connect: {
            id: data.tenantId, // Ensure this ID exists in the Tenant table
          },
        },
        user: {
          connect: {
            id: data.userId, // Ensure this ID exists in the User table
          },
        },
        purchase: {
          connect: {
            id: data.purchaseId,
          },
        },
        ...(data.paymentReferenceId && {
          paymentReference: {
            connect: {
              id: data.paymentReferenceId,
            },
          },
        }),
        ...(data.updatedById && {
          updatedBy: {
            connect: {
              id: data.updatedById,
            },
          },
        }),
        ...(data.branchId && {
          branch: {
            connect: {
              id: data.branchId,
            },
          },
        }),
      },
    });
  }

  async updatePayment(
    id: number,
    data: Partial<Payment>
  ): Promise<Payment | null> {
    return prisma.payment.update({ where: { id }, data });
  }

  async registerPayment(
    tx: Prisma.TransactionClient,
    id: number,
    data: {
      status?: PaymentStatus;
      paidAt?: Date;
      updatedById?: number;
      paymentReferenceId?: number;
    }
  ): Promise<Payment | null> {
    return tx.payment.update({
      where: { id },
      data,
    });
  }

  async deletePayment(id: number): Promise<Payment | null> {
    return prisma.payment.delete({ where: { id } });
  }

  async getPendingPaymentByUserId(userId: number): Promise<Payment | null> {
    return prisma.payment.findFirst({
      where: {
        userId,
        status: PaymentStatus.PENDING,
      },
    });
  }

  async getOverduePaymentByUserId(userId: number): Promise<Payment | null> {
    return prisma.payment.findFirst({
      where: {
        userId,
        status: PaymentStatus.PASS_DUE,
      },
    });
  }

  async calculateTotalReceivableByTenant(tenantId: number | null): Promise<Decimal> {
    const whereClause: any = {
      status: {
        not: PaymentStatus.COMPLETED,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    const payments = await prisma.payment.aggregate({
      where: whereClause,
      _sum: {
        amount: true,
      },
    });
    return payments._sum.amount || new Decimal(0);
  }

  async calculateTotalCollectedByTenant(tenantId: number | null): Promise<Decimal> {
    const whereClause: any = {
      status: PaymentStatus.COMPLETED,
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    const result = await prisma.payment.aggregate({
      where: whereClause,
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  async countCompletedPaymentsByTenant(tenantId: number | null): Promise<number> {
    const whereClause: any = {
      status: PaymentStatus.COMPLETED,
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    return prisma.payment.count({
      where: whereClause,
    });
  }

  async countPendingPaymentsByTenant(tenantId: number | null): Promise<number> {
    const whereClause: any = {
      status: {
        not: PaymentStatus.COMPLETED,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    return prisma.payment.count({
      where: whereClause,
    });
  }

  async notOverduePaymentsByTenant(tenantId: number | null): Promise<number> {
    const whereClause: any = {
      status: { not: PaymentStatus.PASS_DUE },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    return prisma.payment.count({
      where: whereClause,
    });
  }

  async calculateTotalCollectedInDateRange(
    tenantId: number | null,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const whereClause: any = {
      status: PaymentStatus.COMPLETED,
      paidAt: {
        gte: startDate,
        lte: endDate,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    const result = await prisma.payment.aggregate({
      where: whereClause,
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  async calculateTotalReceivableInDateRange(
    tenantId: number | null,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const whereClause: any = {
      status: {
        not: PaymentStatus.COMPLETED,
      },
      paymentDate: {
        // Usar paymentDate para los pendientes de cobro
        gte: startDate,
        lte: endDate,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    const result = await prisma.payment.aggregate({
      where: whereClause,
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  async countCompletedPaymentsInDateRange(
    tenantId: number | null,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const whereClause: any = {
      status: PaymentStatus.COMPLETED,
      paidAt: {
        gte: startDate,
        lte: endDate,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    return prisma.payment.count({
      where: whereClause,
    });
  }

  async countPendingPaymentsInDateRange(
    tenantId: number | null,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const whereClause: any = {
      status: {
        not: PaymentStatus.COMPLETED,
      },
      paymentDate: {
        gte: startDate,
        lte: endDate,
      },
    };
    if (tenantId !== null && tenantId !== undefined) {
      whereClause.tenantId = tenantId;
    }
    return prisma.payment.count({
      where: whereClause,
    });
  }

  async getPaymentsDueInDays(daysFromNow: number): Promise<Payment[]> {
    const targetDate = moment().tz("America/Caracas").add(daysFromNow, "days");
    const startOfDay = targetDate.startOf("day").toDate();
    const endOfDay = targetDate.endOf("day").toDate();

    return prisma.payment.findMany({
      where: {
        status: {
          in: [PaymentStatus.PENDING, PaymentStatus.SCHEDULED],
        },
        paymentDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        purchase: true,
        user: true,
      },
    });
  }

  /**
   * Devuelve un bloque (chunk) de pagos ordenados por id asc.
   * Si se provee cursorId, traerá los registros con id > cursorId.
   */
  async getPaymentsChunk(
    {
      filters,
      tenantId,
      cursorId,
      take,
    }: {
      filters: any;
      tenantId: number | null;
      cursorId?: number;
      take: number;
    }
  ) {
    return prisma.payment.findMany({
      where: {
        ...filters,
        tenantId: tenantId || undefined,
        id: cursorId ? { gt: cursorId } : undefined,
      },
      include: paymentIncludeForExport,
      orderBy: { id: "asc" },
      take,
    });
  }
}
