import moment from "moment-timezone";
import { PaymentMethod, Prisma } from "@prisma/client";
import { Payment, PaymentStatus, MobilePayment } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import prisma from "../../prisma/client";

const paymentOrderSelect = {
  id: true,
  type: true,
  status: true,
  referencia: true,
  control: true,
  amount: true,
  paymentUrl: true,
  createdAt: true,
  updatedAt: true,
};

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
  paymentOrder: {
    select: {
      id: true,
      type: true,
      status: true,
      referencia: true,
      control: true,
      amount: true,
      paymentUrl: true,
      createdAt: true,
      updatedAt: true,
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

export class PaymentRepository {
  static async deletePaymentsForPurchase(purchaseId: number): Promise<void> {
    await prisma.payment.deleteMany({
      where: { purchaseId },
    });
  }

  static async getAllPayments(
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
          paymentOrder: {
            select: paymentOrderSelect,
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

  static async getAllPaymentsWithoutPagination(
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
  static async getSummaryPayments(filters?: any, tenantId?: number | null) {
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

  static async updatePayments(paymentIds: number[], data: any) {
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

  static async countPayments(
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

  static async getPaymentsByIds(ids: number[]): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      include: {
        paymentOrder: {
          select: {
            id: true,
            type: true,
            status: true,
            referencia: true,
            control: true,
            amount: true,
            paymentUrl: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });
  }

  static async findLockablePurchases(): Promise<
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

  static async findLockablePurchasesUnregistered(): Promise<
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

  static async sumPaymentAmounts(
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

  static async getUserPendingPayments(userId: number): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: {
        userId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
      },
    });
  }

  static async deletePaymentById(id: number): Promise<Payment | null> {
    return prisma.payment.delete({ where: { id } });
  }

  static async getPaymentById(id: number): Promise<Payment | null> {
    return prisma.payment.findUnique({
      where: { id },
      include: {
        paymentOrder: {
          select: {
            id: true,
            type: true,
            status: true,
            referencia: true,
            control: true,
            amount: true,
            paymentUrl: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });
  }

  static async getPaymentsByUserId(userId: number): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: { userId },
      include: {
        paymentOrder: {
          select: {
            id: true,
            type: true,
            status: true,
            referencia: true,
            control: true,
            amount: true,
            paymentUrl: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });
  }

  static async getPendingPayments(): Promise<Payment[]> {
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

  static async getPendingConfirmationPayments(): Promise<Payment[]> {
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
        paymentOrder: {
          select: {
            id: true,
            type: true,
            status: true,
            referencia: true,
            control: true,
            amount: true,
            paymentUrl: true,
            createdAt: true,
            updatedAt: true,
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

  static async scheduledPaymentsReadyToPayCount(): Promise<number> {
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

  static async scheduledPaymentsReadyToPay(): Promise<Payment[]> {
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

  static async paymentsPendingTwoDaysAgo(): Promise<number> {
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

  static async paymentsPendingUntilToday(): Promise<Payment[]> {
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

  static async paymentsPendingUntilTodayCount(): Promise<number> {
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

  static async paymentsPendingForToday(): Promise<Payment[]> {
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

  static async paymentsPendingTwoDaysAgoInPassDueCount(): Promise<number> {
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

  static async paymentsPendingTwoDaysAgoInPassDue(): Promise<Payment[]> {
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

  static async getScheduledPayments(): Promise<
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

  static async getPendingPaymentsFromOneDayAgo(): Promise<Payment[]> {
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

  static async getOverduePayments(): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: {
        status: PaymentStatus.PASS_DUE,
      },
    });
  }

  static async bulkUpdatePayments(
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

  static async createMobilePayment(
    data: Omit<MobilePayment, "id" | "createdAt" | "updatedAt">
  ): Promise<MobilePayment> {
    return prisma.mobilePayment.create({
      data,
    });
  }

  static async updateMobilePayment(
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

  static async deleteMobilePayment(
    paymentId: number
  ): Promise<MobilePayment | null> {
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

  static async getPaymentsByPurchaseId(purchaseId: number): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: { purchaseId },
      include: {
        paymentOrder: {
          select: {
            id: true,
            type: true,
            status: true,
            referencia: true,
            control: true,
            amount: true,
            paymentUrl: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
      orderBy: { paymentDate: "asc" },
    });
  }
  static async createPayment(data: any): Promise<Payment> {
    return prisma.payment.create({
      data: {
        amount: data.amount,
        status: data.status,
        paymentDate: data.paymentDate,
        method: PaymentMethod.NOT_SELECTED,
        isInitialPayment: data.isInitialPayment ?? false,
        ...(data.tenantId && {
          tenant: {
            connect: {
              id: data.tenantId, // Ensure this ID exists in the Tenant table
            },
          },
        }),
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
      },
    });
  }

  static async updatePayment(
    id: number,
    data: Partial<Payment>
  ): Promise<Payment | null> {
    return prisma.payment.update({ where: { id }, data });
  }

  static async registerPayment(
    tx: Prisma.TransactionClient,
    id: number,
    data: {
      status?: PaymentStatus;
      paidAt?: Date;
      updatedById?: number;
      paymentReferenceId?: number;
      paymentOrderId?: number;
    }
  ): Promise<Payment | null> {
    const updated = await tx.payment.update({
      where: { id },
      data,
    });
    console.log(
      `[PAYMENT_REPOSITORY] Payment ${id} updated with status: ${updated.status}`
    );
    return updated;
  }

  static async deletePayment(id: number): Promise<Payment | null> {
    return prisma.payment.delete({ where: { id } });
  }

  static async getPendingPaymentByUserId(
    userId: number
  ): Promise<Payment | null> {
    return prisma.payment.findFirst({
      where: {
        userId,
        status: PaymentStatus.PENDING,
      },
    });
  }

  static async getOverduePaymentByUserId(
    userId: number
  ): Promise<Payment | null> {
    return prisma.payment.findFirst({
      where: {
        userId,
        status: PaymentStatus.PASS_DUE,
      },
    });
  }

  /**
   * Get all payments with PASS_DUE status for a specific user
   * @param userId - User ID
   * @returns Array of payments with PASS_DUE status
   */
  static async getPassDuePaymentsByUserId(userId: number): Promise<Payment[]> {
    return prisma.payment.findMany({
      where: {
        userId,
        status: PaymentStatus.PASS_DUE,
      },
      include: {
        purchase: {
          select: {
            id: true,
            invoiceNumber: true,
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
          },
        },
      },
      orderBy: {
        paymentDate: "asc",
      },
    });
  }

  /**
   * Calculate total outstanding balance for a user
   * Sum of all payments that are not completed (PENDING, SCHEDULED, PENDING_CONFIRMATION, PASS_DUE)
   */
  static async calculateOutstandingBalanceByUserId(
    userId: number
  ): Promise<Decimal> {
    const result = await prisma.payment.aggregate({
      where: {
        userId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
      },
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  /**
   * Get the next payment for a user (closest payment date that is not completed)
   * Returns the payment with the earliest paymentDate that is not COMPLETED
   */
  static async getNextPaymentByUserId(userId: number): Promise<Payment | null> {
    return prisma.payment.findFirst({
      where: {
        userId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
      },
      orderBy: {
        paymentDate: "asc",
      },
      include: {
        purchase: {
          select: {
            id: true,
            totalAmount: true,
            status: true,
          },
        },
      },
    });
  }

  static async calculateTotalReceivableByTenant(
    tenantId: number
  ): Promise<Decimal> {
    const payments = await prisma.payment.aggregate({
      where: {
        tenantId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
      },
      _sum: {
        amount: true,
      },
    });
    return payments._sum.amount || new Decimal(0);
  }

  static async calculateTotalCollectedByTenant(
    tenantId: number
  ): Promise<Decimal> {
    const result = await prisma.payment.aggregate({
      where: {
        tenantId,
        status: PaymentStatus.COMPLETED,
      },
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  static async countCompletedPaymentsByTenant(
    tenantId: number
  ): Promise<number> {
    return prisma.payment.count({
      where: {
        tenantId,
        status: PaymentStatus.COMPLETED,
      },
    });
  }

  static async countPendingPaymentsByTenant(tenantId: number): Promise<number> {
    return prisma.payment.count({
      where: {
        tenantId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
      },
    });
  }

  static async notOverduePaymentsByTenant(tenantId: number): Promise<number> {
    return prisma.payment.count({
      where: {
        tenantId,
        status: { not: PaymentStatus.PASS_DUE },
      },
    });
  }

  static async calculateTotalCollectedInDateRange(
    tenantId: number,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const result = await prisma.payment.aggregate({
      where: {
        tenantId,
        status: PaymentStatus.COMPLETED,
        paidAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  static async calculateTotalReceivableInDateRange(
    tenantId: number,
    startDate: Date,
    endDate: Date
  ): Promise<Decimal> {
    const result = await prisma.payment.aggregate({
      where: {
        tenantId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
        paymentDate: {
          // Usar paymentDate para los pendientes de cobro
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    });
    return result._sum.amount || new Decimal(0);
  }

  static async countCompletedPaymentsInDateRange(
    tenantId: number,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    return prisma.payment.count({
      where: {
        tenantId,
        status: PaymentStatus.COMPLETED,
        paidAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });
  }

  static async countPendingPaymentsInDateRange(
    tenantId: number,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    return prisma.payment.count({
      where: {
        tenantId,
        status: {
          not: PaymentStatus.COMPLETED,
        },
        paymentDate: {
          gte: startDate,
          lte: endDate,
        },
      },
    });
  }

  static async getPaymentsDueInDays(daysFromNow: number): Promise<Payment[]> {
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
  static async getPaymentsChunk({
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
