import { FinancingType, Prisma } from "@prisma/client";
import moment from "moment-business-days";
import "moment-timezone";
import { PaginationRequest } from "@requests/pagination-request";
import {
  PaginationResponse,
  PaginationResponseMapper,
} from "@response/PaginationMapper";
import { DevicePriceModel } from "@models/DevicePriceModel";
import { ProductPriceModel } from "@models/ProductPriceModel";
import { FinancingType as FinancingTypes } from "@prisma/client";
import { FinancingRepository } from "./financing.repository";
import { PaymentDetail } from "./financing.types";
import prisma from "../../prisma/client";

const devicePriceModel = new DevicePriceModel();
const productPriceModel = new ProductPriceModel();

export class FinancingService {
  static async getAllFinancing(
    page: number,
    pageSize: number
  ): Promise<PaginationResponse<FinancingType>> {
    const pagination = new PaginationRequest(page, pageSize);

    const total = await FinancingRepository.countFinancing();
    const data = await FinancingRepository.getAllFinancing(
      pagination.skip,
      pagination.take
    );

    return PaginationResponseMapper.map(
      data,
      pagination.page,
      pagination.pageSize,
      total
    );
  }

  static async getFinancingOptionsForPrice({
    price,
    financingId,
  }: {
    price: number;
    financingId: number;
  }): Promise<any[]> {
    if (!price) {
      throw new Error("Price not found");
    }
    const numericPrice: number = price;
    const financing = await this.getFinancingForPrice({
      price: numericPrice,
      financingId,
    });
    return financing;
  }

  static async getFinancingOptionsForProduct({
    productPriceId,
    financingId,
  }: {
    productPriceId: number;
    financingId: number;
  }): Promise<any> {
    const productPrice =
      await productPriceModel.getProductPriceById(productPriceId);
    if (!productPrice) {
      throw new Error("Product price not found");
    }
    const numericPrice: number = productPrice.price.toNumber();
    const financing = await this.getFinancingForPrice({
      price: numericPrice,
      financingId,
    });
    return financing;
  }

  static async getFinancing(id: number): Promise<FinancingType | null> {
    return FinancingRepository.getFinancing(id);
  }

  static async createFinancing(
    financing: FinancingTypes
  ): Promise<FinancingType> {
    if (financing.initialAmount && financing.totalAmount) {
      const initialPercentage =
        (Number(financing.initialAmount) * 100) /
        Number(financing.totalAmount) /
        100;
      financing.initialPayment = new Prisma.Decimal(initialPercentage);
    }
    return FinancingRepository.createFinancing(financing);
  }

  static async updateFinancing(
    id: number,
    financing: FinancingTypes
  ): Promise<FinancingType | null> {
    if (financing.initialAmount && financing.totalAmount) {
      const initialPercentage =
        (Number(financing.initialAmount) * 100) /
        Number(financing.totalAmount) /
        100;
      financing.initialPayment = new Prisma.Decimal(initialPercentage);
    }
    return FinancingRepository.updateFinancing(id, financing);
  }

