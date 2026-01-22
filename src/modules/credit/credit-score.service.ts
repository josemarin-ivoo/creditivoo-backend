import prisma from "../../prisma/client";
import {
  CreditTransactionType,
  CreditTransactionSource,
  Prisma,
} from "@prisma/client";
import { Decimal as DecimalLib } from "@prisma/client/runtime/library";
import { CreditService } from "./credit.service";

interface ScoreRange {
  min: number;
  max: number;
  creditAmount: number; // LINEA APROBADA
  label?: string; // Texto libre (puede usarse para el nivel de riesgo)
  level?: number; // Nivel (ej: 1)
  riskLevel?: string; // Nivel de riesgo (ej: "Muy Alto", "Alto", etc.)
}

export class CreditScoreService {
  /**
   * Calculate credit amount from score based on global configuration
   */
  static async calculateCreditFromScore(score: number): Promise<{
    creditAmount: DecimalLib;
    scoreRange: string | null;
    rangeLabel: string | null;
  }> {
    // Validate score range
    if (score < 1 || score > 1000) {
      throw new Error("Score must be between 1 and 1000");
    }

    // Get global score configuration (only one should exist and must be enabled)
    const scoreConfig = await prisma.creditScoreConfig.findFirst({
      where: {
        isEnabled: true,
        isDeleted: false,
      },
    });

    if (!scoreConfig || !scoreConfig.isEnabled) {
      // If no config or disabled, return default or 0
      return {
        creditAmount: new DecimalLib(scoreConfig?.defaultCreditAmount || 0),
        scoreRange: null,
        rangeLabel: null,
      };
    }

    // Parse score ranges from JSON
    const scoreRanges = scoreConfig.scoreRanges as unknown as ScoreRange[];

    if (!Array.isArray(scoreRanges) || scoreRanges.length === 0) {
      // No ranges defined, use default
      return {
        creditAmount: new DecimalLib(scoreConfig.defaultCreditAmount || 0),
        scoreRange: null,
        rangeLabel: null,
      };
    }

    // Find matching range
    for (const range of scoreRanges) {
      if (score >= range.min && score <= range.max) {
        const rangeLabel = range.riskLevel ?? range.label ?? null;
        return {
          creditAmount: new DecimalLib(range.creditAmount),
          scoreRange: `${range.min}-${range.max}`,
          rangeLabel,
        };
      }
    }

    // Score outside all ranges, use default
    return {
      creditAmount: new DecimalLib(scoreConfig.defaultCreditAmount || 0),
      scoreRange: null,
      rangeLabel: null,
    };
  }

  /**
   * Assign credit to user based on score
   */
  static async assignCreditFromScore(
    userId: number,
    score: number
  ): Promise<{
    creditAssigned: number;
    creditLimit: number;
    creditAvailable: number;
    creditUsed: number;
    score: number;
    scoreRange: string | null;
  }> {
    // Validate score
    if (score < 1 || score > 1000) {
      throw new Error("Score must be between 1 and 1000");
    }

    // Get user to verify existence
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, tenantId: true },
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Check if score-based credit is enabled (global config)
    const scoreConfig = await prisma.creditScoreConfig.findFirst({
      where: {
        isEnabled: true,
        isDeleted: false,
      },
    });

    if (!scoreConfig || !scoreConfig.isEnabled) {
      throw new Error("Score-based credit assignment is not enabled");
    }

    // Calculate credit from score
    const { creditAmount, scoreRange, rangeLabel } =
      await this.calculateCreditFromScore(score);

    // Get current credit state
    const currentCredit = await CreditService.calculateUserCredit(userId);
    const balanceBefore = currentCredit.creditAvailable;
    const balanceAfter = balanceBefore.add(creditAmount);

    // Check max credit limit if configured (GLOBAL, no tenant scoping)
    const creditConfig = await prisma.creditConfig.findFirst({
      where: { isCreditEnabled: true },
      select: { maxCreditLimit: true },
    });

    let finalCreditAmount = creditAmount;
    let exceededLimit = false;

    if (creditConfig?.maxCreditLimit) {
      const maxLimit = new DecimalLib(creditConfig.maxCreditLimit);
      const newLimit = currentCredit.creditLimit.add(creditAmount);

      if (newLimit.gt(maxLimit)) {
        // Cap at maximum limit
        finalCreditAmount = maxLimit.sub(currentCredit.creditLimit);
        if (finalCreditAmount.lt(0)) {
          finalCreditAmount = new DecimalLib(0);
        }
        exceededLimit = true;
      }
    }

