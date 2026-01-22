import { PurchaseModel } from "@models/PurchaseModel";
import { PaymentModel } from "@models/PaymentModel";
import { UserModel } from "@models/UserModel";
import { Decimal } from "@prisma/client/runtime/library";
import moment from "moment";

const purchaseModel = new PurchaseModel();
const paymentModel = new PaymentModel();
const userModel = new UserModel();

export class StatisticsService {
  public static async getStatisticsData(tenantId: number | null): Promise<any> {
    try {
      const totalSold = await purchaseModel.calculateTotalSoldByTenant(tenantId);
      const totalCreditSales = await purchaseModel.calculateTotalCreditSalesByTenant(tenantId);
      const totalCollected = await paymentModel.calculateTotalCollectedByTenant(tenantId);
      const totalReceivable = await paymentModel.calculateTotalReceivableByTenant(tenantId);
      const completedPaymentsCount = await paymentModel.countCompletedPaymentsByTenant(tenantId);
      const pendingPaymentsCount = await paymentModel.countPendingPaymentsByTenant(tenantId);
      const notOverduePaymentsCount = await paymentModel.notOverduePaymentsByTenant(tenantId);
 
      let collectionEffectiveness = 0;
      const totalPayments = completedPaymentsCount + pendingPaymentsCount;
      if (totalPayments > 0) {
        collectionEffectiveness = (notOverduePaymentsCount * 100) / totalPayments;
      }

      return {
        totalSold: totalSold.toNumber(),
        totalCreditSales: totalCreditSales.toNumber(),
        totalCollected: totalCollected.toNumber(),
        totalReceivable: totalReceivable.toNumber(),
        completedPaymentsCount,
        pendingPaymentsCount,
        collectionEffectiveness: parseFloat(collectionEffectiveness.toFixed(2)),
       };
    } catch (error: any) {
      console.error("Error in StatisticsService getStatisticsData:", error);
      throw new Error(`Failed to retrieve statistics data: ${error.message}`);
    }
  }

  private static async generateTrendData(
    tenantId: number | null,
    periodType: 'day' | 'week' | 'month',
    fetchFunction: (tenantId: number | null, startDate: Date, endDate: Date) => Promise<Decimal | number>,
    isFutureTrend: boolean = false
  ): Promise<Record<string, number>> {
    const results: Record<string, number> = {};
    const today = moment();
    
    const loopStart = isFutureTrend ? 0 : 11;
    const loopEnd = isFutureTrend ? 11 : 0;
    const increment = isFutureTrend ? 1 : -1;

    for (let i = loopStart; isFutureTrend ? i <= loopEnd : i >= loopEnd; i += increment) {
      let startDate: moment.Moment;
      let endDate: moment.Moment;
      let key: string;
      
      const dateCalculationMoment = moment(today);

      switch (periodType) {
        case 'day':
          startDate = isFutureTrend ? dateCalculationMoment.add(i, 'days').startOf('day') : dateCalculationMoment.subtract(i, 'days').startOf('day');
          endDate = isFutureTrend ? moment(startDate).endOf('day') : moment(startDate).endOf('day');
          key = startDate.format('YYYY-MM-DD');
          break;
        case 'week':
          startDate = isFutureTrend ? dateCalculationMoment.add(i, 'weeks').startOf('isoWeek') : dateCalculationMoment.subtract(i, 'weeks').startOf('isoWeek');
          endDate = isFutureTrend ? moment(startDate).endOf('isoWeek') : moment(startDate).endOf('isoWeek');
          key = `${startDate.format('YYYY-MM-DD')} (W${startDate.isoWeek()})`;
          break;
        case 'month':
          startDate = isFutureTrend ? dateCalculationMoment.add(i, 'months').startOf('month') : dateCalculationMoment.subtract(i, 'months').startOf('month');
          endDate = isFutureTrend ? moment(startDate).endOf('month') : moment(startDate).endOf('month');
          key = startDate.format('YYYY-MM');
          break;
        default:
          throw new Error('Invalid period type');
      }

      const value = await fetchFunction(tenantId, startDate.toDate(), endDate.toDate());
      results[key] = typeof value === 'number' ? value : (value as Decimal).toNumber();
    }
    return results;
  }

  public static async getSalesTrend(tenantId: number | null, periodType: 'day' | 'week' | 'month'): Promise<Record<string, number>> {
    try {
      return await this.generateTrendData(tenantId, periodType, purchaseModel.calculateTotalSoldInDateRange, false);
    } catch (error: any) {
      console.error("Error in StatisticsService getSalesTrend:", error);
      throw new Error(`Failed to retrieve sales trend data: ${error.message}`);
    }
  }

  public static async getCreditSalesTrend(tenantId: number | null, periodType: 'day' | 'week' | 'month'): Promise<Record<string, number>> {
    try {
      return await this.generateTrendData(tenantId, periodType, purchaseModel.calculateTotalCreditSalesInDateRange, false);
    } catch (error: any) {
      console.error("Error in StatisticsService getCreditSalesTrend:", error);
      throw new Error(`Failed to retrieve credit sales trend data: ${error.message}`);
    }
  }

  public static async getCollectedTrend(tenantId: number | null, periodType: 'day' | 'week' | 'month'): Promise<Record<string, number>> {
    try {
      return await this.generateTrendData(tenantId, periodType, paymentModel.calculateTotalCollectedInDateRange, false);
    } catch (error: any) {
      console.error("Error in StatisticsService getCollectedTrend:", error);
      throw new Error(`Failed to retrieve collected trend data: ${error.message}`);
    }
  }

  public static async getReceivableTrend(tenantId: number | null, periodType: 'day' | 'week' | 'month'): Promise<Record<string, number>> {
    try {
      return await this.generateTrendData(tenantId, periodType, paymentModel.calculateTotalReceivableInDateRange, true);
    } catch (error: any) {
      console.error("Error in StatisticsService getReceivableTrend:", error);
      throw new Error(`Failed to retrieve receivable trend data: ${error.message}`);
    }
  }

  public static async getCompletedPaymentsCountTrend(tenantId: number | null, periodType: 'day' | 'week' | 'month'): Promise<Record<string, number>> {
    try {
      return await this.generateTrendData(tenantId, periodType, paymentModel.countCompletedPaymentsInDateRange, false);
    } catch (error: any) {
      console.error("Error in StatisticsService getCompletedPaymentsCountTrend:", error);
      throw new Error(`Failed to retrieve completed payments count trend data: ${error.message}`);
    }
  }

  public static async getPendingPaymentsCountTrend(tenantId: number | null, periodType: 'day' | 'week' | 'month'): Promise<Record<string, number>> {
    try {
      return await this.generateTrendData(tenantId, periodType, paymentModel.countPendingPaymentsInDateRange, true);
    } catch (error: any) {
      console.error("Error in StatisticsService getPendingPaymentsCountTrend:", error);
      throw new Error(`Failed to retrieve pending payments count trend data: ${error.message}`);
    }
  }
}

