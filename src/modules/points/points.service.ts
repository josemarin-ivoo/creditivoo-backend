import prisma from "../../prisma/client";
import { PointTransactionType, PointSource, Prisma } from "@prisma/client";
import { Decimal as DecimalLib } from "@prisma/client/runtime/library";

export class PointsService {
  /**
   * Get default point rules if not configured
   */
  private static getDefaultRules(): Record<string, { points: number }> {
    return {
      PAYMENT_EARLY: { points: 20 },
      PAYMENT_ON_TIME: { points: 10 },
      HIGH_INITIAL_PAYMENT: { points: 10 },
      PURCHASE_COMPLETED: { points: 40 },
      PURCHASE_STARTED: { points: 15 }, // Points for starting a purchase
    };
  }

  /**
   * Get point configuration (global, no tenant-specific)
   */
  static async getPointConfig() {
    // Try to find first PointConfig (global configuration)
    const config = await prisma.pointConfig.findFirst({
      orderBy: { createdAt: "asc" },
    });

    if (!config) {
      return {
        isEnabled: true,
        rules: this.getDefaultRules(),
        experienceEnabled: true,
        experienceMultiplier: new DecimalLib(1.0),
        pointsExpireAfterDays: null,
      };
    }

    return {
      isEnabled: config.isEnabled,
      rules: (config.rules as any) || this.getDefaultRules(),
      experienceEnabled: config.experienceEnabled,
      experienceMultiplier: config.experienceMultiplier,
      pointsExpireAfterDays: config.pointsExpireAfterDays,
    };
  }

  /**
   * Award points to a user for a specific action
   */
  static async awardPoints(
    userId: number,
    actionType: string,
    metadata?: any,
    tx?: Prisma.TransactionClient
  ): Promise<any> {
    const client = tx || prisma;

    try {
      // Get user to check current points
      const user = await client.user.findUnique({
        where: { id: userId },
        select: { currentPoints: true },
      });

      if (!user) {
        throw new Error("User not found");
      }

      // Get point configuration (global)
      const config = await this.getPointConfig();

      if (!config.isEnabled) {
        console.log(`[POINTS] Points system disabled`);
        return null;
      }

      // Get points for this action
      const rules = config.rules as Record<string, { points: number }>;
      const actionRule = rules[actionType];

      if (!actionRule || !actionRule.points) {
        return null;
      }

      const pointsToAward =
        actionType === "HIGH_INITIAL_PAYMENT"
          ? metadata.points
          : actionRule.points;

      // Check for duplicate transaction (idempotence)
      const existingTransaction = await client.pointTransaction.findFirst({
        where: {
          userId,
          actionType,
          type: PointTransactionType.POINTS_EARNED,
          ...(metadata?.paymentId && { paymentId: metadata.paymentId }),
          ...(metadata?.purchaseId && { purchaseId: metadata.purchaseId }),
        },
      });

      if (existingTransaction) {
        console.log(
          `[POINTS] Points already awarded for ${actionType} (transaction ${existingTransaction.id})`
        );
        return existingTransaction;
      }

      // Get current balance
      const currentBalance = user.currentPoints || 0;
      const newBalance = currentBalance + pointsToAward;

      // Calculate experience points if enabled
      let experiencePoints = 0;
      if (config.experienceEnabled) {
        experiencePoints = Math.floor(
          pointsToAward * config.experienceMultiplier.toNumber()
        );
      }

      // Create transaction
      const transaction = await client.pointTransaction.create({
        data: {
          userId,
          type: PointTransactionType.POINTS_EARNED,
          points: pointsToAward,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
          source: PointSource.SYSTEM,
          actionType,
          description: this.getActionDescription(actionType, metadata),
          purchaseId: metadata?.purchaseId,
          paymentId: metadata?.paymentId,
          metadata: metadata || {},
        },
      });

      // Update user points fields
      await this.updateUserPointsFields(userId, tx);

      console.log(
        `[POINTS] Awarded ${pointsToAward} points to user ${userId} for ${actionType}. New balance: ${newBalance}`
      );

      return transaction;
    } catch (error: any) {
      console.error(`[POINTS] Error awarding points:`, error);
      throw error;
    }
  }

  /**
   * Get action description for transaction
   */
  private static getActionDescription(
    actionType: string,
    metadata?: any
  ): string {
    const descriptions: Record<string, string> = {
      PAYMENT_EARLY: `Pago anticipado${metadata?.daysEarly ? ` (${metadata.daysEarly} días antes)` : ""}`,
      PAYMENT_ON_TIME: "Pago puntual",
      HIGH_INITIAL_PAYMENT: "Plan con mayor pago inicial",
      PURCHASE_COMPLETED: "Compra completamente pagada",
      FINANCING_TYPE_SELECTED: `Puntos por seleccionar plan${metadata?.financingTypeName ? `: ${metadata.financingTypeName}` : ""}`,
    };

    return descriptions[actionType] || `Puntos por ${actionType}`;
  }

