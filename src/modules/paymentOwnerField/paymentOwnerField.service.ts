import { PaymentOwnerFieldModel } from "@models/PaymentOwnerFieldModel";
 
export class PaymentOwnerFieldService {
  static async createPaymentOwnerField(data: any) {
    return PaymentOwnerFieldModel.create(data);
  }

  static async getPaymentOwnerFieldById(id: number) {
    return PaymentOwnerFieldModel.findById(id);
  }

  static async getAllPaymentOwnerFields() {
    return PaymentOwnerFieldModel.findAll();
  }

  static async updatePaymentOwnerField(id: number, data: any) {
    return PaymentOwnerFieldModel.update(id, data);
  }

  static async deletePaymentOwnerField(id: number) {
    return PaymentOwnerFieldModel.delete(id);
  }

  static async getPaymentOwnerFieldsByPaymentMethodTenantId(
    paymentMethodTenantId: number
  ) {
    return PaymentOwnerFieldModel.findByPaymentMethodTenantId(
      paymentMethodTenantId
    );
  }
}
