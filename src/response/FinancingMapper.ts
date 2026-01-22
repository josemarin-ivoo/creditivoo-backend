import { FinancingType } from "@prisma/client";

export const mapFinancingResponse = (financing: FinancingType) => {
  return {
    id: financing.id,
    name: financing.name,
    paymentCount: financing.paymentCount,
    interestRate: financing.interestRate,
    initialPayment: financing.initialPayment,
    isBusinessDays: financing.isBusinessDays,
    daysBetweenPayments: financing.daysBetweenPayments,
    isActive: financing.isActive,
    tenantId: financing.tenantId ?? null,
    branchId: financing.branchId ?? null,
    sellerId: financing.sellerId ?? null,
    sellerName: financing.sellerName ?? null,
    sellerLastName: financing.sellerLastName ?? null,
    initialAmount: financing.initialAmount ?? null,
    totalAmount: financing.totalAmount ?? null,
    points: financing.points ?? null,
    payAllAtOnce: financing.payAllAtOnce ?? false,
  };
};
