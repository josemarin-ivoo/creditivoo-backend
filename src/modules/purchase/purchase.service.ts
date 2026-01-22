import {
  Purchase,
  PurchaseStatus,
  PaymentStatus,
  Payment,
  Prisma,
  CreditTransactionType,
  CreditTransactionSource,
  PaymentOrderType,
  PaymentOrderStatus,
} from "@prisma/client";

import moment from "moment";
import { RoleModel } from "@models/RoleModel";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { PaginationRequest } from "@requests/pagination-request";

import prisma from "../../prisma/client";
import { purchaseExportMapper } from "@response/PurchaseExportMapper";
import { UserRepository } from "../user/user.repository";
import { PurchaseRepository } from "./purchase.repository";
import { PaymentService } from "../payment/payment.service";
import { FinancingRepository } from "../financing/financing.repository";
import { CreditService } from "../credit/credit.service";
import { Decimal as DecimalLib, Decimal } from "@prisma/client/runtime/library";
import { SUBSCRIPTION_AMOUNT } from "../megasoft/megasoft.service";
import { PointsService } from "../points/points.service";

export class PurchaseService {
  static async getAllPurchases({
    page,
    pageSize,
    name,
    document,
    email,
    imei,
    hasOverdueInstallments,
    allPaymentsCompleted,
    status,
    purchaseDateFrom,
    purchaseDateTo,
    tenantId,
  }: any): Promise<PaginationResponse<Purchase>> {
    const pagination = new PaginationRequest(page, pageSize);
    const filters: any = {};

    if (name) {
      filters.user = {
        name: { contains: name, mode: "insensitive" },
      };
    }

    if (document) {
      filters.user = {
        ...filters.user,
        document: { contains: document, mode: "insensitive" },
      };
    }

    if (email) {
      filters.user = {
        ...filters.user,
        email: { contains: email, mode: "insensitive" },
      };
    }

    if (hasOverdueInstallments) {
      filters.hasOverdueInstallments = hasOverdueInstallments;
    }

    if (allPaymentsCompleted) {
      filters.allPaymentsCompleted = allPaymentsCompleted;
    }

    if (status) {
      filters.status = status;
    }

    if (purchaseDateFrom && purchaseDateTo) {
      filters.createdAt = {
        gte: new Date(purchaseDateFrom + "T00:00:00.000Z"),
        lte: new Date(purchaseDateTo + "T23:59:59.999Z"),
      };
    } else if (purchaseDateFrom) {
      filters.createdAt = {
        gte: new Date(purchaseDateFrom + "T00:00:00.000Z"),
      };
    } else if (purchaseDateTo) {
      filters.createdAt = {
        lte: new Date(purchaseDateTo + "T23:59:59.999Z"),
      };
    }

    if (tenantId) {
      filters.tenantId = tenantId;
    }

    const total = await PurchaseRepository.countPurchases(filters);
    const data = await PurchaseRepository.getAllPurchases(
      pagination.skip,
      pagination.take,
      filters
    );

    // convert data createdAt and updatedAt to caracas time
    data.forEach((purchase) => {
      purchase.createdAt = moment(purchase.createdAt)
        .tz("America/Caracas")
        .toDate();
      purchase.updatedAt = moment(purchase.updatedAt)
        .tz("America/Caracas")
        .toDate();
    });

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  public static async updatePurchasesStatusToCompleted(): Promise<void> {
    const purchases: (Purchase & { payments: Payment[] })[] =
      await PurchaseRepository.getPendingPurchasesWithAllPaymentsCompleted();
    for (const purchase of purchases) {
      if (purchase.id) {
        // has at least one payment different from COMPLETED
        const hasAtLeastOnePaymentDifferentFromCompleted =
          purchase.payments.some(
            (payment: Payment) => payment.status !== PaymentStatus.COMPLETED
          );

        if (hasAtLeastOnePaymentDifferentFromCompleted) {
          continue;
        }
        await PurchaseRepository.updatePurchase(purchase.id, {
          status: PurchaseStatus.COMPLETED,
        });
      }
    }
  }

  static async findPurchaseDraftByUserId(
    userId: number
  ): Promise<Purchase | null> {
    return PurchaseRepository.findPurchaseDraftByUserId(userId);
  }

  public static async getAllPurchasesForExport(
    {
      username,
      status,
      purchaseDateFrom,
      purchaseDateTo,
      storeId,
      sellerId,
      imei,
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
            { name: { contains: username, mode: "insensitive" } },
            { lastname: { contains: username, mode: "insensitive" } },
          ],
        };
      }

      if (status) {
        filters.status = status;
      }

      if (purchaseDateFrom && purchaseDateTo) {
        filters.createdAt = {
          gte: new Date(purchaseDateFrom + "T00:00:00.000Z"),
          lte: new Date(purchaseDateTo + "T23:59:59.999Z"),
        };
      }

      if (branchId !== undefined && branchId !== null) {
        filters.branchId = branchId;
      }

      if (storeId) {
        filters.storeId = storeId;
      }

      if (sellerId) {
        filters.sellerId = sellerId;
      }

      if (imei) {
        filters.imei = { contains: imei, mode: "insensitive" };
      }

      const CHUNK_SIZE = 1000;
      const MAX_ROWS = 50_000;

      const totalRows = await PurchaseRepository.countPurchases(filters);
      if (totalRows > MAX_ROWS) {
        console.log(
          "El reporte excede el límite de 50 000 filas. Es necesario refinar los filtros."
        );
        throw new Error("MAX_ROWS_EXCEEDED");
      }

      let cursorId: number | undefined;
      const result: any[] = [];