  /**
   * Award points for early payment
   * Compares paidAt with paymentDate to determine if payment was early
   */
  static async awardPointsForPayment(
    paymentId: number,
    tx?: Prisma.TransactionClient
  ): Promise<any> {
    const client = tx || prisma;

    try {
      // Get payment with purchase info
      const payment = await client.payment.findUnique({
        where: { id: paymentId },
        include: {
          purchase: {
            include: {
              financingType: true,
            },
          },
        },
      });

      if (!payment || !payment.paidAt) {
        return null; // Payment not completed yet
      }

      // Skip initial payments for early payment points
      if (payment.isInitialPayment) {
        return null;
      }

      const paymentDate = new Date(payment.paymentDate);
      const paidAt = new Date(payment.paidAt);

      // Calculate days difference (positive = early, negative = late)
      const daysDifference = Math.floor(
        (paymentDate.getTime() - paidAt.getTime()) / (1000 * 60 * 60 * 24)
      );

      // Award points for early payment (paid before paymentDate)
      if (daysDifference > 0) {
        return await this.awardPoints(
          payment.userId,
          "PAYMENT_EARLY",
          {
            paymentId: payment.id,
            purchaseId: payment.purchaseId,
            daysEarly: daysDifference,
            paymentDate: payment.paymentDate,
            paidAt: payment.paidAt,
          },
          tx
        );
      } else if (daysDifference === 0) {
        // Award points for on-time payment (paid on the same day)
        return await this.awardPoints(
          payment.userId,
          "PAYMENT_ON_TIME",
          {
            paymentId: payment.id,
            purchaseId: payment.purchaseId,
            paymentDate: payment.paymentDate,
            paidAt: payment.paidAt,
          },
          tx
        );
      }

      return null; // Payment was late, no points
    } catch (error: any) {
      console.error(
        `[POINTS] Error awarding points for payment ${paymentId}:`,
        error
      );
      // Don't throw, just log - we don't want to fail payment completion
      return null;
    }
  }

  /**
   * Award points when purchase is completed (all payments done)
   */
  static async awardPointsForPurchaseCompletion(
    purchaseId: number,
    tx?: Prisma.TransactionClient
  ): Promise<any> {
    const client = tx || prisma;

    try {
      // Get purchase with user and financing type
      const purchase = await client.purchase.findUnique({
        where: { id: purchaseId },
        include: {
          financingType: true,
        },
      });

      if (!purchase) {
        return null;
      }

      // Award points for completing purchase
      return await this.awardPoints(
        purchase.userId,
        "PURCHASE_COMPLETED",
        {
          purchaseId: purchase.id,
          totalAmount: purchase.totalAmount,
          financingTypeId: purchase.financingTypeId,
          financingTypeName: purchase.financingType?.name,
        },
        tx
      );
    } catch (error: any) {
      console.error(
        `[POINTS] Error awarding points for purchase completion ${purchaseId}:`,
        error
      );
      // Don't throw, just log
      return null;
    }
  }