  static async deleteFinancing(id: number): Promise<FinancingType | null> {
    try {
      return await FinancingRepository.deleteFinancing(id);
    } catch (error: any) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003"
      ) {
        throw new Error(
          "No se puede eliminar este financiamiento porque esta asociado a una o más compras."
        );
      } else {
        throw new Error(`Error al eliminar financiamiento: ${error.message}`);
      }
    }
  }

  static async softDeleteFinancing(id: number): Promise<FinancingType | null> {
    try {
      return await FinancingRepository.softDeleteFinancing(id);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  static async createFinancingFromPurchase({
    purchaseId,
    amount,
    installmentsCount,
  }: {
    purchaseId: number;
    amount: number;
    installmentsCount: number;
  }): Promise<FinancingType> {
    // Get purchase to extract tenant and branch information
    const purchase = await prisma.purchase.findUnique({
      where: { id: purchaseId },
      include: {
        tenant: true,
        branch: true,
        seller: true,
        financingType: true,
      },
    });

    if (!purchase) {
      throw new Error("Purchase not found");
    }

    // Validate inputs
    if (amount <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    if (installmentsCount <= 0) {
      throw new Error("Installments count must be greater than 0");
    }

    // Get purchase totalAmount to calculate initial payment percentage
    const purchaseTotalAmount = Number(purchase.totalAmount);

    if (purchaseTotalAmount <= 0) {
      throw new Error("Purchase totalAmount must be greater than 0");
    }

    // Calculate initial payment percentage: amount / purchaseTotalAmount
    // Example: if purchase is 100 and amount custom is 60, then initialPayment = 60/100 = 0.6 (60%)
    const initialPaymentPercentage = amount / purchaseTotalAmount;

    if (initialPaymentPercentage > 1) {
      throw new Error("Amount cannot be greater than purchase totalAmount");
    }

    if (initialPaymentPercentage <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    // Calculate days between payments (use purchase value if available, default to 30)
    const daysBetweenPayments = 14;

    // Create financing type data
    const financingData: Partial<FinancingTypes> = {
      name: `Financiamiento Personalizado`,
      paymentCount: installmentsCount,
      initialPayment: new Prisma.Decimal(initialPaymentPercentage),
      isBusinessDays: false,
      daysBetweenPayments: daysBetweenPayments,
      isActive: true,
      payAllAtOnce: false,
      isCustom: true,
      initialAmount: null,
      totalAmount: new Prisma.Decimal(purchaseTotalAmount),
      interestRate: new Prisma.Decimal(0),
      additionalCost: new Prisma.Decimal(0),
      points: 0,
      isDeleted: false,
    };

    const newFinancingType = await FinancingRepository.createFinancing(
      financingData as FinancingTypes
    );

    // Update purchase to link it to the new custom financing type
    try {
      // Verify purchase still exists before updating
      const purchaseExists = await prisma.purchase.findUnique({
        where: { id: purchaseId },
        select: { id: true },
      });

      if (purchaseExists) {
        await prisma.purchase.update({
          where: { id: purchaseId },
          data: { financingTypeId: newFinancingType.id },
        });
        console.log(
          `[FINANCING] Created new custom financing type ${newFinancingType.id} and linked it to purchase ${purchaseId}`
        );
      } else {
        console.warn(
          `[FINANCING] Purchase ${purchaseId} no longer exists, skipping link update. Financing type ${newFinancingType.id} was created but not linked.`
        );
      }
    } catch (error: any) {
      // Log error but don't fail the operation - financing type was created successfully
      console.error(
        `[FINANCING] Error linking financing type ${newFinancingType.id} to purchase ${purchaseId}:`,
        error.message
      );
    }

    return newFinancingType;
  }

  private static async getFinancingForPrice({
    price,
    financingId,
  }: {
    price: number;
    financingId: number;
  }): Promise<any> {
    const financing: FinancingType | null =
      await FinancingRepository.getFinancingById(financingId);
    if (!financing) {
      throw new Error("Financing not found");
    }
    const initialPaymentAmount = price * Number(financing.initialPayment);
    let remainingAmount = price - initialPaymentAmount;

    const installmentAmount = remainingAmount / financing.paymentCount;
    const totalPrice = initialPaymentAmount + remainingAmount;

    const paymentDetails = this.calculatePaymentDetails(
      new Date(),
      financing.payAllAtOnce ? 0 : financing.paymentCount,
      financing.daysBetweenPayments,
      initialPaymentAmount,
      installmentAmount,
      financing.isBusinessDays
    );

    return {
      financing_type_id: financing.id,
      name: financing.name,
      initialPayment: initialPaymentAmount,
      installmentAmount: installmentAmount,
      daysBetweenPayments: financing.daysBetweenPayments,
      payAllAtOnce: financing.payAllAtOnce,
      payment_details: paymentDetails,
      total_amount: totalPrice,
      initial_percentage: financing.initialPayment,
      isActive: financing.isActive,
    };
  }

  private static calculatePaymentDetails(
    initialDate: Date,
    paymentCount: number,
    daysBetweenPayments: number,
    initialPaymentAmount: number,
    installmentAmount: number,
    isBusinessDays: boolean
  ): PaymentDetail[] {
    const paymentDetails: PaymentDetail[] = [];

    paymentDetails.push({
      date: moment(initialDate).format("YYYY-MM-DD"),
      amount: Number(initialPaymentAmount),
    });

    const totalInstallments = Number(installmentAmount * paymentCount);
    let accumulated = 0;

    for (let i = 1; i <= paymentCount; i++) {
      let currentDate = isBusinessDays
        ? moment(initialDate)
            .clone()
            .businessAdd(daysBetweenPayments * i)
        : moment(initialDate)
            .clone()
            .add(daysBetweenPayments * i, "days");

      const amount =
        i === paymentCount
          ? Number(totalInstallments - accumulated)
          : Number(installmentAmount);

      accumulated += amount;

      paymentDetails.push({
        date: currentDate.format("YYYY-MM-DD"),
        amount,
      });
    }

    return paymentDetails;
  }

  static async getFinancingByIdAndPrice({
    financingTypeId,
    price,
  }: {
    financingTypeId: number;
    price: number;
  }): Promise<any> {
    const financing = await FinancingRepository.getFinancing(financingTypeId);

    if (!financing) {
      throw new Error("Financing not found");
    }

    const initialPaymentAmount = price * Number(financing.initialPayment);
    const remainingAmount = price - initialPaymentAmount;
    const installmentAmount = remainingAmount / financing.paymentCount;

    const currentDate = moment.tz(new Date(), "America/Caracas").toDate();
    const paymentDetails = this.calculatePaymentDetails(
      currentDate,
      financing.paymentCount,
      financing.daysBetweenPayments,
      initialPaymentAmount,
      installmentAmount,
      financing.isBusinessDays
    );

    return {
      financing_type_id: financing.id,
      payment_details: paymentDetails,
    };
  }
}
