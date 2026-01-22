import prisma from "../../prisma/client";
import { CreditStatus, CreditTransactionType, Payment } from "@prisma/client";
import { Decimal as DecimalLib } from "@prisma/client/runtime/library";

export class CreditService {
  /**
   * Calculate user credit from transactions
   * Returns the current credit state based on the latest transaction
   */
  static async calculateUserCredit(userId: number): Promise<{
    creditLimit: any;
    creditUsed: any;
    creditAvailable: any;
    creditStatus: CreditStatus | null;
    hasActiveCredit: boolean;
    lastCreditTransactionAt: Date | null;
  }> {
    // Get the latest credit transaction to get current balance
    const latestTransaction = await prisma.creditTransaction.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    // Get all CREDIT_GRANTED transactions to calculate total limit
    const grantedTransactions = await prisma.creditTransaction.findMany({
      where: {
        userId,
        type: CreditTransactionType.CREDIT_GRANTED,
      },
    });

    // Calculate total credit limit from granted transactions
    let creditLimit = new DecimalLib(0);
    for (const tx of grantedTransactions) {
      creditLimit = creditLimit.add(tx.amount);
    }

    // Get reduced transactions
    const reducedTransactions = await prisma.creditTransaction.findMany({
      where: {
        userId,
        type: CreditTransactionType.CREDIT_REDUCED,
      },
    });

    // Subtract reduced amounts
    for (const tx of reducedTransactions) {
      creditLimit = creditLimit.sub(tx.amount);
    }

    // Current available credit from latest transaction, or limit if no transactions
    const creditAvailable = latestTransaction
      ? latestTransaction.balanceAfter
      : creditLimit;

    // Credit used = limit - available
    const creditUsed = creditLimit.sub(creditAvailable);

    // Determine status based on latest transaction or default
    let creditStatus: CreditStatus | null = null;
    if (latestTransaction) {
      // Check if there's a status-changing transaction
      const statusTransaction = await prisma.creditTransaction.findFirst({
        where: {
          userId,
          type: {
            in: [
              CreditTransactionType.CREDIT_SUSPENDED,
              CreditTransactionType.CREDIT_REACTIVATED,
              CreditTransactionType.CREDIT_EXPIRED,
            ],
          },
        },
        orderBy: { createdAt: "desc" },
      });

      if (statusTransaction) {
        if (statusTransaction.type === CreditTransactionType.CREDIT_SUSPENDED) {
          creditStatus = CreditStatus.SUSPENDED;
        } else if (
          statusTransaction.type === CreditTransactionType.CREDIT_REACTIVATED
        ) {
          creditStatus = CreditStatus.ACTIVE;
        } else if (
          statusTransaction.type === CreditTransactionType.CREDIT_EXPIRED
        ) {
          creditStatus = CreditStatus.EXPIRED;
        }
      } else {
        // Default to ACTIVE if credit limit > 0
        creditStatus = creditLimit.gt(0)
          ? CreditStatus.ACTIVE
          : CreditStatus.CANCELLED;
      }
    }

    // Has active credit if status is ACTIVE and available credit > 0
    const hasActiveCredit =
      creditStatus === CreditStatus.ACTIVE &&
      creditAvailable.gt(0) &&
      creditLimit.gt(0);

    return {
      creditLimit,
      creditUsed,
      creditAvailable,
      creditStatus,
      hasActiveCredit,
      lastCreditTransactionAt: latestTransaction?.createdAt || null,
    };
  }

  /**
   * Update user credit fields in database
   * Call this after any credit transaction
   */
  static async updateUserCreditFields(userId: number): Promise<void> {
    const creditInfo = await this.calculateUserCredit(userId);

    await prisma.user.update({
      where: { id: userId },
      data: {
        hasActiveCredit: creditInfo.hasActiveCredit,
        creditLimit: creditInfo.creditLimit,
        creditUsed: creditInfo.creditUsed,
        creditAvailable: creditInfo.creditAvailable,
        creditStatus: creditInfo.creditStatus,
        lastCreditTransactionAt: creditInfo.lastCreditTransactionAt,
      },
    });
  }