  /**
   * Award points for selecting a financing type
   * Called when a purchase is created with a financing type that has points configured
   */
  static async awardPointsForFinancingType(
    purchaseId: number,
    tx?: Prisma.TransactionClient
  ): Promise<any> {
    const client = tx || prisma;

    try {
      // Get purchase with financing type
      const purchase = await client.purchase.findUnique({
        where: { id: purchaseId },
        include: {
          financingType: true,
        },
      });

      if (!purchase || !purchase.financingTypeId || !purchase.financingType) {
        return null;
      }

      const financingType = purchase.financingType;

      // Check if financing type has points configured
      if (!financingType.points || financingType.points <= 0) {
        return null;
      }

      // Get point configuration to check if system is enabled
      const config = await this.getPointConfig();

      if (!config.isEnabled) {
        return null;
      }

      // Check for duplicate transaction (idempotence)
      const existingTransaction = await client.pointTransaction.findFirst({
        where: {
          userId: purchase.userId,
          actionType: "FINANCING_TYPE_SELECTED",
          type: PointTransactionType.POINTS_EARNED,
          purchaseId: purchase.id,
        },
      });

      if (existingTransaction) {
        console.log(
          `[POINTS] Points already awarded for financing type selection (purchase ${purchaseId})`
        );
        return existingTransaction;
      }

      // Get user to check current balance
      const user = await client.user.findUnique({
        where: { id: purchase.userId },
        select: { currentPoints: true },
      });

      if (!user) {
        return null;
      }

      const pointsToAward = financingType.points;
      const currentBalance = user.currentPoints || 0;
      const newBalance = currentBalance + pointsToAward;

      // Calculate experience points if enabled
      let experiencePoints = 0;
      if (config.experienceEnabled) {
        experiencePoints = Math.floor(
          pointsToAward * config.experienceMultiplier.toNumber()
        );
      }

      // Create transaction with custom points amount
      const transaction = await client.pointTransaction.create({
        data: {
          userId: purchase.userId,
          type: PointTransactionType.POINTS_EARNED,
          points: pointsToAward,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
          source: PointSource.SYSTEM,
          actionType: "FINANCING_TYPE_SELECTED",
          description: this.getActionDescription("FINANCING_TYPE_SELECTED", {
            financingTypeName: financingType.name,
            points: pointsToAward,
          }),
          purchaseId: purchase.id,
          metadata: {
            financingTypeId: financingType.id,
            financingTypeName: financingType.name,
            points: pointsToAward,
          },
        },
      });

      // Update user points fields
      await this.updateUserPointsFields(purchase.userId, tx);

      console.log(
        `[POINTS] Awarded ${pointsToAward} points to user ${purchase.userId} for selecting financing type "${financingType.name}" (purchase ${purchaseId}). New balance: ${newBalance}`
      );

      return transaction;
    } catch (error: any) {
      console.error(
        `[POINTS] Error awarding points for financing type (purchase ${purchaseId}):`,
        error
      );
      // Don't throw, just log
      return null;
    }
  }

  /**
   * Update user points fields (denormalized)
   */
  static async updateUserPointsFields(
    userId: number,
    tx?: Prisma.TransactionClient
  ): Promise<void> {
    const client = tx || prisma;

    try {
      // Get latest transaction to get current balance
      const latestTransaction = await client.pointTransaction.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });

      // Calculate total points (sum of all POINTS_EARNED)
      const totalPointsResult = await client.pointTransaction.aggregate({
        where: {
          userId,
          type: PointTransactionType.POINTS_EARNED,
        },
        _sum: {
          points: true,
        },
      });

      const totalPoints = totalPointsResult._sum.points || 0;

      // Calculate total spent (sum of all POINTS_SPENT)
      const totalSpentResult = await client.pointTransaction.aggregate({
        where: {
          userId,
          type: PointTransactionType.POINTS_SPENT,
        },
        _sum: {
          points: true,
        },
      });

      const totalSpent = Math.abs(totalSpentResult._sum.points || 0);

      // Current points = total earned - total spent
      const currentPoints = totalPoints - totalSpent;

      // Calculate experience points and level
      const experienceResult = await client.pointTransaction.aggregate({
        where: {
          userId,
          type: PointTransactionType.POINTS_EARNED,
        },
        _sum: {
          points: true,
        },
      });

      const experiencePoints = experienceResult._sum.points || 0;
      const experienceLevel = this.calculateLevel(experiencePoints);

      // Get last points earned date
      const lastPointsEarned = await client.pointTransaction.findFirst({
        where: {
          userId,
          type: PointTransactionType.POINTS_EARNED,
        },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });

