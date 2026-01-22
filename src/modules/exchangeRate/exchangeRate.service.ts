import { Currency, RateSource } from "@prisma/client";
import { TenantRepository } from "../tenant/tenant.repository";
import { ExchangeRateRepository } from "./exchangeRate.repository";

export class ExchangeRateService {
  static async getAllExchangeRates(tenantId?: number) {
    return ExchangeRateRepository.findAll(tenantId);
  }

  static async updateExchangeRate(
    currency: Currency,
    source: RateSource,
    newRate: number,
    tenantId?: number,
    userId?: number
  ) {
    const exchangeRate = await ExchangeRateRepository.findFirst();
    if (!exchangeRate) {
      throw new Error(
        `Exchange rate not found for currency ${currency}, source ${source}`
      );
    }

    return ExchangeRateRepository.update(exchangeRate.id, {
      rate: newRate,
      userId: userId,
    });
  }

  static async createExchangeRate(
    rate: number,
    tenantId?: number,
    userId?: number
  ) {
    return ExchangeRateRepository.create({
      currency: Currency.USD,
      rate,
      source: RateSource.MONITOR,
      tenantId,
      userId,
    });
  }

  static async getExchangeRate() {
    return ExchangeRateRepository.findFirst();
  }

  private static async getExchangeRateId(
    currency: Currency,
    source: RateSource
  ) {
    const exchangeRate = await ExchangeRateRepository.findFirst();
    if (!exchangeRate) {
      throw new Error(
        `Exchange rate not found for currency ${currency}, source ${source}`
      );
    }
    return exchangeRate.id;
  }

  static async getLatestBcvUsdRate() {
    return ExchangeRateRepository.findFirst();
  }

  static async getExchangeRateHistory(tenantId?: number) {
    return ExchangeRateRepository.findManyWithUser(tenantId);
  }

  static async getExchangeRateById(id: number) {
    return ExchangeRateRepository.findById(id);
  }

  static async deleteExchangeRate(id: number) {
    const exchangeRate = await ExchangeRateRepository.findById(id);
    if (!exchangeRate) {
      throw new Error(`Exchange rate with id ${id} not found`);
    }
    return ExchangeRateRepository.delete(id);
  }

  // Get tenant ID from user ID
  static async getTenantIdFromUserId(userId: number): Promise<number | null> {
    const tenant = await TenantRepository.getTenantByUserId(userId);
    return tenant?.id || null;
  }

  // Get latest VES (Bolívares) exchange rate
  static async getLatestVesRate(tenantId?: number) {
    return ExchangeRateRepository.findLatestVesRate(tenantId);
  }
}