    // Save score to UserScore model
    const userScore = await prisma.userScore.create({
      data: {
        userId,
        score,
        source: "external_api", // Can be "external_api", "manual", "system"
        creditCalculated: creditAmount,
        creditAssigned: finalCreditAmount,
        scoreRange,
        tenantId: user.tenantId,
        metadata: {
          rangeLabel,
          calculatedCredit: creditAmount.toNumber(),
          finalCredit: finalCreditAmount.toNumber(),
          exceededLimit,
          configVersion: scoreConfig.updatedAt.toISOString(),
        },
      },
    });

    // Create credit transaction
    const transaction = await prisma.creditTransaction.create({
      data: {
        userId,
        type: CreditTransactionType.CREDIT_GRANTED,
        source: CreditTransactionSource.SCORE_BASED,
        amount: finalCreditAmount,
        balanceBefore,
        balanceAfter: balanceBefore.add(finalCreditAmount),
        score,
        scoreRange,
        description: `Crédito asignado basado en score: ${score}${scoreRange ? ` (rango: ${scoreRange}${rangeLabel ? ` - ${rangeLabel}` : ""})` : ""}`,
        tenantId: user.tenantId,
        metadata: {
          score,
          scoreRange,
          rangeLabel,
          calculatedCredit: creditAmount.toNumber(),
          finalCredit: finalCreditAmount.toNumber(),
          exceededLimit,
          userScoreId: userScore.id,
          configVersion: scoreConfig.updatedAt.toISOString(),
        },
      },
    });

    // Update user score fields (denormalized for quick access)
    await prisma.user.update({
      where: { id: userId },
      data: {
        currentScore: score,
        scoreUpdatedAt: new Date(),
      },
    });

    // Update user credit fields
    await CreditService.updateUserCreditFields(userId);

    // Get updated credit state
    const updatedCredit = await CreditService.calculateUserCredit(userId);