      while (true) {
        const chunk = await PurchaseRepository.getPurchasesChunk({
          filters,
          tenantId,
          cursorId,
          take: CHUNK_SIZE,
        });

        if (!chunk.length) break;

        result.push(...chunk.map(purchaseExportMapper));

        cursorId = chunk[chunk.length - 1].id;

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
      console.error("Error retrieving all purchases for export:", error);
      throw new Error(
        "An error occurred while retrieving the purchases for export."
      );
    }
  }

  static async getPurchaseById(purchaseId: number): Promise<any> {
    try {
      return await PurchaseRepository.getPurchaseById(purchaseId);
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  static async getPurchasesByUserId(userId: number): Promise<Purchase[]> {
    try {
      const user = await UserRepository.getUserById(userId);
      if (!user) {
        throw new Error("User not found");
      }

      return PurchaseRepository.getPurchasesByUserId(userId);
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }
  static async createPurchase(data: any): Promise<Purchase> {
    try {
      const {
        userId,
        sellerId,
        totalAmount,
        status,
        tenantId,
        financingTypeId,
        isForPlanSubscription,
      } = data;
      if (!userId || !sellerId) {
        throw new Error("Missing required fields");
      }

      // Convert isForPlanSubscription to boolean explicitly
      const isSubscription =
        isForPlanSubscription === true ||
        isForPlanSubscription === "true" ||
        isForPlanSubscription === 1 ||
        isForPlanSubscription === "1";

      console.log(
        `[PURCHASE_CREATE] Received isForPlanSubscription:`,
        isForPlanSubscription,
        `(type: ${typeof isForPlanSubscription}), converted to:`,
        isSubscription
      );

      // If isForPlanSubscription is true, use subscription amount
      let finalTotalAmount = totalAmount;
      if (isSubscription) {
        finalTotalAmount = SUBSCRIPTION_AMOUNT;
        console.log(
          `[PURCHASE_CREATE] Using subscription amount ${SUBSCRIPTION_AMOUNT} for plan subscription purchase`
        );
      }

      if (!finalTotalAmount) {
        throw new Error("Total amount is required");
      }

      // Validate credit if totalAmount is provided
      // This uses the same logic as calculatePaymentPlan
      const totalAmountNumber =
        typeof finalTotalAmount === "object" && finalTotalAmount?.toNumber
          ? finalTotalAmount.toNumber()
          : Number(finalTotalAmount);

      // Get current credit available
      const creditInfo = await CreditService.calculateUserCredit(userId);
      const creditAvailable = creditInfo.creditAvailable.toNumber();

      // Calculate initial payment
      let initialPayment = 0;

      // If financingTypeId is provided, calculate initialPayment from financing type
      if (financingTypeId) {
        const financingType =
          await FinancingRepository.getFinancingById(financingTypeId);
        if (financingType?.initialPayment) {
          const initialPaymentPercentage =
            financingType.initialPayment.toNumber();
          initialPayment = totalAmountNumber * initialPaymentPercentage;
        }
      }

      // If no financingTypeId or no initialPayment from financing type,
      // we can't determine the exact initialPayment, so we validate assuming
      // the worst case: initialPayment = 0 (all amount needs credit)
      // This ensures we have enough credit even if they choose a plan with no initial payment
      const financedAmount = totalAmountNumber - initialPayment;

      // Validate credit using the same logic as calculatePaymentPlan
      // Skip credit validation for subscription purchases
      if (!isSubscription && financedAmount > creditAvailable) {
        throw new Error("Crédito insuficiente para este plan");
      }

      console.log(
        `[PURCHASE_CREATE] Credit validation passed for user ${userId}:`,
        {
          totalAmount: totalAmountNumber,
          initialPayment,
          financedAmount,
          creditAvailable,
          creditSufficient: financedAmount <= creditAvailable,
          financingTypeId: financingTypeId || "not provided",
          isForPlanSubscription: isSubscription,
        }
      );

      const purchase = await PurchaseRepository.createPurchase({
        userId,
        sellerId: sellerId as number,
        totalAmount: finalTotalAmount as any,
        status: status as PurchaseStatus,
        financingTypeId: financingTypeId || undefined,
        isForPlanSubscription: isSubscription,
        tenantId: tenantId as number,
      });

      // Award points for selecting financing type (if configured)
      if (financingTypeId) {
        try {
          const { PointsService } = await import("../points/points.service");
          await PointsService.awardPointsForFinancingType(purchase.id);
        } catch (error: any) {
          console.error(
            `[PURCHASE_CREATE] Error awarding points for financing type (purchase ${purchase.id}):`,
            error
          );
          // Don't fail purchase creation if points award fails
        }
      }

      return purchase;
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  static async updatePurchase(id: number, data: any): Promise<Purchase | null> {
    try {
      const purchase = await PurchaseRepository.getPurchaseById(id);
      if (!purchase) {
        throw new Error("Purchase not found");
      }
      if (
        purchase.status !== PurchaseStatus.PENDING_INVOICE &&
        data.invoiceNumber
      ) {
        throw new Error(
          "El número de factura no puede ser actualizado si el cliente no ha seleccionado plan de pagos"
        );
      }

      if (
        purchase.status === PurchaseStatus.PENDING_INVOICE &&
        data.invoiceNumber
      ) {
        data.status = PurchaseStatus.IN_PROGRESS;
        await this.handleInvoiceNumberAssignment(id);
        const financingType =
          await FinancingRepository.getFinancingByPurchaseId(id);
        if (financingType && financingType.points && financingType.points > 0) {
          await PointsService.awardPoints(
            purchase.userId,
            "HIGH_INITIAL_PAYMENT",
            {
              financingTypeId: financingType.id,
              financingTypeName: financingType.name,
              points: financingType.points,
            }
          );
        }
      }

      // Reserve credit when status changes to PENDING_INVOICE
      if (
        data.status === "PENDING_INVOICE" &&
        purchase.status !== PurchaseStatus.PENDING_INVOICE
      ) {
        await this.reserveCreditForPurchase(id);
      }

      // Release credit when status changes to CANCELLED
      if (
        data.status === PurchaseStatus.CANCELLED &&
        purchase.status !== PurchaseStatus.CANCELLED
      ) {
        await this.releaseCreditForPurchase(id);
      }

      if (data.financingTypeId) {
        const financingType = await FinancingRepository.getFinancingById(
          data.financingTypeId
        );
        if (!financingType) {
          throw new Error("Financing type not found");
        }
        await PaymentService.createPaymentsForPurchaseByFinancingType(
          purchase,
          financingType
        );

        // Award points for selecting financing type (if configured)
        // Only award if this is a new financing type assignment (was null before)
        if (!purchase.financingTypeId) {
          try {
            const { PointsService } = await import("../points/points.service");
            await PointsService.awardPointsForFinancingType(id);
            console.log(
              `[PURCHASE_UPDATE] Points awarded for selecting financing type ${data.financingTypeId} (purchase ${id})`
            );
          } catch (error: any) {
            console.error(
              `[PURCHASE_UPDATE] Error awarding points for financing type (purchase ${id}):`,
              error
            );
            // Don't fail purchase update if points award fails
          }
        }

        // Award points for selecting plan with highest initial payment
        // Note: This logic will be implemented when we have access to all financing types for comparison
        // For now, we'll skip this check and implement it later when we have the planGroup context
        // TODO: Implement HIGH_INITIAL_PAYMENT points award when planGroup context is available
      }

      // Handle paidPayments if provided
      if (
        data.paidPayments &&
        Array.isArray(data.paidPayments) &&
        data.paidPayments.length > 0
      ) {
        const paidPaymentIds = data.paidPayments;
        // Remove paidPayments from data to avoid trying to save it to the database
        delete data.paidPayments;
        // Pass invoiceNumber if available (from purchase or from data)
        const invoiceNumber = data.invoiceNumber || purchase.invoiceNumber;
        await this.handlePaidPayments(id, paidPaymentIds, invoiceNumber);
      }

      const updatedPurchase = await PurchaseRepository.updatePurchase(id, data);

      // Award points for completed purchase
      if (
        updatedPurchase &&
        data.status === PurchaseStatus.COMPLETED &&
        purchase.status !== PurchaseStatus.COMPLETED
      ) {
        try {
          const purchaseWithPayments =
            await PurchaseRepository.getPurchaseById(id);

          if (purchaseWithPayments?.payments) {
            // Verify that all payments are completed
            const allPaymentsCompleted = (
              purchaseWithPayments.payments as any[]
            ).every((p: any) => p.status === "COMPLETED");

            if (allPaymentsCompleted) {
              // Check if points were already awarded for this purchase
              const { PointsService } = await import(
                "../points/points.service"
              );
              const existingTransaction =
                await prisma.pointTransaction.findFirst({
                  where: {
                    userId: updatedPurchase.userId,
                    purchaseId: id,
                    actionType: "PURCHASE_COMPLETED",
                  },
                });

              if (!existingTransaction) {
                await PointsService.awardPoints(
                  updatedPurchase.userId,
                  "PURCHASE_COMPLETED",
                  {
                    purchaseId: id,
                    totalAmount: updatedPurchase.totalAmount.toNumber(),
                    paymentsCount: purchaseWithPayments.payments.length,
                  }
                );
                console.log(
                  `[PURCHASE] Points awarded for completed purchase ${id}`
                );
              }
            }
          }
        } catch (error: any) {
          console.error(
            `[PURCHASE] Error awarding points for completed purchase ${id}:`,
            error
          );
          // Don't fail purchase update if points award fails
        }
      }

      // Update user credit fields after purchase update to ensure /me endpoint reflects current state
      if (updatedPurchase) {
        try {
          console.log(
            `[PURCHASE_UPDATE] Updating credit fields for user ${updatedPurchase.userId} after purchase ${id} update`
          );
          await CreditService.updateUserCreditFields(updatedPurchase.userId);

          // Log the updated credit info
          const creditInfo = await CreditService.calculateUserCredit(
            updatedPurchase.userId
          );
          console.log(
            `[PURCHASE_UPDATE] User ${updatedPurchase.userId} credit updated:`,
            {
              creditLimit: creditInfo.creditLimit.toNumber(),
              creditUsed: creditInfo.creditUsed.toNumber(),
              creditAvailable: creditInfo.creditAvailable.toNumber(),
              creditStatus: creditInfo.creditStatus,
              hasActiveCredit: creditInfo.hasActiveCredit,
            }
          );
        } catch (error: any) {
          console.error(
            `Error updating user credit fields after purchase update ${id}:`,
            error
          );
          // Don't fail the update if credit fields update fails
        }
      }

      return updatedPurchase;
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  /**
   * Handle invoice number assignment and transition to IN_PROGRESS status
   * This method:
   * 1. Reserves credit for the purchase
   * 2. Marks the initial payment as completed
   * 3. Releases credit reserved for the initial payment
   */
  private static async handleInvoiceNumberAssignment(
    purchaseId: number
  ): Promise<void> {
    console.log(
      `[PURCHASE_UPDATE] Purchase ${purchaseId} moving to IN_PROGRESS with invoiceNumber. Reserving credit...`
    );

    // Ensure credit is reserved when moving to IN_PROGRESS with invoiceNumber
    // This handles the case where credit might not have been reserved before
    try {
      await this.reserveCreditForPurchase(purchaseId);
      console.log(
        `[PURCHASE_UPDATE] Credit reserved successfully for purchase ${purchaseId}`
      );
    } catch (error: any) {
      // If credit was already reserved, that's fine - continue
      if (!error.message?.includes("already reserved")) {
        console.error(
          `Error ensuring credit reservation when setting invoiceNumber for purchase ${purchaseId}:`,
          error
        );
      } else {
        console.log(
          `[PURCHASE_UPDATE] Credit already reserved for purchase ${purchaseId}`
        );
      }
    }

    // Mark the initial payment as completed when invoice number is set
    try {
      // Get purchase with payments to find initial payment
      const purchaseWithPayments =
        await PurchaseRepository.getPurchaseById(purchaseId);

      if (purchaseWithPayments?.payments) {
        const initialPayment = (purchaseWithPayments.payments as any[]).find(
          (p: any) => p.isInitialPayment === true
        );

        if (
          initialPayment &&
          initialPayment.status !== PaymentStatus.COMPLETED
        ) {
          await prisma.payment.update({
            where: { id: initialPayment.id },
            data: {
              status: PaymentStatus.COMPLETED,
              paidAt: new Date(),
            },
          });
          console.log(
            `[PURCHASE_UPDATE] Initial payment ${initialPayment.id} marked as COMPLETED for purchase ${purchaseId}`
          );

          // Release the credit that was reserved for the initial payment
          try {
            await this.releaseInitialPaymentCredit(purchaseId);
          } catch (error: any) {
            console.error(
              `Error releasing initial payment credit for purchase ${purchaseId}:`,
              error
            );
            // Don't fail the purchase update if credit release fails
          }
        } else if (initialPayment) {
          console.log(
            `[PURCHASE_UPDATE] Initial payment ${initialPayment.id} already COMPLETED for purchase ${purchaseId}`
          );
        } else {
          console.log(
            `[PURCHASE_UPDATE] No initial payment found for purchase ${purchaseId}`
          );
        }
      } else {
        console.log(`[PURCHASE_UPDATE] Purchase ${purchaseId} has no payments`);
      }
    } catch (error: any) {
      console.error(
        `Error marking initial payment as completed for purchase ${purchaseId}:`,
        error
      );
      // Don't fail the purchase update if initial payment update fails
    }
  }

  /**
   * Handle paid payments when updating a purchase
   * This method:
   * 1. Validates that the payment IDs belong to the purchase
   * 2. Marks the specified payments as COMPLETED
   * 3. Awards points for early/on-time payments
   * 4. Checks if the purchase should be marked as COMPLETED
   * @param purchaseId - Purchase ID
   * @param paidPaymentIds - Array of payment IDs to mark as paid
   * @param invoiceNumber - Optional invoice number from the purchase
   */
  private static async handlePaidPayments(
    purchaseId: number,
    paidPaymentIds: number[],
    invoiceNumber?: string | null
  ): Promise<void> {
    try {
      console.log(
        `[PURCHASE_UPDATE] Processing ${paidPaymentIds.length} paid payments for purchase ${purchaseId}:`,
        paidPaymentIds
      );

      // Get the purchase with its payments
      const purchase = await PurchaseRepository.getPurchaseById(purchaseId);
      if (!purchase) {
        throw new Error("Purchase not found");
      }

      // Validate that all payment IDs belong to this purchase
      const purchasePaymentIds = (purchase.payments || []).map(
        (p: any) => p.id
      );
      const invalidPaymentIds = paidPaymentIds.filter(
        (id) => !purchasePaymentIds.includes(id)
      );

      if (invalidPaymentIds.length > 0) {
        throw new Error(
          `Some payment IDs do not belong to this purchase: ${invalidPaymentIds.join(", ")}`
        );
      }

      // Process each payment in a transaction (with increased timeout)
      const { paymentOrder, completedPaymentIds, purchaseCompleted } =
        await prisma.$transaction(
          async (tx) => {
            // Get all payments that need to be marked as completed
            const paymentsToUpdate = await tx.payment.findMany({
              where: {
                id: { in: paidPaymentIds },
                purchaseId: purchaseId,
              },
            });

            if (paymentsToUpdate.length !== paidPaymentIds.length) {
              throw new Error(
                `Some payments were not found. Expected ${paidPaymentIds.length}, found ${paymentsToUpdate.length}`
              );
            }

            // Calculate total amount from payments
            let totalAmount = 0;
            for (const payment of paymentsToUpdate) {
              const amount =
                typeof payment.amount === "object" && payment.amount?.toNumber
                  ? payment.amount.toNumber()
                  : Number(payment.amount || 0);
              totalAmount += amount;
            }

            // Generate a unique referencia for this manual payment order
            const timestamp = Date.now();
            const referencia = `MANUAL_${purchaseId}_${timestamp}`;

            // Use invoiceNumber if available, otherwise use purchase ID (similar to MegaSoft)
            const factura =
              invoiceNumber || purchase.invoiceNumber || purchaseId.toString();

            // Determine PaymentOrder type based on number of payments
            const orderType =
              paidPaymentIds.length === 1
                ? PaymentOrderType.PAYMENT
                : PaymentOrderType.MULTIPLE_PAYMENTS;

            // Create PaymentOrder record for tracking
            const paymentOrder = await tx.paymentOrder.create({
              data: {
                userId: purchase.userId,
                type: orderType,
                status: PaymentOrderStatus.APPROVED, // Already approved since we're marking as paid
                referencia: referencia,
                control: referencia,
                amount: new Decimal(totalAmount),
                purchaseId: purchaseId,
                factura: factura, // Store factura in direct field for easy searching
                paymentIds:
                  paidPaymentIds.length === 1 ? undefined : paidPaymentIds, // Only store array for multiple payments
                metadata: {
                  factura, // Also keep in metadata for consistency
                  paymentIds: paidPaymentIds,
                  paymentCount: paidPaymentIds.length,
                  purchaseId: purchaseId,
                  processedManually: true,
                  processedAt: new Date().toISOString(),
                  payments: paymentsToUpdate.map((p) => ({
                    id: p.id,
                    amount: p.amount.toNumber(),
                    paymentDate: p.paymentDate,
                    purchaseId: p.purchaseId,
                  })),
                  totalAmount,
                },
                tenantId: purchase.tenantId || undefined,
                branchId: purchase.branchId || undefined,
              },
            });

            console.log(
              `[PURCHASE_UPDATE] ✅ PaymentOrder ${paymentOrder.id} created for ${paidPaymentIds.length} payment(s) in purchase ${purchaseId}`
            );

            // Track which payments were actually completed
            const completedPaymentIds: number[] = [];

            // Process each payment
            for (const payment of paymentsToUpdate) {
              // Only process payments that are not already completed
              if (payment.status !== PaymentStatus.COMPLETED) {
                // Mark payment as completed and link to PaymentOrder
                await tx.payment.update({
                  where: { id: payment.id },
                  data: {
                    status: PaymentStatus.COMPLETED,
                    paidAt: new Date(),
                    paymentOrderId: paymentOrder.id,
                  },
                });

                completedPaymentIds.push(payment.id);

                console.log(
                  `[PURCHASE_UPDATE] ✅ Payment ${payment.id} marked as COMPLETED for purchase ${purchaseId}`
                );
              } else {
                console.log(
                  `[PURCHASE_UPDATE] Payment ${payment.id} is already COMPLETED, skipping`
                );
              }
            }

            // After processing all payments, check if all payments for the purchase are completed
            const allPayments = await tx.payment.findMany({
              where: { purchaseId: purchaseId },
            });

            const allPaymentsCompleted = allPayments.every(
              (p) => p.status === PaymentStatus.COMPLETED
            );

            // Check if purchase is not already completed
            const isNotCompleted = purchase.status !== PurchaseStatus.COMPLETED;
            let purchaseCompleted = false;

            if (allPaymentsCompleted && isNotCompleted) {
              // Mark purchase as completed
              await PurchaseRepository.updatePurchase(
                purchaseId,
                {
                  status: PurchaseStatus.COMPLETED,
                },
                tx
              );

              purchaseCompleted = true;

              console.log(
                `[PURCHASE_UPDATE] ✅ Purchase ${purchaseId} marked as COMPLETED (all ${allPayments.length} payments are completed)`
              );
            } else {
              console.log(
                `[PURCHASE_UPDATE] Purchase ${purchaseId} status check:`,
                {
                  allPaymentsCompleted,
                  currentStatus: purchase.status,
                  totalPayments: allPayments.length,
                  completedPayments: allPayments.filter(
                    (p) => p.status === PaymentStatus.COMPLETED
                  ).length,
                }
              );
            }

            return {
              paymentOrder,
              completedPaymentIds,
              purchaseCompleted,
            };
          },
          {
            maxWait: 30000, // Maximum time to wait for a transaction slot (30 seconds)
            timeout: 30000, // Maximum time the transaction can run (30 seconds)
          }
        );

      // After transaction completes, do heavy operations outside of it
      // Restore credit for each completed payment
      for (const paymentId of completedPaymentIds) {
        try {
          await this.restoreCreditForPayment(paymentId);
        } catch (error: any) {
          console.error(
            `[PURCHASE_UPDATE] Error restoring credit for payment ${paymentId}:`,
            error
          );
          // Don't fail payment completion if credit restoration fails
        }
      }

      // Award points for each completed payment
      for (const paymentId of completedPaymentIds) {
        try {
          const { PointsService } = await import("../points/points.service");
          await PointsService.awardPointsForPayment(paymentId);
        } catch (error: any) {
          console.error(
            `[PURCHASE_UPDATE] Error awarding points for payment ${paymentId}:`,
            error
          );
          // Don't fail payment completion if points award fails
        }
      }

      // Award points for completing purchase (if it was completed)
      if (purchaseCompleted) {
        try {
          const { PointsService } = await import("../points/points.service");
          await PointsService.awardPointsForPurchaseCompletion(purchaseId);
        } catch (error: any) {
          console.error(
            `[PURCHASE_UPDATE] Error awarding points for purchase completion ${purchaseId}:`,
            error
          );
          // Don't fail purchase completion if points award fails
        }
      }
    } catch (error: any) {
      console.error(
        `[PURCHASE_UPDATE] Error handling paid payments for purchase ${purchaseId}:`,
        error
      );
      throw new Error(
        `Error al procesar pagos: ${error.message || "Unknown error"}`
      );
    }
  }

  static async acceptTermsAndConditions(purchaseId: number): Promise<any> {
    const purchase = await PurchaseRepository.getPurchaseById(purchaseId);
    if (!purchase) {
      throw new Error("Purchase not found");
    }
    return true;
  }

  static async deletePurchase(id: number): Promise<Purchase | null> {
    // Get purchase before deleting to check if credit needs to be released
    const purchase = await PurchaseRepository.getPurchaseById(id);

    if (purchase) {
      // Release credit if it was reserved for this purchase
      try {
        await this.releaseCreditForPurchase(id);
      } catch (error: any) {
        console.error(
          `Error releasing credit when deleting purchase ${id}:`,
          error
        );
        // Continue with deletion even if credit release fails
      }
    }

    return PurchaseRepository.deletePurchase(id);
  }

  /**
   * Simulate purchase payment plan
   * Calculates payment plan details based on purchase data and user credit
   */
  static async simulatePurchase(purchaseId: number): Promise<{
    payToday: number;
    installmentsCount: number;
    estimatedInstallment: number;
    financedAmount: number;
    oldCreditBalance: number;
    newCreditBalance: number;
  }> {
    try {
      const purchase = await PurchaseRepository.getPurchaseById(purchaseId);

      if (!purchase) {
        throw new Error("Purchase not found");
      }

      // Get user credit information
      const creditInfo = await CreditService.calculateUserCredit(
        purchase.userId
      );
      const creditAvailable = creditInfo.creditAvailable.toNumber();

      // Extract purchase data
      const totalPrice = purchase.totalAmount.toNumber();

      // Calculate initial payment: try from payments first, then purchase field, then financing type
      let initialPayment = 0;

      // 1. Try to get from payments with isInitialPayment = true
      if (purchase.payments && purchase.payments.length > 0) {
        const initialPayments = purchase.payments.filter(
          (p: any) => p.isInitialPayment === true
        );
        if (initialPayments.length > 0) {
          initialPayment = initialPayments.reduce(
            (sum: number, p: any) => sum + p.amount.toNumber(),
            0
          );
        }
      }

      // 2. If no initial payments found, try from purchase.initialPayment field
      if (initialPayment === 0 && purchase.initialPayment) {
        initialPayment = purchase.initialPayment.toNumber();
      }

      // 3. If still 0, calculate from financingType.initialPayment (percentage)
      if (initialPayment === 0 && purchase.financingType?.initialPayment) {
        const initialPaymentPercentage =
          purchase.financingType.initialPayment.toNumber();
        initialPayment = totalPrice * initialPaymentPercentage;
      }

      // Get installments count from financing type or calculate from payments
      let installments = 0;
      if (purchase.financingType?.paymentCount) {
        installments = purchase.financingType.paymentCount;
      } else if (purchase.payments && purchase.payments.length > 0) {
        // Count non-initial payments
        installments = purchase.payments.filter(
          (p: any) => !p.isInitialPayment
        ).length;
      } else {
        throw new Error(
          "No se puede determinar la cantidad de cuotas para esta compra"
        );
      }

      // Calculate payment plan using the provided function logic
      return this.calculatePaymentPlan({
        creditAvailable,
        totalPrice,
        initialPayment,
        installments,
      });
    } catch (error: any) {
      console.log(error);
      throw new Error(error.message);
    }
  }

  /**
   * Calculate payment plan based on credit, price, initial payment and installments
   */
  private static calculatePaymentPlan({
    creditAvailable,
    totalPrice,
    initialPayment,
    installments,
  }: {
    creditAvailable: number;
    totalPrice: number;
    initialPayment: number;
    installments: number;
  }): {
    payToday: number;
    installmentsCount: number;
    estimatedInstallment: number;
    financedAmount: number;
    oldCreditBalance: number;
    newCreditBalance: number;
  } {
    if (!Number.isInteger(installments) || installments <= 0) {
      throw new Error("La cantidad de cuotas debe ser un entero mayor a 0");
    }

    if (initialPayment > totalPrice) {
      throw new Error("La inicial no puede ser mayor al precio total");
    }

    const financedAmount = totalPrice - initialPayment;

    console.log("financedAmount", financedAmount);
    console.log("creditAvailable", creditAvailable);

    if (financedAmount > creditAvailable) {
      throw new Error("Crédito insuficiente para este plan");
    }

    // Cuota estimada (puede ajustarse en backend si se requiere exactitud)
    const estimatedInstallment =
      Math.round((financedAmount / installments) * 100) / 100;

    const oldCreditBalance = Math.round(creditAvailable * 100) / 100;
    const newCreditBalance =
      Math.round((creditAvailable - financedAmount) * 100) / 100;

    return {
      payToday: Math.round(initialPayment * 100) / 100,
      installmentsCount: installments,
      estimatedInstallment,
      financedAmount: Math.round(financedAmount * 100) / 100,
      oldCreditBalance,
      newCreditBalance,
    };
  }

  /**
   * Reserve credit for a purchase when it moves to PENDING_INVOICE status
   * Creates a CREDIT_USED transaction to reduce available credit
   */
  static async reserveCreditForPurchase(
    purchaseId: number,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const db = tx || prisma;

    try {
      // If we're in a transaction, get purchase with payments from the transaction
      // to ensure we read the latest state (e.g., initial payment marked as completed)
      let purchase: any;
      if (tx) {
        purchase = await tx.purchase.findUnique({
          where: { id: purchaseId },
          include: {
            payments: true,
            financingType: true,
          },
        });
      } else {
        purchase = await PurchaseRepository.getPurchaseById(purchaseId);
      }

      if (!purchase) {
        throw new Error("Purchase not found");
      }

      // Skip credit reservation for subscription purchases
      const isSubscriptionPurchase =
        purchase.isForPlanSubscription === true ||
        purchase.isForPlanSubscription === "true" ||
        purchase.isForPlanSubscription === 1;

      if (isSubscriptionPurchase) {
        console.log(
          `[RESERVE_CREDIT] Skipping credit reservation for subscription purchase ${purchaseId}. Subscription purchases do not affect credit.`
        );
        return;
      }

      // Check if credit was already reserved for this purchase
      const existingTransaction = await db.creditTransaction.findFirst({
        where: {
          purchaseId: purchase.id,
          type: CreditTransactionType.CREDIT_USED,
        },
      });

      if (existingTransaction) {
        console.log(
          `Credit already reserved for purchase ${purchaseId}. Skipping.`
        );
        // Still update user credit fields to ensure they're current
        await CreditService.updateUserCreditFields(purchase.userId);
        return;
      }

      // Calculate financed amount (total - initial payment)
      const totalPrice = purchase.totalAmount.toNumber();
      let initialPayment = 0;

      // Try to get initial payment from payments
      // IMPORTANT: We use the amount from payments regardless of payment status
      // because the initial payment amount is fixed, even if not yet paid
      if (purchase.payments && purchase.payments.length > 0) {
        const initialPayments = purchase.payments.filter(
          (p: any) => p.isInitialPayment === true
        );
        if (initialPayments.length > 0) {
          initialPayment = initialPayments.reduce(
            (sum: number, p: any) => sum + p.amount.toNumber(),
            0
          );
          console.log(
            `[RESERVE_CREDIT] Found initial payment(s) for purchase ${purchaseId}:`,
            {
              initialPaymentsCount: initialPayments.length,
              initialPaymentAmount: initialPayment,
              initialPaymentsStatus: initialPayments.map((p: any) => ({
                id: p.id,
                status: p.status,
                amount: p.amount.toNumber(),
              })),
            }
          );
        }
      }

      // If no initial payments, try from purchase field
      if (initialPayment === 0 && purchase.initialPayment) {
        initialPayment = purchase.initialPayment.toNumber();
        console.log(
          `[RESERVE_CREDIT] Using initialPayment from purchase field: ${initialPayment}`
        );
      }

      // If still 0, calculate from financingType.initialPayment (percentage)
      if (initialPayment === 0 && purchase.financingType?.initialPayment) {
        const initialPaymentPercentage =
          purchase.financingType.initialPayment.toNumber();
        initialPayment = totalPrice * initialPaymentPercentage;
        console.log(
          `[RESERVE_CREDIT] Calculated initialPayment from financingType percentage: ${initialPayment} (${initialPaymentPercentage * 100}% of ${totalPrice})`
        );
      }

      const financedAmount = totalPrice - initialPayment;

      // Check if initial payment is already paid
      const initialPaymentPaid = purchase.payments?.some(
        (p: any) =>
          p.isInitialPayment === true && p.status === PaymentStatus.COMPLETED
      );

      console.log(
        `[RESERVE_CREDIT] Credit calculation for purchase ${purchaseId}:`,
        {
          totalPrice,
          initialPayment,
          financedAmount,
          initialPaymentPaid,
        }
      );

      // Get current credit state
      const creditInfo = await CreditService.calculateUserCredit(
        purchase.userId
      );
      let balanceBefore = creditInfo.creditAvailable;
      let balanceAfter = balanceBefore;

      // Reserve financed amount if > 0
      if (financedAmount > 0) {
        balanceAfter = balanceAfter.sub(new DecimalLib(financedAmount));

        // Check if user has enough credit for financed amount
        if (balanceAfter.lt(0)) {
          throw new Error(
            `Crédito insuficiente. Disponible: ${balanceBefore.toNumber()}, Necesario: ${financedAmount}`
          );
        }

        // Create credit transaction for financed amount
        const creditTransaction = await db.creditTransaction.create({
          data: {
            userId: purchase.userId,
            type: CreditTransactionType.CREDIT_USED,
            source: CreditTransactionSource.SYSTEM,
            amount: new DecimalLib(-financedAmount), // Negative for credit usage
            balanceBefore,
            balanceAfter,
            purchaseId: purchase.id,
            description: `Crédito reservado para compra #${purchase.id}`,
            tenantId: purchase.tenantId || undefined,
            branchId: purchase.branchId || undefined,
            metadata: {
              purchaseId: purchase.id,
              totalPrice,
              initialPayment,
              financedAmount,
              purchaseStatus: purchase.status,
              isFinancedAmount: true,
            },
          },
        });

        // Update balanceBefore for next transaction (initial payment)
        balanceBefore = balanceAfter;
      }

      // Reserve initial payment if it exists and is NOT paid yet
      if (initialPayment > 0 && !initialPaymentPaid) {
        // Check if initial payment credit was already reserved
        // Get all CREDIT_USED transactions for this purchase and check metadata
        const allCreditUsed = await db.creditTransaction.findMany({
          where: {
            purchaseId: purchase.id,
            type: CreditTransactionType.CREDIT_USED,
          },
        });

        const existingInitialReservation = allCreditUsed.find(
          (tx) => (tx.metadata as any)?.isInitialPaymentReservation === true
        );

        if (!existingInitialReservation) {
          balanceAfter = balanceBefore.sub(new DecimalLib(initialPayment));

          // Check if user has enough credit for initial payment reservation
          if (balanceAfter.lt(0)) {
            throw new Error(
              `Crédito insuficiente para reservar inicial. Disponible: ${balanceBefore.toNumber()}, Inicial requerida: ${initialPayment}`
            );
          }

          // Create credit transaction for initial payment reservation
          const initialPaymentTransaction = await db.creditTransaction.create({
            data: {
              userId: purchase.userId,
              type: CreditTransactionType.CREDIT_USED,
              source: CreditTransactionSource.SYSTEM,
              amount: new DecimalLib(-initialPayment), // Negative for credit usage
              balanceBefore,
              balanceAfter,
              purchaseId: purchase.id,
              description: `Crédito reservado para inicial pendiente de compra #${purchase.id}`,
              tenantId: purchase.tenantId || undefined,
              branchId: purchase.branchId || undefined,
              metadata: {
                purchaseId: purchase.id,
                totalPrice,
                initialPayment,
                purchaseStatus: purchase.status,
                isInitialPaymentReservation: true,
              },
            },
          });
        } else {
          console.log(
            `[RESERVE_CREDIT] Initial payment already reserved for purchase ${purchaseId}`
          );
        }
      } else if (initialPayment > 0 && initialPaymentPaid) {
        console.log(
          `[RESERVE_CREDIT] Initial payment already paid, no reservation needed for purchase ${purchaseId}`
        );
      }

      // If no credit reservation needed at all
      if (financedAmount <= 0 && (initialPayment <= 0 || initialPaymentPaid)) {
        return;
      }

      // Update user credit fields
      await CreditService.updateUserCreditFields(purchase.userId);

      console.log(
        `[RESERVE_CREDIT] User ${purchase.userId} credit fields updated after reserving credit for purchase ${purchase.id}`
      );
    } catch (error: any) {
      console.error(
        `Error reserving credit for purchase ${purchaseId}:`,
        error
      );
      throw new Error(
        `Error al reservar crédito: ${error.message || "Unknown error"}`
      );
    }
  }

  static async markInitialPaymentAsCompleted(purchaseId: number): Promise<any> {
    try {
      const purchase = await PurchaseRepository.getPurchaseById(purchaseId);
      if (!purchase) {
        throw new Error("Purchase not found");
      }
      const initialPayment = purchase.payments?.find(
        (p: any) => p.isInitialPayment === true
      );
      if (!initialPayment) {
        throw new Error("Initial payment not found");
      }
      return await prisma.payment.update({
        where: { id: initialPayment.id },
        data: { status: PaymentStatus.COMPLETED, paidAt: new Date() },
      });
    } catch (error: any) {
      console.error(
        `Error marking initial payment as completed for purchase ${purchaseId}:`,
        error
      );
      throw new Error(
        `Error al marcar inicial como completado: ${error.message || "Unknown error"}`
      );
    }
  }

  static async restoreCreditForPayment(
    paymentId: number,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const db = tx || prisma;

    try {
      const payment = await db.payment.findUnique({
        where: { id: paymentId },
        include: {
          purchase: true,
        },
      });

      if (!payment) {
        throw new Error("Payment not found");
      }

      // Skip for initial payments (they have their own release logic)
      if (payment.isInitialPayment === true) {
        console.log(
          `[RESTORE_CREDIT] Skipping credit restoration for initial payment ${paymentId}. Initial payments use releaseInitialPaymentCredit.`
        );
        return;
      }

      // Skip for subscription purchases (they don't affect credit)
      const isSubscriptionPurchase =
        payment.purchase?.isForPlanSubscription === true;

      if (isSubscriptionPurchase) {
        console.log(
          `[RESTORE_CREDIT] Skipping credit restoration for subscription payment ${paymentId}. Subscription payments do not affect credit.`
        );
        return;
      }

      // Check if credit was already restored for this payment
      const existingTransaction = await db.creditTransaction.findFirst({
        where: {
          paymentId: payment.id,
          type: CreditTransactionType.CREDIT_PAYMENT,
        },
      });

      if (existingTransaction) {
        console.log(
          `Credit already restored for payment ${paymentId}. Skipping.`
        );
        return;
      }

      // Get payment amount
      const paymentAmount =
        typeof payment.amount === "object" && payment.amount?.toNumber
          ? payment.amount.toNumber()
          : Number(payment.amount || 0);

      if (paymentAmount <= 0) {
        console.log(
          `[RESTORE_CREDIT] Payment ${paymentId} has amount 0 or negative. Skipping credit restoration.`
        );
        return;
      }

      // Get current credit state
      const creditInfo = await CreditService.calculateUserCredit(
        payment.userId
      );
      const balanceBefore = creditInfo.creditAvailable;
      const balanceAfter = balanceBefore.add(new DecimalLib(paymentAmount));

      // Create credit transaction for payment
      const creditTransaction = await db.creditTransaction.create({
        data: {
          userId: payment.userId,
          type: CreditTransactionType.CREDIT_PAYMENT,
          source: CreditTransactionSource.SYSTEM,
          amount: new DecimalLib(paymentAmount), // Positive for credit restoration
          balanceBefore,
          balanceAfter,
          paymentId: payment.id,
          purchaseId: payment.purchaseId || undefined,
          description: `Crédito restaurado por pago de cuota #${payment.id}`,
          tenantId: payment.tenantId || undefined,
          branchId: payment.branchId || undefined,
          metadata: {
            paymentId: payment.id,
            purchaseId: payment.purchaseId,
            paymentAmount,
            paymentDate: payment.paymentDate,
            isInitialPayment: false,
          },
        },
      });

      console.log(
        `[RESTORE_CREDIT] ✅ Credit restored for payment ${paymentId}:`,
        {
          paymentAmount,
          balanceBefore: balanceBefore.toNumber(),
          balanceAfter: balanceAfter.toNumber(),
          creditTransactionId: creditTransaction.id,
        }
      );

      // Update user credit fields
      await CreditService.updateUserCreditFields(payment.userId);
    } catch (error: any) {
      console.error(`Error restoring credit for payment ${paymentId}:`, error);
      throw new Error(
        `Error al restaurar crédito: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Release the credit that was reserved for an initial payment when it's marked as COMPLETED
   * Creates a CREDIT_REFUND transaction to restore the credit that was blocked for the initial payment
   */
  static async releaseInitialPaymentCredit(
    purchaseId: number,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const db = tx || prisma;

    try {
      const purchase = await PurchaseRepository.getPurchaseById(purchaseId);
      if (!purchase) {
        throw new Error("Purchase not found");
      }

      // Find the CREDIT_USED transaction for initial payment reservation
      const allCreditUsed = await db.creditTransaction.findMany({
        where: {
          purchaseId: purchase.id,
          type: CreditTransactionType.CREDIT_USED,
        },
        orderBy: { createdAt: "desc" },
      });

      console.log(
        `[RELEASE_INITIAL_CREDIT] Found ${allCreditUsed.length} CREDIT_USED transactions for purchase ${purchaseId}`,
        allCreditUsed.map((tx) => ({
          id: tx.id,
          amount: tx.amount.toNumber(),
          metadata: tx.metadata,
        }))
      );

      const initialPaymentReservation = allCreditUsed.find(
        (tx) => (tx.metadata as any)?.isInitialPaymentReservation === true
      );

      if (!initialPaymentReservation) {
        console.log(
          `[RELEASE_INITIAL_CREDIT] No initial payment credit reservation found for purchase ${purchaseId}. Nothing to release.`
        );
        console.log(
          `[RELEASE_INITIAL_CREDIT] Available transactions:`,
          allCreditUsed.map((tx) => ({
            id: tx.id,
            amount: tx.amount.toNumber(),
            hasInitialReservationFlag: !!(tx.metadata as any)
              ?.isInitialPaymentReservation,
            metadata: tx.metadata,
          }))
        );
        return;
      }

      console.log(
        `[RELEASE_INITIAL_CREDIT] Found initial payment reservation:`,
        {
          id: initialPaymentReservation.id,
          amount: initialPaymentReservation.amount.toNumber(),
          metadata: initialPaymentReservation.metadata,
        }
      );

      // Check if credit was already released
      const allRefunds = await db.creditTransaction.findMany({
        where: {
          purchaseId: purchase.id,
          type: CreditTransactionType.CREDIT_REFUND,
        },
      });

      const existingRefund = allRefunds.find(
        (tx) => (tx.metadata as any)?.isInitialPaymentRefund === true
      );

      if (existingRefund) {
        console.log(
          `Initial payment credit already released for purchase ${purchaseId}. Skipping.`
        );
        return;
      }

      // Get current credit state from the latest transaction within this transaction
      // This ensures we get the correct balance even if other transactions are being created
      const latestTransaction = await db.creditTransaction.findFirst({
        where: { userId: purchase.userId },
        orderBy: { createdAt: "desc" },
      });

      // Calculate balanceBefore from the latest transaction, or from credit limit if no transactions
      let balanceBefore: DecimalLib;
      if (latestTransaction) {
        balanceBefore = latestTransaction.balanceAfter;
        console.log(
          `[RELEASE_INITIAL_CREDIT] Using balance from latest transaction:`,
          {
            transactionId: latestTransaction.id,
            balanceAfter: latestTransaction.balanceAfter.toNumber(),
          }
        );
      } else {
        // If no transactions, get credit limit
        const creditInfo = await CreditService.calculateUserCredit(
          purchase.userId
        );
        balanceBefore = creditInfo.creditLimit;
        console.log(
          `[RELEASE_INITIAL_CREDIT] No transactions found, using credit limit:`,
          {
            creditLimit: balanceBefore.toNumber(),
          }
        );
      }

      const refundAmount = initialPaymentReservation.amount.abs(); // Make it positive
      const balanceAfter = balanceBefore.add(refundAmount);

      console.log(`[RELEASE_INITIAL_CREDIT] Balance calculation:`, {
        balanceBefore: balanceBefore.toNumber(),
        refundAmount: refundAmount.toNumber(),
        balanceAfter: balanceAfter.toNumber(),
      });

      // Create refund transaction
      await db.creditTransaction.create({
        data: {
          userId: purchase.userId,
          type: CreditTransactionType.CREDIT_REFUND,
          source: CreditTransactionSource.SYSTEM,
          amount: refundAmount, // Positive for refund
          balanceBefore,
          balanceAfter,
          purchaseId: purchase.id,
          description: `Crédito liberado: inicial pagada para compra #${purchase.id}`,
          tenantId: purchase.tenantId || undefined,
          branchId: purchase.branchId || undefined,
          metadata: {
            purchaseId: purchase.id,
            initialPayment: refundAmount.toNumber(),
            isInitialPaymentRefund: true,
            originalReservationId: initialPaymentReservation.id,
          },
        },
      });

      console.log(
        `[RELEASE_INITIAL_CREDIT] Initial payment credit released for purchase ${purchase.id}:`,
        {
          userId: purchase.userId,
          refundAmount: refundAmount.toNumber(),
          balanceBefore: balanceBefore.toNumber(),
          balanceAfter: balanceAfter.toNumber(),
        }
      );

      // Update user credit fields
      await CreditService.updateUserCreditFields(purchase.userId);
    } catch (error: any) {
      console.error(
        `Error releasing initial payment credit for purchase ${purchaseId}:`,
        error
      );
      throw new Error(
        `Error al liberar crédito de inicial: ${error.message || "Unknown error"}`
      );
    }
  }

  /**
   * Release credit for a purchase when it is cancelled
   * Creates a CREDIT_REFUND transaction to restore available credit
   */
  static async releaseCreditForPurchase(
    purchaseId: number,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const db = tx || prisma;

    try {
      const purchase = await PurchaseRepository.getPurchaseById(purchaseId);
      if (!purchase) {
        throw new Error("Purchase not found");
      }

      // Find all CREDIT_USED transactions for this purchase (both financed amount and initial payment)
      const creditUsedTransactions = await db.creditTransaction.findMany({
        where: {
          purchaseId: purchase.id,
          type: CreditTransactionType.CREDIT_USED,
        },
        orderBy: { createdAt: "asc" },
      });

      if (creditUsedTransactions.length === 0) {
        console.log(
          `No credit reservation found for purchase ${purchaseId}. Nothing to release.`
        );
        return;
      }

      // Get current credit state
      const creditInfo = await CreditService.calculateUserCredit(
        purchase.userId
      );
      let balanceBefore = creditInfo.creditAvailable;

      // Release each credit reservation (financed amount and initial payment if exists)
      for (const creditUsedTransaction of creditUsedTransactions) {
        // Check if this specific transaction was already refunded
        const isInitialPaymentReservation =
          (creditUsedTransaction.metadata as any)
            ?.isInitialPaymentReservation === true;

        // Check if this transaction was already refunded
        const allRefunds = await db.creditTransaction.findMany({
          where: {
            purchaseId: purchase.id,
            type: CreditTransactionType.CREDIT_REFUND,
          },
        });

        const existingRefund = allRefunds.find((refund) => {
          const refundMeta = refund.metadata as any;
          return (
            refundMeta?.originalReservationId === creditUsedTransaction.id ||
            (isInitialPaymentReservation &&
              refundMeta?.isInitialPaymentRefund === true &&
              refundMeta?.originalReservationId === creditUsedTransaction.id)
          );
        });

        if (existingRefund) {
          console.log(
            `Credit transaction ${creditUsedTransaction.id} already refunded for purchase ${purchaseId}. Skipping.`
          );
          continue;
        }

        const refundAmount = creditUsedTransaction.amount.abs(); // Make it positive
        const balanceAfter = balanceBefore.add(refundAmount);

        // Create refund transaction
        await db.creditTransaction.create({
          data: {
            userId: purchase.userId,
            type: CreditTransactionType.CREDIT_REFUND,
            source: CreditTransactionSource.SYSTEM,
            amount: refundAmount, // Positive for refund
            balanceBefore,
            balanceAfter,
            purchaseId: purchase.id,
            description: isInitialPaymentReservation
              ? `Crédito liberado: inicial cancelada para compra #${purchase.id}`
              : `Crédito liberado por cancelación de compra #${purchase.id}`,
            tenantId: purchase.tenantId || undefined,
            branchId: purchase.branchId || undefined,
            metadata: {
              purchaseId: purchase.id,
              refundAmount: refundAmount.toNumber(),
              originalReservationId: creditUsedTransaction.id,
              purchaseStatus: purchase.status,
              ...(isInitialPaymentReservation && {
                isInitialPaymentRefund: true,
              }),
            },
          },
        });

        console.log(
          `[RELEASE_CREDIT] Credit refund created for purchase ${purchase.id}:`,
          {
            transactionId: creditUsedTransaction.id,
            refundAmount: refundAmount.toNumber(),
            isInitialPayment: isInitialPaymentReservation,
            balanceBefore: balanceBefore.toNumber(),
            balanceAfter: balanceAfter.toNumber(),
          }
        );

        // Update balanceBefore for next transaction
        balanceBefore = balanceAfter;
      }

      // IMPORTANT: Also reverse any CREDIT_PAYMENT transactions for payments of this purchase
      // When a purchase is deleted, we need to reverse the credit that was restored when payments were made
      const creditPaymentTransactions = await db.creditTransaction.findMany({
        where: {
          purchaseId: purchase.id,
          type: CreditTransactionType.CREDIT_PAYMENT,
        },
        orderBy: { createdAt: "asc" },
      });

      if (creditPaymentTransactions.length > 0) {
        console.log(
          `[RELEASE_CREDIT] Found ${creditPaymentTransactions.length} CREDIT_PAYMENT transactions to reverse for purchase ${purchaseId}`
        );

        // Get current credit state (after releasing CREDIT_USED)
        // balanceBefore is the final balance after all CREDIT_REFUND transactions
        let currentBalance = balanceBefore;

        for (const creditPaymentTx of creditPaymentTransactions) {
          // Check if this payment credit was already reversed
          // We need to check all CREDIT_USED transactions and look in metadata
          const allCreditUsed = await db.creditTransaction.findMany({
            where: {
              purchaseId: purchase.id,
              type: CreditTransactionType.CREDIT_USED,
            },
          });

          const existingReversal = allCreditUsed.find((tx) => {
            const meta = tx.metadata as any;
            return (
              meta?.reversedCreditPaymentId === creditPaymentTx.id &&
              meta?.isPurchaseDeletion === true
            );
          });

          if (existingReversal) {
            console.log(
              `[RELEASE_CREDIT] Credit payment transaction ${creditPaymentTx.id} already reversed. Skipping.`
            );
            continue;
          }

          // Reverse the credit payment by creating a CREDIT_USED transaction
          // This effectively "undoes" the credit restoration
          const reversalAmount = creditPaymentTx.amount; // This is already positive
          const balanceAfterReversal = currentBalance.sub(reversalAmount);

          await db.creditTransaction.create({
            data: {
              userId: purchase.userId,
              type: CreditTransactionType.CREDIT_USED,
              source: CreditTransactionSource.SYSTEM,
              amount: new DecimalLib(-reversalAmount), // Negative to reduce credit
              balanceBefore: currentBalance,
              balanceAfter: balanceAfterReversal,
              purchaseId: purchase.id,
              paymentId: creditPaymentTx.paymentId || undefined,
              description: `Crédito revertido: eliminación de compra #${purchase.id} (reversión de pago de cuota)`,
              tenantId: purchase.tenantId || undefined,
              branchId: purchase.branchId || undefined,
              metadata: {
                purchaseId: purchase.id,
                reversedCreditPaymentId: creditPaymentTx.id,
                originalPaymentId: creditPaymentTx.paymentId,
                reversalAmount: reversalAmount.toNumber(),
                isPurchaseDeletion: true,
              },
            },
          });

          console.log(
            `[RELEASE_CREDIT] Reversed credit payment transaction ${creditPaymentTx.id}:`,
            {
              reversalAmount: reversalAmount.toNumber(),
              balanceBefore: currentBalance.toNumber(),
              balanceAfter: balanceAfterReversal.toNumber(),
            }
          );

          currentBalance = balanceAfterReversal;
        }
      }

      // Update user credit fields
      await CreditService.updateUserCreditFields(purchase.userId);
    } catch (error: any) {
      console.error(
        `Error releasing credit for purchase ${purchaseId}:`,
        error
      );
      throw new Error(
        `Error al liberar crédito: ${error.message || "Unknown error"}`
      );
    }
  }
}
