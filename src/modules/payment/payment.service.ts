import {
  MobilePaymentStatus,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  User,
  DeviceRegisteredStatus,
  FinancingType,
  Purchase,
  PaymentOrderType,
  PaymentOrderStatus,
} from "@prisma/client";
import { PaymentRepository } from "./payment.repository";
import { paymentMapper } from "@response/PaymentMapper";
import { PurchaseRepository } from "../purchase/purchase.repository";
import { PurchaseStatus } from "@prisma/client";
import { ExchangeRateService } from "../exchangeRate/exchangeRate.service";
import { PaginationRequest } from "@requests/pagination-request";
import { PaginationResponseMapper } from "@response/PaginationMapper";
import { paymentExportMapper } from "@response/PaymentExportMapper";
import { TenantService } from "../tenant/tenant.service";
import { NotificationService } from "../notification/notification.service";
import { RegisteredDeviceService } from "../registeredDevice/registeredDevice.service";
import { PaymentReferenceRepository } from "../paymentReference/paymentReference.repository";
import prisma from "../../prisma/client";
import { FinancingService } from "../financing/financing.service";
import moment from "moment";
import { Decimal } from "@prisma/client/runtime/library";

export class PaymentService {
  public static async createScheduledPayment({
    purchaseId,
    userId,
    amount,
    paymentDate,
    isPaid,
    isInitialPayment,
    tenantId,
  }: {
    purchaseId: number;
    userId: number;
    amount: number;
    paymentDate: Date;
    isPaid: boolean;
    isInitialPayment: boolean;
    tenantId?: number;
  }): Promise<any> {
    try {
      const roundedAmount = amount;
      const payment = await PaymentRepository.createPayment({
        purchaseId,
        userId,
        status: PaymentStatus.SCHEDULED,
        amount: roundedAmount as any,
        paymentDate,
        method: PaymentMethod.NOT_SELECTED,
        isInitialPayment,
        tenantId,
      });
      return payment;
    } catch (error) {
      console.log("Error en createPayment", error);
      throw new Error("An error occurred while creating the payment");
    }
  }

  public static async createPaymentsForPurchaseByFinancingType(
    purchase: Purchase,
    financingType: FinancingType
  ): Promise<any> {
    try {
      // remove previous payments for the purchase
      await this.deletePaymentsForPurchase(purchase.id);

      const financing: any = await FinancingService.getFinancingOptionsForPrice(
        {
          price: purchase.totalAmount.toNumber(),
          financingId: financingType.id,
        }
      );

      console.log("financing", financing);
      const paymentDetails = financing?.payment_details as any[];

      const initialPaymentAmount = financing?.initialPayment;

      for (const paymentDetail of paymentDetails) {
        const date = moment(paymentDetail.date)
          .tz("America/Caracas")
          .startOf("day")
          .toDate();
        const amount = paymentDetail.amount;
        await this.createScheduledPayment({
          purchaseId: purchase.id,
          userId: purchase.userId,
          amount: Number(amount),
          paymentDate: date,
          isPaid: false,
          isInitialPayment: initialPaymentAmount === Number(amount),
          tenantId: purchase.tenantId || undefined,
        });
      }
    } catch (error) {
      console.log("Error en createPaymentsForFinancingType", error);
      throw new Error(
        "An error occurred while creating the payments for financing type"
      );
    }
  }

  private static async deletePaymentsForPurchase(
    purchaseId: number
  ): Promise<void> {
    try {
      return await PaymentRepository.deletePaymentsForPurchase(purchaseId);
    } catch (error) {
      console.log("Error en deletePaymentsForPurchase", error);
      throw new Error(
        "An error occurred while deleting the payments for the purchase"
      );
    }
  }

  // static async createPurchase(data: any): Promise<Purchase> {
  //   return await prisma.$transaction(
  //     async (tx: Prisma.TransactionClient) => {
  //       const financing: any =
  //         await FinancingService.getFinancingOptionsForDevice({
  //           devicePriceId: data.devicePriceId,
  //           financingId: data.financingTypeId,
  //         });

  //       const isPurchaseFullPaid = financing?.payAllAtOnce;

  //       const paymentDetails = financing?.payment_details as any[];

  //       const totalPurchaseAmount = paymentDetails.reduce(
  //         (acc, paymentDetail) => acc + paymentDetail.amount,
  //         0
  //       );

  //       for (const [index, paymentDetail] of paymentDetails.entries()) {
  //         const date = moment(paymentDetail.date)
  //           .tz("America/Caracas")
  //           .startOf("day")
  //           .toDate();

  //         const matchedSelectedPayment = selectedPayments?.find((sp: any) => {
  //           const normalizedSpDate = sp.date;
  //           return (
  //             sp.amount === paymentDetail.amount &&
  //             normalizedSpDate === paymentDetail.date
  //           );
  //         });

  //         if (matchedSelectedPayment) {
  //           console.log("matchedSelectedPayment", matchedSelectedPayment);
  //           const parsedPaymentData = Object.entries(
  //             matchedSelectedPayment.paymentDetails
  //           ).map(([key, value]) => ({
  //             field: key,
  //             value: String(value),
  //           }));

