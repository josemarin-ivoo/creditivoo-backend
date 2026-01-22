import { PaymentOwnerDataModel } from "@models/PaymentOwnerDataModel";

export class PaymentOwnerDataService {
  static async createPaymentOwnerData(data: any) {
     return PaymentOwnerDataModel.create(data);
  }

  static async getPaymentOwnerDataById(id: number) {
    return PaymentOwnerDataModel.findById(id);
  }

  static async getAllPaymentOwnerData() {
    return PaymentOwnerDataModel.findAll();
  }

  static async updatePaymentOwnerData(
    id: number,
    data: {
      data?: string;
      isActive?: boolean;
    }
  ) {
    return PaymentOwnerDataModel.update(id, data);
  }

  static async deletePaymentOwnerData(id: number) {
    return PaymentOwnerDataModel.delete(id);
  }

  static async getPaymentOwnerDataByPaymentMethodTenantId(
    paymentMethodTenantId: number
  ) {
    return PaymentOwnerDataModel.findByPaymentMethodTenantId(
      paymentMethodTenantId
    );
  }
}