    return {
      creditAssigned: finalCreditAmount.toNumber(),
      creditLimit: updatedCredit.creditLimit.toNumber(),
      creditAvailable: updatedCredit.creditAvailable.toNumber(),
      creditUsed: updatedCredit.creditUsed.toNumber(),
      score,
      scoreRange,
    };
  }

  /**
   * Assign credit manually to user (admin function)
   */
  static async assignCreditManual(
    userId: number,
    amount: number,
    createdById: number,
    reason?: string
  ): Promise<{
    creditAssigned: number;
    creditLimit: number;
    creditAvailable: number;
    creditUsed: number;
  }> {
    // Validate amount
    if (amount <= 0) {
      throw new Error("Credit amount must be greater than 0");
    }

    // Get user to verify existence
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, tenantId: true },
    });

    if (!user) {
      throw new Error("User not found");
    }
    // Get current credit state
    const currentCredit = await CreditService.calculateUserCredit(userId);
    const balanceBefore = currentCredit.creditAvailable;
    const creditAmount = new DecimalLib(amount);
    const balanceAfter = balanceBefore.add(creditAmount);

    // Check max credit limit if configured (GLOBAL, no tenant scoping)
    const creditConfig = await prisma.creditConfig.findFirst({
      where: { isCreditEnabled: true },
      select: { maxCreditLimit: true },
    });

    let finalCreditAmount = creditAmount;
    let exceededLimit = false;

    if (creditConfig?.maxCreditLimit) {
      const maxLimit = new DecimalLib(creditConfig.maxCreditLimit);
      const newLimit = currentCredit.creditLimit.add(creditAmount);

      if (newLimit.gt(maxLimit)) {
        // Cap at maximum limit
        finalCreditAmount = maxLimit.sub(currentCredit.creditLimit);
        if (finalCreditAmount.lt(0)) {
          finalCreditAmount = new DecimalLib(0);
        }
        exceededLimit = true;
      }
    }

    // Create credit transaction
    await prisma.creditTransaction.create({
      data: {
        userId,
        type: CreditTransactionType.CREDIT_GRANTED,
        source: CreditTransactionSource.MANUAL,
        amount: finalCreditAmount,
        balanceBefore,
        balanceAfter: balanceBefore.add(finalCreditAmount),
        description: reason || "Asignación manual de crédito",
        tenantId: user.tenantId,
        createdById,
        metadata: {
          reason,
          manualAssignment: true,
          requestedAmount: amount,
          finalAmount: finalCreditAmount.toNumber(),
          exceededLimit,
        },
      },
    });

    // Update user credit fields (don't update score fields for manual assignment)
    await CreditService.updateUserCreditFields(userId);

    // Get updated credit state
    const updatedCredit = await CreditService.calculateUserCredit(userId);

    return {
      creditAssigned: finalCreditAmount.toNumber(),
      creditLimit: updatedCredit.creditLimit.toNumber(),
      creditAvailable: updatedCredit.creditAvailable.toNumber(),
      creditUsed: updatedCredit.creditUsed.toNumber(),
    };
  }

  /**
   * Get global score configuration
   * Returns configs with scoreRanges properly structured to show which config they belong to
   */
  static async getScoreConfig(): Promise<any[]> {
    const configs = await prisma.creditScoreConfig.findMany({
      where: {
        isDeleted: false,
      },
      orderBy: { createdAt: "asc" },
    });

    if (configs.length === 0) {
      return [];
    }

    return configs.map((config: any) => {
      const scoreRanges = config.scoreRanges as unknown as ScoreRange[];

      // Transform scoreRanges to include configId for clarity
      const rangesWithConfig = Array.isArray(scoreRanges)
        ? scoreRanges.map((range: ScoreRange) => ({
            ...range,
            configId: config.id,
            configNumber: configs.indexOf(config) + 1, // Config 1, 2, 3, etc.
          }))
        : [];

      return {
        id: config.id,
        name: config.name,
        configNumber: configs.indexOf(config) + 1, // Config 1, 2, 3, etc.
        scoreRanges: rangesWithConfig,
        isEnabled: config.isEnabled,
        defaultCreditAmount: config.defaultCreditAmount
          ? Number(config.defaultCreditAmount)
          : 0,
        metadata: config.metadata,
        notes: config.notes,
        createdAt: config.createdAt,
        updatedAt: config.updatedAt,
      };
    });
  }

  /**
   * Validate score ranges (shared validation logic)
   */
  private static validateScoreRanges(scoreRanges: ScoreRange[]): void {
    if (!Array.isArray(scoreRanges) || scoreRanges.length === 0) {
      throw new Error("At least one score range is required");
    }

    // Validate ranges don't overlap and cover 1-1000
    const sortedRanges = [...scoreRanges].sort((a, b) => a.min - b.min);

    for (let i = 0; i < sortedRanges.length; i++) {
      const range = sortedRanges[i];
      if (range.min < 1 || range.max > 1000) {
        throw new Error("Score ranges must be between 1 and 1000");
      }
      if (range.min > range.max) {
        throw new Error("Range min must be <= max");
      }
      if (range.creditAmount < 0) {
        throw new Error("Credit amount cannot be negative");
      }

      // Check for overlaps
      if (i > 0) {
        const prevRange = sortedRanges[i - 1];
        if (range.min <= prevRange.max) {
          throw new Error("Score ranges cannot overlap");
        }
      }
    }
  }

  /**
   * Format config response with configNumber
   */
  private static async formatConfigResponse(config: any) {
    // Get all non-deleted configs to determine config number
    const allConfigs = await prisma.creditScoreConfig.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: "asc" },
    });
    const configIndex = allConfigs.findIndex((c) => c.id === config.id);
    const configNumber = configIndex >= 0 ? configIndex + 1 : 1;

    const scoreRanges = config.scoreRanges as unknown as ScoreRange[];

    // Transform scoreRanges to include configId and configNumber for clarity
    const rangesWithConfig = Array.isArray(scoreRanges)
      ? scoreRanges.map((range: ScoreRange) => ({
          ...range,
          configId: config.id,
          configNumber: configNumber, // Config 1, 2, 3, etc.
        }))
      : [];

    return {
      id: config.id,
      name: config.name,
      configNumber: configNumber, // Config 1, 2, 3, etc.
      scoreRanges: rangesWithConfig,
      isEnabled: config.isEnabled,
      defaultCreditAmount: config.defaultCreditAmount
        ? Number(config.defaultCreditAmount)
        : 0,
      metadata: config.metadata,
      notes: config.notes,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    };
  }

  /**
   * Create new score configuration
   * Always creates a new configuration without affecting existing ones
   * If the new config is enabled, all other configs will be disabled
   */
  static async createScoreConfig(data: {
    name?: string;
    scoreRanges: ScoreRange[];
    isEnabled?: boolean;
    defaultCreditAmount?: number;
    notes?: string;
    metadata?: any;
  }) {
    // Validate score ranges
    this.validateScoreRanges(data.scoreRanges);

    // If new config is enabled, disable all other non-deleted configs
    const willBeEnabled = data.isEnabled !== false; // Default to true if not specified
    if (willBeEnabled) {
      await prisma.creditScoreConfig.updateMany({
        where: {
          isEnabled: true,
          isDeleted: false,
        },
        data: { isEnabled: false },
      });
    }

    // Create a new configuration
    const config = await prisma.creditScoreConfig.create({
      data: {
        name: data.name,
        scoreRanges: data.scoreRanges as unknown as Prisma.InputJsonValue,
        isEnabled: willBeEnabled,
        defaultCreditAmount: data.defaultCreditAmount
          ? new DecimalLib(data.defaultCreditAmount)
          : new DecimalLib(0),
        notes: data.notes,
        metadata: data.metadata,
      },
    });

    return this.formatConfigResponse(config);
  }

  /**
   * Update existing score configuration
   */
  static async updateScoreConfig(
    id: number,
    data: {
      name?: string;
      scoreRanges: ScoreRange[];
      isEnabled?: boolean;
      defaultCreditAmount?: number;
      notes?: string;
      metadata?: any;
    }
  ) {
    // Validate score ranges
    this.validateScoreRanges(data.scoreRanges);

    // Check if config exists and is not deleted
    const existingConfig = await prisma.creditScoreConfig.findUnique({
      where: { id },
    });

    if (!existingConfig || existingConfig.isDeleted) {
      throw new Error("Score configuration not found");
    }

    // If updating to enabled, disable all other non-deleted configs
    if (data.isEnabled === true) {
      await prisma.creditScoreConfig.updateMany({
        where: {
          isEnabled: true,
          isDeleted: false,
          id: { not: id },
        },
        data: { isEnabled: false },
      });
    }

    // Handle metadata merge: if metadata is provided, merge with existing metadata
    // This ensures we only update the specific items in metadata, not replace the entire object
    let finalMetadata:
      | Prisma.NullableJsonNullValueInput
      | Prisma.InputJsonValue
      | undefined = undefined;
    if (data.metadata !== undefined) {
      if (data.metadata === null) {
        // Explicitly set to null using Prisma's JsonNull
        finalMetadata = Prisma.JsonNull;
      } else if (
        typeof data.metadata === "object" &&
        data.metadata !== null &&
        !Array.isArray(data.metadata)
      ) {
        // Merge with existing metadata if it exists
        const existingMeta = existingConfig.metadata as any;
        if (
          existingMeta &&
          typeof existingMeta === "object" &&
          !Array.isArray(existingMeta)
        ) {
          // Deep merge: preserve existing metadata and only update/remove provided keys
          finalMetadata = {
            ...existingMeta,
            ...data.metadata,
          } as Prisma.InputJsonValue;
        } else {
          // No existing metadata or it's not an object, use new metadata as-is
          finalMetadata = data.metadata as Prisma.InputJsonValue;
        }
      } else {
        // Primitive value or array, use as-is
        finalMetadata = data.metadata as Prisma.InputJsonValue;
      }
    }

    // Build update data object, only including fields that are explicitly provided
    // This prevents accidentally clearing fields when they're not in the request
    const updateData: Prisma.CreditScoreConfigUpdateInput = {};

    if (data.name !== undefined) {
      updateData.name = data.name;
    }
    if (data.scoreRanges !== undefined) {
      updateData.scoreRanges =
        data.scoreRanges as unknown as Prisma.InputJsonValue;
    }
    if (data.isEnabled !== undefined) {
      updateData.isEnabled = data.isEnabled;
    }
    if (data.defaultCreditAmount !== undefined) {
      updateData.defaultCreditAmount = data.defaultCreditAmount
        ? new DecimalLib(data.defaultCreditAmount)
        : null;
    }
    if (data.notes !== undefined) {
      updateData.notes = data.notes;
    }
    if (data.metadata !== undefined) {
      updateData.metadata = finalMetadata;
    }

    // Update the configuration
    const config = await prisma.creditScoreConfig.update({
      where: { id },
      data: updateData,
    });

    return this.formatConfigResponse(config);
  }

  /**
   * Soft delete score configuration
   */
  static async softDeleteScoreConfig(id: number) {
    // Check if config exists and is not already deleted
    const existingConfig = await prisma.creditScoreConfig.findUnique({
      where: { id },
    });

    if (!existingConfig) {
      throw new Error("Score configuration not found");
    }

    if (existingConfig.isDeleted) {
      throw new Error("Score configuration is already deleted");
    }

    // Soft delete the configuration
    const config = await prisma.creditScoreConfig.update({
      where: { id },
      data: {
        isDeleted: true,
        isEnabled: false, // Also disable it when deleting
      },
    });

    return this.formatConfigResponse(config);
  }

  /**
   * Restore soft deleted score configuration
   */
  static async restoreScoreConfig(id: number) {
    // Check if config exists
    const existingConfig = await prisma.creditScoreConfig.findUnique({
      where: { id },
    });

    if (!existingConfig) {
      throw new Error("Score configuration not found");
    }

    if (!existingConfig.isDeleted) {
      throw new Error("Score configuration is not deleted");
    }

    // Restore the configuration
    const config = await prisma.creditScoreConfig.update({
      where: { id },
      data: {
        isDeleted: false,
      },
    });

    return this.formatConfigResponse(config);
  }

  /**
   * Re-run credit assignment based on user's latest score
   * This will recalculate credit from the most recent score and assign additional credit if needed
   */
  static async rerunCreditFromLatestScore(userId: number): Promise<{
    creditAssigned: number;
    creditLimit: number;
    creditAvailable: number;
    creditUsed: number;
    score: number;
    scoreRange: string | null;
    wasAdditionalCredit: boolean;
  }> {
    // Get user to verify existence
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, tenantId: true },
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Get the latest score for the user
    const latestScore = await prisma.userScore.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    if (!latestScore) {
      throw new Error(
        "No score found for this user. Please assign a score first."
      );
    }

    // Get current credit state
    const currentCredit = await CreditService.calculateUserCredit(userId);

    // Calculate what credit should be based on the latest score
    const { creditAmount, scoreRange, rangeLabel } =
      await this.calculateCreditFromScore(latestScore.score);

    // Calculate total credit that should be assigned based on this score
    // This is the credit that SHOULD be assigned based on the score
    const totalCreditShouldBe = creditAmount;

    // Get all SCORE_BASED credit transactions to see what has been assigned
    const scoreBasedTransactions = await prisma.creditTransaction.findMany({
      where: {
        userId,
        type: CreditTransactionType.CREDIT_GRANTED,
        source: CreditTransactionSource.SCORE_BASED,
      },
    });

    // Calculate total credit already assigned from scores
    let totalScoreBasedCredit = new DecimalLib(0);
    for (const tx of scoreBasedTransactions) {
      totalScoreBasedCredit = totalScoreBasedCredit.add(tx.amount);
    }

    // Calculate difference: what should be assigned vs what has been assigned
    const creditDifference = totalCreditShouldBe.sub(totalScoreBasedCredit);

    // If difference is positive, assign additional credit
    let finalCreditAmount = new DecimalLib(0);
    let wasAdditionalCredit = false;

    if (creditDifference.gt(0)) {
      wasAdditionalCredit = true;
      finalCreditAmount = creditDifference;

      // Check max credit limit if configured (GLOBAL, no tenant scoping)
      const creditConfig = await prisma.creditConfig.findFirst({
        where: { isCreditEnabled: true },
        select: { maxCreditLimit: true },
      });

      if (creditConfig?.maxCreditLimit) {
        const maxLimit = new DecimalLib(creditConfig.maxCreditLimit);
        const newLimit = currentCredit.creditLimit.add(finalCreditAmount);

        if (newLimit.gt(maxLimit)) {
          // Cap at maximum limit
          finalCreditAmount = maxLimit.sub(currentCredit.creditLimit);
          if (finalCreditAmount.lt(0)) {
            finalCreditAmount = new DecimalLib(0);
          }
        }
      }

      // Only create transaction if there's credit to assign
      if (finalCreditAmount.gt(0)) {
        const balanceBefore = currentCredit.creditAvailable;
        const balanceAfter = balanceBefore.add(finalCreditAmount);

        // Create credit transaction
        await prisma.creditTransaction.create({
          data: {
            userId,
            type: CreditTransactionType.CREDIT_GRANTED,
            source: CreditTransactionSource.SCORE_BASED,
            amount: finalCreditAmount,
            balanceBefore,
            balanceAfter,
            score: latestScore.score,
            scoreRange,
            description: `Crédito adicional asignado por re-cálculo basado en score: ${latestScore.score}${scoreRange ? ` (rango: ${scoreRange}${rangeLabel ? ` - ${rangeLabel}` : ""})` : ""}`,
            tenantId: user.tenantId,
            metadata: {
              score: latestScore.score,
              scoreRange,
              rangeLabel,
              calculatedCredit: creditAmount.toNumber(),
              finalCredit: finalCreditAmount.toNumber(),
              totalCreditShouldBe: totalCreditShouldBe.toNumber(),
              totalScoreBasedCredit: totalScoreBasedCredit.toNumber(),
              creditDifference: creditDifference.toNumber(),
              isRerun: true,
              userScoreId: latestScore.id,
            },
          },
        });

        // Update user credit fields
        await CreditService.updateUserCreditFields(userId);
      }
    }

    // Get updated credit state
    const updatedCredit = await CreditService.calculateUserCredit(userId);

    return {
      creditAssigned: finalCreditAmount.toNumber(),
      creditLimit: updatedCredit.creditLimit.toNumber(),
      creditAvailable: updatedCredit.creditAvailable.toNumber(),
      creditUsed: updatedCredit.creditUsed.toNumber(),
      score: latestScore.score,
      scoreRange,
      wasAdditionalCredit,
    };
  }

  /**
   * Save or update user score without assigning credit
   * This allows storing the score first, then assigning credit later via rerun
   */
  static async saveUserScore(
    userId: number,
    score: number,
    source: string = "external_api",
    metadata?: any,
    notes?: string
  ) {
    // Validate score
    if (score < 1 || score > 1000) {
      throw new Error("Score must be between 1 and 1000");
    }

    // Get user to verify existence
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, tenantId: true },
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Save score to UserScore model
    const userScore = await prisma.userScore.create({
      data: {
        userId,
        score,
        source,
        tenantId: user.tenantId,
        metadata: metadata || {},
        notes: notes || null,
        // alreadyGotCredit: true,
      },
    });

    // Update user's currentScore (denormalized for quick access)
    await prisma.user.update({
      where: { id: userId },
      data: {
        currentScore: score,
        scoreUpdatedAt: new Date(),
      },
    });

    return {
      id: userScore.id,
      userId: userScore.userId,
      score: userScore.score,
      source: userScore.source,
      createdAt: userScore.createdAt,
    };
  }

  /**
   * Get user's latest score
   */
  static async getLatestScore(userId: number) {
    const latestScore = await prisma.userScore.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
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

    if (!latestScore) {
      return null;
    }

    return {
      id: latestScore.id,
      userId: latestScore.userId,
      score: latestScore.score,
      source: latestScore.source,
      creditCalculated: latestScore.creditCalculated
        ? Number(latestScore.creditCalculated)
        : null,
      creditAssigned: latestScore.creditAssigned
        ? Number(latestScore.creditAssigned)
        : null,
      scoreRange: latestScore.scoreRange,
      metadata: latestScore.metadata,
      notes: latestScore.notes,
      createdAt: latestScore.createdAt,
      user: latestScore.user,
    };
  }

  /**
   * Get user score history
   */
  static async getScoreHistory(
    userId: number,
    options?: {
      limit?: number;
      offset?: number;
    }
  ) {
    const scores = await prisma.userScore.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: options?.limit || 50,
      skip: options?.offset || 0,
    });

    return scores.map((score) => ({
      id: score.id,
      userId: score.userId,
      score: score.score,
      source: score.source,
      creditCalculated: score.creditCalculated
        ? Number(score.creditCalculated)
        : null,
      creditAssigned: score.creditAssigned
        ? Number(score.creditAssigned)
        : null,
      scoreRange: score.scoreRange,
      metadata: score.metadata,
      notes: score.notes,
      createdAt: score.createdAt,
    }));
  }

  /**
   * Get credit assignment history for user
   */
  static async getCreditHistory(
    userId: number,
    options?: {
      source?: CreditTransactionSource;
      limit?: number;
      offset?: number;
    }
  ) {
    const transactions = await prisma.creditTransaction.findMany({
      where: {
        userId,
        type: CreditTransactionType.CREDIT_GRANTED,
        ...(options?.source && { source: options.source }),
      },
      orderBy: { createdAt: "desc" },
      take: options?.limit || 50,
      skip: options?.offset || 0,
      select: {
        id: true,
        type: true,
        source: true,
        amount: true,
        score: true,
        scoreRange: true,
        description: true,
        createdAt: true,
        createdById: true,
        metadata: true,
      },
    });

    return transactions.map((tx) => ({
      id: tx.id,
      type: tx.type,
      source: tx.source,
      amount: Number(tx.amount),
      score: tx.score,
      scoreRange: tx.scoreRange,
      description: tx.description,
      createdAt: tx.createdAt,
      createdById: tx.createdById,
      metadata: tx.metadata,
    }));
  }
}