  //           if (matchedSelectedPayment.is_partial_payment) {
  //             const partialPaymentAmount = Number(
  //               matchedSelectedPayment.partialPaymentAmount
  //             );
  //             const scheduledPaymentAmount =
  //               Number(paymentDetail.amount) - Number(partialPaymentAmount);
  //             const isPaidComplete = scheduledPaymentAmount <= 0;
  //             if (isPaidComplete) {
  //               const payment = await PaymentService.createCompletedPayment(
  //                 tx,
  //                 {
  //                   purchaseId: purchase.id,
  //                   tenantId: data.tenantId,
  //                   userId: data.customerId,
  //                   amount: paymentDetail.amount,
  //                   paymentDate: date,
  //                   paidAt: new Date(),
  //                   isPaid: true,
  //                   paymentReferenceId: paymentReference.id,
  //                   branchId: data.branchId ?? null,
  //                 }
  //               );
  //             } else {
  //               const scheduledPayment =
  //                 await PaymentService.createScheduledPayment(tx, {
  //                   purchaseId: purchase.id,
  //                   tenantId: data.tenantId,
  //                   userId: data.customerId,
  //                   amount: scheduledPaymentAmount,
  //                   paymentDate: date,
  //                   hasPartialPayments: true,
  //                   isPaid: false,
  //                   branchId: data.branchId ?? null,
  //                 });
  //               await tx.partialPayment.create({
  //                 data: {
  //                   purchaseId: purchase.id,
  //                   tenantId: data.tenantId,
  //                   userId: data.customerId,
  //                   paymentId: scheduledPayment.id,
  //                   amount: matchedSelectedPayment.partialPaymentAmount,
  //                   paymentDate: date,
  //                   paymentMethodTenantId:
  //                     matchedSelectedPayment.paymentMethodId,
  //                   paymentReferenceId: paymentReference.id,
  //                 },
  //               });
  //             }
  //           } else {
  //             const payment = await PaymentService.createCompletedPayment(tx, {
  //               purchaseId: purchase.id,
  //               tenantId: data.tenantId,
  //               userId: data.customerId,
  //               amount: paymentDetail.amount,
  //               paymentDate: date,
  //               paidAt: new Date(),
  //               isPaid: false,
  //               paymentReferenceId: paymentReference.id,
  //               branchId: data.branchId ?? null,
  //             });
  //             console.log("payment created", payment);
  //           }
  //         } else {
  //           await PaymentService.createScheduledPayment(tx, {
  //             purchaseId: purchase.id,
  //             tenantId: data.tenantId,
  //             userId: data.customerId,
  //             amount: paymentDetail.amount,
  //             paymentDate: date,
  //             isPaid: false,
  //             branchId: data.branchId ?? null,
  //           });
  //         }
  //       }

  //       return purchase;
  //     },
  //     {
  //       timeout: 15000, // 15 seconds
  //     }
  //   );
  // }

  public static async updatePaymentsReferenceId(
    paymentIds: number[],
    referenceId: number
  ) {
    try {
      const validatedPaymentIds =
        await this.validateConsecutivePayments(paymentIds);

      const updatedPayments = await PaymentRepository.updatePayments(
        validatedPaymentIds,
        {
          status: PaymentStatus.PENDING_CONFIRMATION,
          paymentReferenceId: referenceId,
        }
      );
      return updatedPayments;
    } catch (error) {
      throw new Error(
        "An error occurred while updating the payments referenceId"
      );
    }
  }

  private static async validateConsecutivePayments(
    paymentIds: number[]
  ): Promise<number[]> {
    if (paymentIds.length === 0) return paymentIds;

    const paymentsToUpdate =
      await PaymentRepository.getPaymentsByIds(paymentIds);
    if (paymentsToUpdate.length === 0) {
      throw new Error("No payments found");
    }

    const purchaseId = paymentsToUpdate[0].purchaseId;
    const allPayments =
      await PaymentRepository.getPaymentsByPurchaseId(purchaseId);

    const sortedPayments = allPayments.sort(
      (a, b) =>
        new Date(a.paymentDate).getTime() - new Date(b.paymentDate).getTime()
    );

    const firstPendingPayment = sortedPayments.find(
      (p) =>
        p.status === PaymentStatus.PASS_DUE ||
        p.status === PaymentStatus.PENDING
    );

    if (firstPendingPayment) {
      const firstPendingIndex = sortedPayments.findIndex(
        (p) => p.id === firstPendingPayment.id
      );
      const updatedPaymentIds = [];

      for (
        let i = firstPendingIndex;
        i < firstPendingIndex + paymentIds.length;
        i++
      ) {
        if (i < sortedPayments.length) {
          updatedPaymentIds.push(sortedPayments[i].id);
        }
      }

      return updatedPaymentIds;
    }

    return paymentIds;
  }

  public static async createCompletedPayment({
    purchaseId,
    userId,
    amount,
    paymentDate,
    isInitialPayment,
  }: {
    purchaseId: number;
    userId: number;
    amount: number;
    paymentDate: Date;
    isPaid: boolean;
    isInitialPayment: boolean;
  }): Promise<any> {
    try {
      const payment = await PaymentRepository.createPayment({
        purchaseId,
        userId,
        status: PaymentStatus.COMPLETED,
        amount,
        paymentDate,
        method: PaymentMethod.NOT_SELECTED,
        isInitialPayment,
      });
      return payment;
    } catch (error) {
      console.log("Error en createPayment", error);
      throw new Error("An error occurred while creating the payment");
    }
  }