      // Update user
      await client.user.update({
        where: { id: userId },
        data: {
          totalPoints,
          currentPoints,
          experiencePoints,
          experienceLevel,
          lastPointsEarnedAt: lastPointsEarned?.createdAt || null,
        },
      });
    } catch (error: any) {
      console.error(
        `[POINTS] Error updating user points fields for user ${userId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Calculate user level based on experience points
   */
  private static calculateLevel(experiencePoints: number): number {
    const levels = [
      { level: 1, expRequired: 0 },
      { level: 2, expRequired: 500 },
      { level: 3, expRequired: 1500 },
      { level: 4, expRequired: 3000 },
      { level: 5, expRequired: 5000 },
      { level: 6, expRequired: 8000 },
      { level: 7, expRequired: 12000 },
      { level: 8, expRequired: 17000 },
      { level: 9, expRequired: 23000 },
      { level: 10, expRequired: 30000 },
    ];

    // Find the highest level the user has reached
    let userLevel = 1;
    for (const level of levels) {
      if (experiencePoints >= level.expRequired) {
        userLevel = level.level;
      } else {
        break;
      }
    }

    return userLevel;
  }

  /**
   * Get action icon based on action type
   */
  private static getActionIcon(actionType: string): string {
    const icons: Record<string, string> = {
      PAYMENT_EARLY: "hourglass",
      PAYMENT_ON_TIME: "hourglass",
      HIGH_INITIAL_PAYMENT: "bills",
      PURCHASE_COMPLETED: "gem",
    };
    return icons[actionType] || "star";
  }

  /**
   * Get user points information with recent transactions
   */
  static async getUserPoints(userId: number): Promise<{
    totalPoints: number;
    currentPoints: number;
    experienceLevel: number;
    experiencePoints: number;
    nextLevelExp: number;
    expToNextLevel: number;
    levelProgress: number;
    lastPointsEarnedAt: Date | null;
    recentTransactions: Array<{
      id: number;
      amount: number;
      date: string;
      reason: string;
      icon: string;
      gemType: "green" | "purple";
    }>;
  }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        totalPoints: true,
        currentPoints: true,
        experienceLevel: true,
        experiencePoints: true,
        lastPointsEarnedAt: true,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Calculate next level requirements
    const levels = [
      { level: 1, expRequired: 0 },
      { level: 2, expRequired: 500 },
      { level: 3, expRequired: 1500 },
      { level: 4, expRequired: 3000 },
      { level: 5, expRequired: 5000 },
      { level: 6, expRequired: 8000 },
      { level: 7, expRequired: 12000 },
      { level: 8, expRequired: 17000 },
      { level: 9, expRequired: 23000 },
      { level: 10, expRequired: 30000 },
    ];

    const currentLevel = user.experienceLevel || 1;
    const nextLevel = levels.find((l) => l.level === currentLevel + 1);
    const currentLevelData = levels.find((l) => l.level === currentLevel);

    const nextLevelExp = nextLevel?.expRequired || 30000;
    const currentLevelExp = currentLevelData?.expRequired || 0;
    const expToNextLevel = nextLevelExp - (user.experiencePoints || 0);
    const levelProgress =
      nextLevel && currentLevelData
        ? Math.round(
            (((user.experiencePoints || 0) - currentLevelExp) /
              (nextLevelExp - currentLevelExp)) *
              100
          )
        : 100;

    // Get recent transactions (last 10)
    const recentTransactionsData = await prisma.pointTransaction.findMany({
      where: {
        userId,
        type: PointTransactionType.POINTS_EARNED,
      },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        points: true,
        actionType: true,
        description: true,
        createdAt: true,
      },
    });

    // Format recent transactions
    const recentTransactions = recentTransactionsData.map((tx) => {
      // Determine gem type: purple for PURCHASE_COMPLETED, green for others
      const gemType: "green" | "purple" =
        tx.actionType === "PURCHASE_COMPLETED" ? "purple" : "green";

      // Get reason text
      let reason = tx.description || "";
      if (!reason && tx.actionType) {
        const reasons: Record<string, string> = {
          PAYMENT_EARLY: "Por pagar tus cuotas antes de tiempo",
          PAYMENT_ON_TIME: "Por pagar tus cuotas a tiempo",
          HIGH_INITIAL_PAYMENT: "Por elegir plan con mayor pago inicial",
          PURCHASE_COMPLETED: "Compra especial",
        };
        reason = reasons[tx.actionType] || `Puntos por ${tx.actionType}`;
      }

      return {
        id: tx.id,
        amount: tx.points,
        date: tx.createdAt.toISOString().split("T")[0], // YYYY-MM-DD format
        reason,
        icon: this.getActionIcon(tx.actionType || ""),
        gemType,
      };
    });

    return {
      totalPoints: user.totalPoints || 0,
      currentPoints: user.currentPoints || 0,
      experienceLevel: user.experienceLevel || 1,
      experiencePoints: user.experiencePoints || 0,
      nextLevelExp,
      expToNextLevel: Math.max(0, expToNextLevel),
      levelProgress: Math.min(100, Math.max(0, levelProgress)),
      lastPointsEarnedAt: user.lastPointsEarnedAt,
      recentTransactions,
    };
  }

  /**
   * Get user point transactions
   */
  static async getUserTransactions(
    userId: number,
    options?: {
      limit?: number;
      offset?: number;
      type?: PointTransactionType;
    }
  ) {
    const transactions = await prisma.pointTransaction.findMany({
      where: {
        userId,
        ...(options?.type && { type: options.type }),
      },
      include: {
        purchase: {
          select: {
            id: true,
            totalAmount: true,
            status: true,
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
      orderBy: { createdAt: "desc" },
      take: options?.limit || 50,
      skip: options?.offset || 0,
    });

    const total = await prisma.pointTransaction.count({
      where: {
        userId,
        ...(options?.type && { type: options.type }),
      },
    });

    return {
      transactions,
      total,
      limit: options?.limit || 50,
      offset: options?.offset || 0,
    };
  }
}