  /**
   * Check if user has active credit
   * Quick helper method
   */
  static async hasActiveCredit(userId: number): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { hasActiveCredit: true },
    });

    return user?.hasActiveCredit || false;
  }

  /**
   * Get user credit summary
   * Returns current credit state
   */
  static async getUserCreditSummary(userId: number): Promise<{
    hasActiveCredit: boolean;
    creditLimit: number;
    creditUsed: number;
    creditAvailable: number;
    creditStatus: CreditStatus | null;
  }> {
    const creditInfo = await this.calculateUserCredit(userId);

    return {
      hasActiveCredit: creditInfo.hasActiveCredit,
      creditLimit: creditInfo.creditLimit.toNumber(),
      creditUsed: creditInfo.creditUsed.toNumber(),
      creditAvailable: creditInfo.creditAvailable.toNumber(),
      creditStatus: creditInfo.creditStatus,
    };
  }

  /**
   * Get complete credit information for authenticated user
   * Returns all credit-related information similar to /me but credit-focused
   */
  static async getUserCreditInfo(userId: number): Promise<{
    // Credit basics
    hasActiveCredit: boolean;
    creditLimit: number;
    creditUsed: number;
    creditAvailable: number;
    creditStatus: CreditStatus | null;
    lastCreditTransactionAt: Date | null;

    // Payment information
    outstandingBalance: number;
    hasPassDuePayments: boolean;
    pendingPayment: Payment | null;
    overduePayment: Payment | null;
    nextPayment: Payment | null;
    nextPaymentDate: string | null;
  }> {
    const creditInfo = await this.calculateUserCredit(userId);

    // Import UserService dynamically to avoid circular dependency
    const { UserService } = await import("../user/user.service");

    // Get payment information
    const outstandingBalance = await UserService.getOutstandingBalance(userId);
    const hasPassDuePayments = await UserService.hasPassDuePayments(userId);
    const pendingPayment = await UserService.userPendingPayment(userId);
    const overduePayment = await UserService.userOverduePayment(userId);
    const nextPayment = await UserService.getNextPayment(userId);

    return {
      hasActiveCredit: creditInfo.hasActiveCredit,
      creditLimit: creditInfo.creditLimit.toNumber(),
      creditUsed: creditInfo.creditUsed.toNumber(),
      creditAvailable: creditInfo.creditAvailable.toNumber(),
      creditStatus: creditInfo.creditStatus,
      lastCreditTransactionAt: creditInfo.lastCreditTransactionAt,
      outstandingBalance,
      hasPassDuePayments,
      pendingPayment,
      overduePayment,
      nextPayment,
      nextPaymentDate: nextPayment?.paymentDate
        ? nextPayment.paymentDate.toISOString()
        : null,
    };
  }

  /**
   * Get all credit movements for a user
   * Returns formatted credit transactions with purchase and payment information
   * Ordered by date (most recent first)
   */
  static async getUserCreditMovements(
    userId: number,
    options?: {
      limit?: number;
      offset?: number;
    }
  ): Promise<
    Array<{
      id: number;
      type: string;
      amount: number; // Negative for debits (purchases), positive for credits (payments)
      description: string;
      status: string;
      date: string; // ISO date string
      purchase?: {
        id: number;
        totalAmount: number;
        status: string;
        store?: {
          id: number;
          name: string;
        } | null;
        product?: {
          id: number;
          name: string;
        } | null;
        device?: {
          id: number;
          name: string;
        } | null;
      } | null;
      payment?: {
        id: number;
        amount: number;
        status: string;
        paymentDate: string;
      } | null;
      balanceAfter: number;
      createdAt: string;
    }>
  > {
    const transactions = await prisma.creditTransaction.findMany({
      where: {
        userId,
        // Only include relevant transaction types for movements
        type: {
          in: [
            CreditTransactionType.CREDIT_USED, // Compras
            CreditTransactionType.CREDIT_REFUND, // Cancelaciones
            CreditTransactionType.CREDIT_PAYMENT, // Pagos de cuotas
            CreditTransactionType.CREDIT_GRANTED, // Asignaciones de crédito
          ],
        },
      },
      include: {
        purchase: {
          include: {
            store: {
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
            device: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        payment: {
          select: {
            id: true,
            amount: true,
            status: true,
            paymentDate: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: options?.limit || 100,
      skip: options?.offset || 0,
    });

    return transactions.map((tx) => {
      const amount = tx.amount.toNumber();
      let description = tx.description || "";
      let status = "";
      let movementType = "";

      // Determine movement type and status based on transaction type
      switch (tx.type) {
        case CreditTransactionType.CREDIT_USED:
          movementType = "purchase";
          if (tx.purchase) {
            const storeName = tx.purchase.store?.name || "IVOO";
            const location =
              storeName.includes("APP") || storeName.includes("App")
                ? "IVOO APP"
                : `Tienda ${storeName}`;
            description = `Compra en ${location}`;
            status =
              tx.purchase.status === "IN_PROGRESS" ||
              tx.purchase.status === "COMPLETED"
                ? "Compra Exitosa"
                : "Compra Pendiente";
          } else {
            description = description || "Compra";
            status = "Compra Exitosa";
          }
          break;

        case CreditTransactionType.CREDIT_PAYMENT:
          movementType = "payment";
          description = "Abono de cuota";
          status =
            tx.payment?.status === "COMPLETED"
              ? "Abono Exitoso"
              : "Abono Pendiente";
          break;

        case CreditTransactionType.CREDIT_REFUND:
          movementType = "refund";
          description = "Reembolso de compra";
          status = "Reembolso Exitoso";
          break;

        case CreditTransactionType.CREDIT_GRANTED:
          movementType = "credit_granted";
          description = description || "Asignación de crédito";
          status = "Crédito Asignado";
          break;

        default:
          movementType = "other";
          description = description || "Movimiento de crédito";
          status = "Completado";
      }

      // Format amount: negative for purchases/debits, positive for payments/credits
      let formattedAmount = amount;
      if (tx.type === CreditTransactionType.CREDIT_USED) {
        // CREDIT_USED already has negative amount, but we want to show it as negative
        formattedAmount = Math.abs(amount) * -1;
      } else if (tx.type === CreditTransactionType.CREDIT_PAYMENT) {
        // CREDIT_PAYMENT should be positive (credit back to user)
        formattedAmount = Math.abs(amount);
      } else {
        // CREDIT_REFUND and CREDIT_GRANTED are positive
        formattedAmount = Math.abs(amount);
      }

      return {
        id: tx.id,
        type: movementType,
        amount: formattedAmount, // Negative for purchases, positive for payments
        description,
        status,
        date: tx.createdAt.toISOString(),
        purchase: tx.purchase
          ? {
              id: tx.purchase.id,
              totalAmount: tx.purchase.totalAmount.toNumber(),
              status: tx.purchase.status,
              store: tx.purchase.store || null,
              product: tx.purchase.product || null,
              device: tx.purchase.device || null,
            }
          : null,
        payment: tx.payment
          ? {
              id: tx.payment.id,
              amount: tx.payment.amount.toNumber(),
              status: tx.payment.status,
              paymentDate: tx.payment.paymentDate.toISOString(),
            }
          : null,
        balanceAfter: tx.balanceAfter.toNumber(),
        createdAt: tx.createdAt.toISOString(),
      };
    });
  }
}