  public static async deletePaymentById(paymentId: number): Promise<any> {
    try {
      const payment = await PaymentRepository.deletePaymentById(paymentId);
      return payment;
    } catch (error) {
      console.error("Error deleting payment by ID", error);
      throw new Error("An error occurred while deleting the payment");
    }
  }

  public static async getTotalAmountBs(paymentIds: number[]): Promise<number> {
    try {
      const payments = await PaymentRepository.getPaymentsByIds(paymentIds);
      const totalPaymentAmounts = payments.map((payment) => payment.amount);
      const totalAmountUsd = totalPaymentAmounts.reduce(
        (total, amount) => total + Number(amount),
        0
      );

      if (payments.length === 0) {
        throw new Error("No payments found");
      }

      const customerId = payments[0].userId;

      const tenant = await TenantService.getTenantByUserId(customerId);

      if (!tenant) {
        throw new Error("Tenant not found");
      }

      const exchangeRate = await ExchangeRateService.getExchangeRate();

      if (!exchangeRate) {
        throw new Error("Exchange rate not found");
      }
      const rate = 0 || Number(exchangeRate.rate);
      const totalAmountBs = totalAmountUsd * rate;
      return totalAmountBs;
    } catch (error) {
      console.error("Error in getTotalAmountBs", error);
      throw new Error("An error occurred while retrieving the total amount");
    }
  }

  public static async bulkUpdatePayments({
    paymentIds,
    status,
    method,
  }: {
    paymentIds: number[];
    status: PaymentStatus;
    method: PaymentMethod;
  }): Promise<any> {
    try {
      const updatedPayments = await PaymentRepository.bulkUpdatePayments(
        paymentIds,
        {
          status,
          method,
        }
      );
      return updatedPayments;
    } catch (error) {
      console.error("Error in bulkUpdatePayments", error);
      throw new Error("An error occurred while bulk updating the payments");
    }
  }

  public static async getAllPayments(
    {
      page,
      pageSize,
      username,
      status,
      paymentDateFrom,
      paymentDateTo,
      paymentMethodId,
      storeId,
      isRegistrationDate,
    }: any,
    tenantId: number | null,
    branchId?: number
  ): Promise<any> {
    try {
      const pagination = new PaginationRequest(page, pageSize);

      const filters: any = {};

      if (username) {
        filters.user = {
          OR: [
            { email: { contains: username, mode: "insensitive" } },
            { document: { contains: username, mode: "insensitive" } },
          ],
        };
      }

      if (status) {
        filters.status = status;
      }

      if (isRegistrationDate) {
        if (paymentDateFrom && paymentDateTo) {
          filters.paidAt = {
            gte: new Date(paymentDateFrom + "T00:00:00.000Z"),
            lte: new Date(paymentDateTo + "T23:59:59.999Z"),
          };
        } else if (paymentDateFrom) {
          filters.paidAt = {
            gte: new Date(paymentDateFrom + "T00:00:00.000Z"),
          };
        } else if (paymentDateTo) {
          filters.paidAt = {
            lte: new Date(paymentDateTo + "T23:59:59.999Z"),
          };
        }
      } else {
        if (paymentDateFrom && paymentDateTo) {
          filters.paymentDate = {
            gte: new Date(paymentDateFrom + "T00:00:00.000Z"),
            lte: new Date(paymentDateTo + "T23:59:59.999Z"),
          };
        } else if (paymentDateFrom) {
          filters.paymentDate = {
            gte: new Date(paymentDateFrom + "T00:00:00.000Z"),
          };
        } else if (paymentDateTo) {
          filters.paymentDate = {
            lte: new Date(paymentDateTo + "T23:59:59.999Z"),
          };
        }
      }
      if (paymentMethodId) {
        filters.paymentReference = {
          paymentMethodTenantId: paymentMethodId,
        };
      }

      if (branchId !== undefined && branchId !== null) {
        filters.branchId = branchId;
      }

      if (storeId) {
        filters.purchase = {
          storeId: storeId,
        };
      }

      const total = await PaymentRepository.countPayments(filters, tenantId);
      const data = await PaymentRepository.getAllPayments(
        pagination.skip,
        pagination.take,
        filters,
        tenantId
      );

      const summaryPayments = await PaymentRepository.getSummaryPayments(
        filters,
        tenantId
      );

      return PaginationResponseMapper.map(
        data,
        pagination.page,
        pagination.pageSize,
        total,
        Math.ceil(total / pagination.pageSize),
        summaryPayments
      );
    } catch (error) {
      console.error("Error retrieving all payments:", error);
      throw new Error("An error occurred while retrieving the payments.");
    }
  }

