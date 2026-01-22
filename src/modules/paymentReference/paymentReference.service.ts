import { PaymentReferenceModel } from "@models/PaymentReferenceModel";
import { PaymentModel } from "@models/PaymentModel";
import { Currency } from "@prisma/client";
// import { PaymentReference } from "@prisma/client";

import { PaymentService } from "../payment/payment.service";
import { PaymentReferenceRepository } from "./paymentReference.repository";

export class PaymentReferenceService {
  static async createPaymentReference(data: any) {
    try {
      const paymentReference = await PaymentReferenceRepository.create({
        paymentData: data.paymentData,
        paymentMethodTenantId: data.paymentMethodId,
        tenantId: data.tenantId,
      });

      if (!paymentReference) {
        throw new Error("Error al crear el payment reference");
      }
      if (data.currency === Currency.VES) {
        const amountBs = await PaymentService.getTotalAmountBs(
          data.selectedPaymentsIds
        );
        const amount = Number(data.amount);
        const formattedAmountBs = Number(amountBs);
        if (amount !== formattedAmountBs) {
          throw new Error("The amount and amountBs are not the same");
        }
      }

      await PaymentService.updatePaymentsReferenceId(
        data.selectedPaymentsIds,
        paymentReference.id
      );

      return paymentReference;
    } catch (error) {
      console.error(error);
      throw new Error("Error al crear el payment reference");
    }
  }

  static async getPaymentReferenceById(id: number) {
    return PaymentReferenceRepository.findById(id);
  }

  static async getAllPaymentReferences() {
    return PaymentReferenceModel.findAll();
  }

  static async updatePaymentReference(id: number, data: any) {
    return PaymentReferenceModel.update(id, data);
  }

  static async deletePaymentReference(id: number) {
    return PaymentReferenceModel.delete(id);
  }

  static async getPaymentReferencesByPaymentMethodTenantId(
    paymentMethodTenantId: number
  ) {
    return PaymentReferenceModel.findByPaymentMethodTenantId(
      paymentMethodTenantId
    );
  }
}