  public static async getAllPaymentsForExport(
    {
      username,
      status,
      paymentDateFrom,
      paymentDateTo,
      paymentMethodId,
      storeId,
      isRegistrationDate,
    }: any,
    tenantId: number | null,
    branchId?: number
  ): Promise<any> {
    try {
      const filters: any = {};

      if (username) {
        filters.user = {
          OR: [
            { email: { contains: username, mode: "insensitive" } },
            { document: { contains: username, mode: "insensitive" } },
          ],
        };
      }

      if (status) {
        filters.status = status;
      }

      if (paymentDateFrom && paymentDateTo) {
        if (isRegistrationDate) {
          filters.paidAt = {
            gte: new Date(paymentDateFrom + "T00:00:00.000Z"),
            lte: new Date(paymentDateTo + "T23:59:59.999Z"),
          };
        } else {
          filters.paymentDate = {
            gte: new Date(paymentDateFrom + "T00:00:00.000Z"),
            lte: new Date(paymentDateTo + "T23:59:59.999Z"),
          };
        }
      }

      if (paymentMethodId) {
        filters.paymentReference = {
          paymentMethodTenantId: paymentMethodId,
        };
      }

      if (branchId !== undefined && branchId !== null) {
        filters.branchId = branchId;
      }

      if (storeId) {
        filters.purchase = {
          storeId: storeId,
        };
      }

      const CHUNK_SIZE = 1000;
      const MAX_ROWS = 50_000;

      const totalRows = await PaymentRepository.countPayments(
        filters,
        tenantId
      );
      if (totalRows > MAX_ROWS) {
        console.log(
          "El reporte excede el límite de 50 000 filas. Es necesario refinar los filtros."
        );
        throw new Error("MAX_ROWS_EXCEEDED");
      }

      let cursorId: number | undefined;
      const result: any[] = [];

      while (true) {
        const chunk = await PaymentRepository.getPaymentsChunk({
          filters,
          tenantId,
          cursorId,
          take: CHUNK_SIZE,
        });

        if (!chunk.length) break;

        result.push(...chunk.map(paymentExportMapper));

        cursorId = chunk[chunk.length - 1].id;

        // Corta si ya supera 50k filas
        if (result.length > 50_000) {
          console.log(
            "El reporte excede el límite de 50 000 filas. Es necesario refinar los filtros."
          );
          throw new Error(
            "El reporte excede el límite de 50 000 filas. Refina tus filtros."
          );
        }
      }

      return result;
    } catch (error) {
      console.error("Error retrieving all payments for export:", error);
      throw new Error(
        "An error occurred while retrieving the payments for export."
      );
    }
  }

  public static async getPaymentsByUserId(userId: number): Promise<any> {
    try {
      // get payments by user id
    } catch (error) {
      throw new Error("An error occurred while retrieving the payments");
    }
  }

  public static async getPaymentById(
    paymentId: number
  ): Promise<Payment | null> {
    try {
      return await PaymentRepository.getPaymentById(paymentId);
    } catch (error) {
      console.error("Error getting payment by ID", error);
      throw new Error("An error occurred while retrieving the payment");
    }
  }

  public static async getPaymentsByPurchaseId(
    purchaseId: number
  ): Promise<any> {
    try {
      const payments =
        await PaymentRepository.getPaymentsByPurchaseId(purchaseId);
      return payments;
    } catch (error) {
      console.log("Error en getPaymentsByPurchaseId", error);
      throw new Error("An error occurred while retrieving the payments");
    }
  }

  public static async getPendingConfirmationPayments(): Promise<any[]> {
    try {
      const payments = await PaymentRepository.getPendingConfirmationPayments();
      return payments.map((payment) => paymentMapper(payment));
    } catch (error) {
      console.log("Error en getPendingConfirmationPayments", error);
      throw new Error("An error occurred while retrieving the payments");
    }
  }

  public static async updatePaymentById(
    paymentId: number,
    paymentData: any,
    isByAdmin?: boolean,
    user?: User
  ): Promise<Payment | null> {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      try {
        // Buscar el pago existente por ID
        const existingPayment = await this.getPaymentById(paymentId);
        if (!existingPayment) {
          throw new Error("Payment not found");
        }

        // Handle shouldBlock logic
        const { shouldBlock, ...updateData } = paymentData;
        // Note: Device locking is handled elsewhere, not through notifications

        // Actualizar el pago (without shouldBlock)
        const updatedPayment = await PaymentRepository.updatePayment(
          paymentId,
          updateData
        );

        const payments = await PaymentRepository.getPaymentsByPurchaseId(
          existingPayment.purchaseId
        );
        const passDuePayments = payments.some(
          (payment) => payment.status === PaymentStatus.PASS_DUE
        );

        if (updateData.status === PaymentStatus.COMPLETED && !passDuePayments) {
          const purchase: any = await PurchaseRepository.getPurchaseById(
            existingPayment.purchaseId
          );

          const registeredDevice =
            await RegisteredDeviceService.findRegisteredDeviceByPurchaseId(
              existingPayment.purchaseId
            );

          // Note: Device unlocking is handled elsewhere, not through notifications

          const isAllPaymentsCompleted = purchase.payments.every(
            (payment: Payment) => payment.status === PaymentStatus.COMPLETED
          );

          if (isAllPaymentsCompleted) {
            await PurchaseRepository.updatePurchase(
              existingPayment.purchaseId,
              {
                status: PurchaseStatus.COMPLETED,
              }
            );
            if (registeredDevice) {
              await NotificationService.deprovisionDevice(
                registeredDevice.id,
                "🎉 Pagos completados!",
                "Su dispositivo ha sido desprovisionado, gracias por su compra.",
                isByAdmin,
                user
              );
            }
          }
        }

        return updatedPayment;
      } catch (error) {
        console.log("Error in updatePaymentById", error);
        throw new Error("An error occurred while updating the payment");
      }
    });
  }

  public static async createMobilePayment({
    paymentIds,
    phone,
    bank,
    reference,
    paymentDate,
  }: {
    paymentIds: number[];
    phone: string;
    bank: string;
    reference: string;
    paymentDate: Date;
  }): Promise<any> {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      try {
        // Ensure all paymentIds exist and validate their status
        const payments = await tx.payment.findMany({
          where: { id: { in: paymentIds } },
        });

        if (payments.length !== paymentIds.length) {
          throw new Error("Some payments were not found");
        }

        const customerId = payments[0].userId;

        const tenant = await TenantService.getTenantByUserId(customerId);

        if (!tenant) {
          throw new Error("Tenant not found");
        }
        const amountInBsFromPayments = await this.getTotalAmountBs(paymentIds);
        const exchangeRate = await ExchangeRateService.getExchangeRate();

        // Ensure no payment is already completed
        const hasCompletedPayments = payments.some(
          (payment: any) => payment.status === PaymentStatus.COMPLETED
        );
        if (hasCompletedPayments) {
          throw new Error("One or more payments have already been completed");
        }

        console.log(paymentIds);

        // Create the MobilePayment associated with multiple payments
        const mobilePayment = await tx.mobilePayment.create({
          data: {
            phone,
            bank,
            reference,
            amountInBs: amountInBsFromPayments,
            paymentDate,
            status: MobilePaymentStatus.PENDING,
            exchangeRateBs: exchangeRate?.rate,
            payments: {
              create: paymentIds.map((id) => ({
                payment: { connect: { id } },
              })),
            },
          },
        });

        console.log("Mobile payment created:", mobilePayment);

        // Update the status and method for all associated payments
        await tx.payment.updateMany({
          where: { id: { in: paymentIds } },
          data: {
            method: PaymentMethod.MOBILE_PAYMENT,
            status: PaymentStatus.PENDING_CONFIRMATION,
          },
        });

        return mobilePayment;
      } catch (error: any) {
        console.error("Error creating mobile payment:", error);
        throw new Error("An error occurred while creating the mobile payment.");
      }
    });
  }

  public static async setScheduledPaymentsToPending(): Promise<any> {
    try {
      const scheduledPaymentsCount =
        await PaymentRepository.scheduledPaymentsReadyToPayCount();
      if (scheduledPaymentsCount === 0) {
        return;
      }

      const pendingPayments =
        await PaymentRepository.scheduledPaymentsReadyToPay();
      const scheduledPaymentsIds = pendingPayments.map((payment) => payment.id);

      const updatedPayments = await PaymentRepository.bulkUpdatePayments(
        scheduledPaymentsIds,
        {
          status: PaymentStatus.PENDING,
        }
      );

      const purchaseIds = pendingPayments.map(
        (payment: Payment) => payment.purchaseId
      );
      await NotificationService.sendPaymentDateHasArrived(purchaseIds);
      return updatedPayments.length;
    } catch (error) {
      console.error("An error occurred while updating the payments:", error);
      throw new Error("An error occurred while updating the payments");
    }
  }

  public static async setPendingPaymentsToOverdue(): Promise<any> {
    try {
      const pendingPaymentsCount =
        await PaymentRepository.paymentsPendingUntilTodayCount();
      if (pendingPaymentsCount === 0) {
        return;
      }

      const pendingPayments =
        await PaymentRepository.paymentsPendingUntilToday();

      const pendingPaymentsIds = pendingPayments.map((payment) => payment.id);

      await PaymentRepository.bulkUpdatePayments(pendingPaymentsIds, {
        status: PaymentStatus.PASS_DUE,
      });

      const purchaseIds = pendingPayments.map(
        (payment: Payment) => payment.purchaseId
      );
      await NotificationService.sendPaymentDateHasPassedAndLock(purchaseIds);
      return pendingPaymentsIds.length;
    } catch (error) {
      console.error("Error in setPendingPaymentsToOverdue", error);
      throw new Error("An error occurred while updating the payments");
    }
  }

  public static async sendPaymentReminder3DaysBefore(): Promise<any> {
    try {
      const paymentsDueIn3Days =
        await PaymentRepository.getPaymentsDueInDays(3);
      if (paymentsDueIn3Days.length === 0) {
        return;
      }

      const purchaseIds = paymentsDueIn3Days.map(
        (payment: Payment) => payment.purchaseId
      );
      await NotificationService.sendPaymentReminder3DaysBefore(purchaseIds);
      return purchaseIds.length;
    } catch (error) {
      console.error("Error in sendPaymentReminder3DaysBefore", error);
      throw new Error("An error occurred while sending 3 days reminder");
    }
  }

  public static async sendPaymentReminder2DaysBefore(): Promise<any> {
    try {
      const paymentsDueIn2Days =
        await PaymentRepository.getPaymentsDueInDays(2);
      if (paymentsDueIn2Days.length === 0) {
        return;
      }

      const purchaseIds = paymentsDueIn2Days.map(
        (payment: Payment) => payment.purchaseId
      );
      await NotificationService.sendPaymentReminder2DaysBefore(purchaseIds);
      return purchaseIds.length;
    } catch (error) {
      console.error("Error in sendPaymentReminder2DaysBefore", error);
      throw new Error("An error occurred while sending 2 days reminder");
    }
  }

  public static async sendPaymentReminder1DayBefore(): Promise<any> {
    try {
      const paymentsDueIn1Day = await PaymentRepository.getPaymentsDueInDays(1);
      if (paymentsDueIn1Day.length === 0) {
        return;
      }

      const purchaseIds = paymentsDueIn1Day.map(
        (payment: Payment) => payment.purchaseId
      );
      await NotificationService.sendPaymentReminder1DayBefore(purchaseIds);
      return purchaseIds.length;
    } catch (error) {
      console.error("Error in sendPaymentReminder1DayBefore", error);
      throw new Error("An error occurred while sending 1 day reminder");
    }
  }

  public static async sendPaymentReminderSameDayMorning(): Promise<any> {
    try {
      const paymentsDueToday = await PaymentRepository.getPaymentsDueInDays(0);
      if (paymentsDueToday.length === 0) {
        return;
      }

      const purchaseIds = paymentsDueToday.map(
        (payment: Payment) => payment.purchaseId
      );
      await NotificationService.sendPaymentReminderSameDayMorning(purchaseIds);
      return purchaseIds.length;
    } catch (error) {
      console.error("Error in sendPaymentReminderSameDayMorning", error);
      throw new Error(
        "An error occurred while sending same day morning reminder"
      );
    }
  }

  public static async sendPaymentReminderSameDayEvening(): Promise<any> {
    try {
      const paymentsDueToday = await PaymentRepository.getPaymentsDueInDays(0);
      if (paymentsDueToday.length === 0) {
        return;
      }

      const purchaseIds = paymentsDueToday.map(
        (payment: Payment) => payment.purchaseId
      );
      await NotificationService.sendPaymentReminderSameDayEvening(purchaseIds);
      return purchaseIds.length;
    } catch (error) {
      console.error("Error in sendPaymentReminderSameDayEvening", error);
      throw new Error(
        "An error occurred while sending same day evening reminder"
      );
    }
  }

  public static async confirmPayment(
    paymentId: number,
    user: any,
    isByAdmin?: boolean
  ): Promise<any> {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      try {
        // Buscar el pago
        const payment = await this.getPaymentById(paymentId);
        if (!payment) {
          throw new Error("Payment not found");
        }

        if (payment.status === PaymentStatus.COMPLETED) {
          throw new Error("Payment has already been confirmed");
        }

        const updatedPayment = await this.updatePaymentById(paymentId, {
          status: PaymentStatus.COMPLETED,
          updatedById: user.id,
          paidAt: new Date(),
        });

        // Restore credit for this payment (cuota)
        try {
          const { PurchaseService } = await import(
            "../purchase/purchase.service"
          );
          await PurchaseService.restoreCreditForPayment(paymentId, tx);
        } catch (error: any) {
          console.error(
            `[PAYMENT_CONFIRM] Error restoring credit for payment ${paymentId}:`,
            error
          );
          // Don't fail payment confirmation if credit restoration fails
        }

        const purchase: any = await PurchaseRepository.getPurchaseById(
          payment.purchaseId
        );

        const hasOverduePayments = purchase.payments.some(
          (payment: any) => payment.status === PaymentStatus.PASS_DUE
        );

        const registeredDevice =
          await RegisteredDeviceService.findRegisteredDeviceByPurchaseId(
            payment.purchaseId
          );

        // Note: Device unlocking is handled elsewhere, not through notifications

        const areAllPaymentsCompleted = purchase.payments.every(
          (payment: any) => payment.status === PaymentStatus.COMPLETED
        );

        if (areAllPaymentsCompleted && registeredDevice) {
          await PurchaseRepository.updatePurchase(payment.purchaseId, {
            status: PurchaseStatus.COMPLETED,
          });
          await NotificationService.deprovisionDevice(
            registeredDevice.id,
            "🎉 Pagos completados!",
            "Su dispositivo ha sido desprovisionado, gracias por su compra.",
            isByAdmin,
            user
          );
        }

        return { updatedPayment };
      } catch (error) {
        console.error("Error in confirmPayment:", error);
        throw error; // Lanza el error para que sea capturado en el controlador
      }
    });
  }

  public static async registerPayment(
    data: any,
    isByAdmin?: boolean,
    user?: User
  ): Promise<any> {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      try {
        const payment = await this.getPaymentById(data.paymentId);
        if (!payment) {
          throw new Error("Payment not found");
        }

        if (payment.status === PaymentStatus.COMPLETED) {
          throw new Error("Payment has already been registered");
        }

        const parsedPaymentData = Object.entries(data.paymentDetails).map(
          ([key, value]) => ({
            field: key,
            value: String(value),
          })
        );

        const paymentReference = await PaymentReferenceRepository.create(
          {
            paymentData: parsedPaymentData,
            paymentMethodTenantId: data.paymentMethodId,
            storeId: data.storeId ?? null,
          },
          tx
        );

        const paidAt = new Date();

        // Get purchase information for PaymentOrder (within transaction)
        const purchase = await tx.purchase.findUnique({
          where: { id: payment.purchaseId },
        });
        if (!purchase) {
          throw new Error("Purchase not found");
        }

        // Use invoiceNumber from request, or from purchase, or purchase ID as fallback
        const factura =
          data.invoiceNumber ||
          purchase.invoiceNumber ||
          purchase.id.toString();

        // Generate a unique referencia for this manual payment order
        const timestamp = Date.now();
        const referencia = `MANUAL_REG_${payment.id}_${timestamp}`;

        // Create PaymentOrder record for tracking
        const paymentOrder = await tx.paymentOrder.create({
          data: {
            userId: payment.userId,
            type: PaymentOrderType.PAYMENT,
            status: PaymentOrderStatus.APPROVED, // Already approved since we're registering as paid
            referencia: referencia,
            control: referencia,
            amount: new Decimal(
              typeof payment.amount === "object" && payment.amount?.toNumber
                ? payment.amount.toNumber()
                : Number(payment.amount || 0)
            ),
            purchaseId: payment.purchaseId,
            factura: factura, // Store factura in direct field for easy searching
            metadata: {
              factura, // Also keep in metadata for consistency
              paymentId: payment.id,
              purchaseId: payment.purchaseId,
              processedManually: true,
              processedAt: new Date().toISOString(),
              paymentMethodId: data.paymentMethodId,
              storeId: data.storeId,
            },
            tenantId: payment.tenantId || undefined,
            branchId: payment.branchId || undefined,
          },
        });

        console.log(
          `[PAYMENT_REGISTER] ✅ PaymentOrder ${paymentOrder.id} created for payment ${payment.id}`
        );

        const updatedPayment = await PaymentRepository.registerPayment(
          tx,
          data.paymentId,
          {
            status: PaymentStatus.COMPLETED,
            updatedById: data.userId,
            paidAt: paidAt,
            paymentReferenceId: paymentReference.id,
            paymentOrderId: paymentOrder.id, // Link payment to PaymentOrder
          }
        );

        console.log(
          `[PAYMENT_REGISTER] ✅ Payment ${data.paymentId} marked as COMPLETED and linked to PaymentOrder ${paymentOrder.id}`
        );

        // Restore credit for this payment (cuota)
        try {
          const { PurchaseService } = await import(
            "../purchase/purchase.service"
          );
          await PurchaseService.restoreCreditForPayment(data.paymentId, tx);
        } catch (error: any) {
          console.error(
            `[PAYMENT_REGISTER] Error restoring credit for payment ${data.paymentId}:`,
            error
          );
          // Don't fail payment registration if credit restoration fails
        }

        // Award points for early or on-time payment
        try {
          const { PointsService } = await import("../points/points.service");

          // Normalize dates to day only (without time)
          const paymentDate = payment.paymentDate;
          const paymentDay = new Date(
            paymentDate.getFullYear(),
            paymentDate.getMonth(),
            paymentDate.getDate()
          );
          const paidDay = new Date(
            paidAt.getFullYear(),
            paidAt.getMonth(),
            paidAt.getDate()
          );

          if (paidDay < paymentDay) {
            // Payment EARLY (before scheduled date)
            const daysEarly = Math.floor(
              (paymentDay.getTime() - paidDay.getTime()) / (1000 * 60 * 60 * 24)
            );
            await PointsService.awardPoints(
              payment.userId,
              "PAYMENT_EARLY",
              {
                paymentId: payment.id,
                purchaseId: payment.purchaseId,
                paymentDate: paymentDate,
                paidAt: paidAt,
                daysEarly: daysEarly,
              },
              tx
            );
          } else if (paidDay.getTime() === paymentDay.getTime()) {
            // Payment ON TIME (exactly on scheduled date)
            await PointsService.awardPoints(
              payment.userId,
              "PAYMENT_ON_TIME",
              {
                paymentId: payment.id,
                purchaseId: payment.purchaseId,
                paymentDate: paymentDate,
                paidAt: paidAt,
              },
              tx
            );
          }
        } catch (error: any) {
          console.error(
            `[PAYMENT] Error awarding points for payment ${payment.id}:`,
            error
          );
          // Don't fail payment registration if points award fails
        }

        // Get fresh purchase data with all payments to check completion status
        const purchaseWithPayments = await tx.purchase.findUnique({
          where: { id: payment.purchaseId },
          include: {
            payments: true,
          },
        });

        if (!purchaseWithPayments) {
          throw new Error("Purchase not found");
        }

        const hasOverduePayments = purchaseWithPayments.payments.some(
          (p: any) => p.status === PaymentStatus.PASS_DUE
        );

        const registeredDevice =
          await RegisteredDeviceService.findRegisteredDeviceByPurchaseId(
            payment.purchaseId
          );

        // Note: Device unlocking is handled elsewhere, not through notifications

        // Check if all payments are completed (using fresh data from transaction)
        const areAllPaymentsCompleted = purchaseWithPayments.payments.every(
          (p: any) => p.status === PaymentStatus.COMPLETED
        );

        if (areAllPaymentsCompleted) {
          // Mark purchase as completed within the transaction
          await PurchaseRepository.updatePurchase(
            payment.purchaseId,
            {
              status: PurchaseStatus.COMPLETED,
            },
            tx
          );

          console.log(
            `[PAYMENT_REGISTER] ✅ Purchase ${payment.purchaseId} marked as COMPLETED (all payments are completed)`
          );

          // Award points for completing purchase
          try {
            const { PointsService } = await import("../points/points.service");
            await PointsService.awardPointsForPurchaseCompletion(
              payment.purchaseId,
              tx
            );
          } catch (error: any) {
            console.error(
              `[PAYMENT_REGISTER] Error awarding points for purchase completion ${payment.purchaseId}:`,
              error
            );
            // Don't fail payment registration if points award fails
          }

          if (registeredDevice) {
            await NotificationService.deprovisionDevice(
              registeredDevice.id,
              "🎉 Pagos completados!",
              "Su dispositivo ha sido desprovisionado, gracias por su compra.",
              isByAdmin,
              user
            );
          }
        } else {
          console.log(
            `[PAYMENT_REGISTER] Purchase ${payment.purchaseId} status check:`,
            {
              allPaymentsCompleted: false,
              currentStatus: purchaseWithPayments.status,
              totalPayments: purchaseWithPayments.payments.length,
              completedPayments: purchaseWithPayments.payments.filter(
                (p: any) => p.status === PaymentStatus.COMPLETED
              ).length,
            }
          );
        }

        return updatedPayment;
      } catch (error) {
        console.error("Error in registerPayment:", error);
        throw error;
      }
    });
  }

  public static async partialPayment(
    partialPaymentData: any,
    isByAdmin?: boolean,
    user?: User
  ): Promise<any> {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      try {
        const payment = await this.getPaymentById(partialPaymentData.paymentId);

        if (!payment) {
          throw new Error("Payment not found");
        }

        if (payment.status === PaymentStatus.COMPLETED) {
          throw new Error("Payment has already been completed");
        }

        const parsedPaymentData = Object.entries(
          partialPaymentData.paymentDetails
        ).map(([key, value]) => ({
          field: key,
          value: String(value),
        }));

        const paymentReference = await PaymentReferenceRepository.create(
          {
            paymentData: parsedPaymentData,
            paymentMethodTenantId: partialPaymentData.paymentMethodId,
            storeId: partialPaymentData.storeId ?? null,
          },
          tx
        );

        const partialAmount = Number(partialPaymentData.partialPaymentAmount);

        await tx.partialPayment.create({
          data: {
            purchaseId: payment.purchaseId,
            tenantId: payment.tenantId,
            userId: payment.userId,
            paymentId: payment.id,
            amount: partialAmount,
            paymentDate: new Date(),
            paymentMethodTenantId: partialPaymentData.paymentMethodId,
            paymentReferenceId: paymentReference.id,
          },
        });

        let updatedPayment: Payment | null = null;

        const newAmount = Number(payment.amount) - partialAmount;
        const isPaidComplete = newAmount <= 0;

        if (isPaidComplete) {
          updatedPayment = await tx.payment.update({
            where: { id: payment.id },
            data: {
              amount: 0,
              hasPartialPayments: true,
              status: PaymentStatus.COMPLETED,
              updatedById: partialPaymentData.userId,
              paidAt: new Date(),
            },
          });

          const purchase: any = await PurchaseRepository.getPurchaseById(
            payment.purchaseId
          );

          const hasOverduePayments = purchase.payments.some(
            (payment: any) => payment.status === PaymentStatus.PASS_DUE
          );

          const registeredDevice =
            await RegisteredDeviceService.findRegisteredDeviceByPurchaseId(
              payment.purchaseId
            );

          // Note: Device unlocking is handled elsewhere, not through notifications

          const areAllPaymentsCompleted = purchase.payments.every(
            (payment: any) => payment.status === PaymentStatus.COMPLETED
          );

          if (areAllPaymentsCompleted) {
            await PurchaseRepository.updatePurchase(payment.purchaseId, {
              status: PurchaseStatus.COMPLETED,
            });

            if (registeredDevice) {
              await NotificationService.deprovisionDevice(
                registeredDevice.id,
                "🎉 Pagos completados!",
                "Su dispositivo ha sido desprovisionado, gracias por su compra.",
                isByAdmin,
                user
              );
            }
          }
        } else {
          updatedPayment = await tx.payment.update({
            where: { id: payment.id },
            data: {
              amount: newAmount,
              hasPartialPayments: true,
              updatedById: partialPaymentData.userId,
            },
          });
        }

        return updatedPayment;
      } catch (error) {
        console.error("Error in partialPayment:", error);
        throw error;
      }
    });
  }

  public static async r4ConsultaMain(data: any): Promise<void> {
    console.log("r4ConsultaMain", data);
  }

  public static async r4NotificaMain(data: any): Promise<void> {
    console.log("r4NotificaMain", data);
  }

  public static async r4ConsultaTenant(data: any): Promise<void> {
    console.log("r4ConsultaTenant", data);
  }

  public static async r4NotificaTenant(data: any): Promise<void> {
    console.log("r4NotificaTenant", data);
  }
}
