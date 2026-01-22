import {
  PaymentMethodTenant,
  PaymentOwnerField,
  PaymentOwnerData,
  Currency,
} from "@prisma/client";
 import { PaymentOwnerFieldService } from "../paymentOwnerField/paymentOwnerField.service";
import { PaymentOwnerDataService } from "../paymentOwnerData/paymentOwnerData.service";
import { PaginationResponseMapper } from "@response/PaginationMapper";
// payment method repository
import { PaymentMethodRepository } from "./paymentMethod.repository";
import { PaymentOwnerDataRepository } from "../paymentOwnerData/paymentOwnerData.repository";

export class PaymentMethodService {
  public static async getAllPaymentMethods(
    {
      page,
      pageSize,
      name,
      isActive,
    }: {
      page: number;
      pageSize: number;
      name?: string;
      isActive?: boolean;
    },
   ): Promise<any> {
    try {
      const skip = (page - 1) * pageSize;
      const take = pageSize;

      let filters: any = {};

      if (name) {
        filters.name = {
          contains: name,
          mode: "insensitive",
        };
      }

      if (isActive !== undefined) {
        filters.isActive = isActive;
      }

      const [paymentMethods, total] = await Promise.all([
        PaymentMethodRepository.getAllPaymentMethods(skip, take, filters),
        PaymentMethodRepository.countPaymentMethods(filters),
      ]);

      return PaginationResponseMapper.map(
        paymentMethods,
        page,
        pageSize,
        total
      );
    } catch (error) {
      console.error("Error in getAllPaymentMethods:", error);
      throw new Error("Failed to retrieve payment methods");
    }
  }

  public static async getPaymentMethods(): Promise<PaymentMethodTenant[]> {
    try {
      return await PaymentMethodRepository.getPaymentMethods();
    } catch (error) {
      console.error("Error in getPaymentMethods:", error);
      throw new Error("Failed to retrieve payment methods");
    }
  }

  public static async getPaymentMethodById(
    id: number
  ): Promise<PaymentMethodTenant | null> {
    try {
      return await PaymentMethodRepository.getPaymentMethodById(id);
    } catch (error) {
      console.error("Error in getPaymentMethodById:", error);
      throw new Error("Failed to retrieve payment method");
    }
  }

  public static async createPaymentMethod(data: {
    name: string;
    description?: string;
    reference?: string;
    isActive?: boolean;
    tenantId?: number;
    paymentOwnerFields?: Array<{
      name: string;
      hint: string;
      isRequired: boolean;
    }>;
    paymentOwnerData?: Array<{
      id?: number;
      data: string;
      isActive?: boolean;
    }>;
    showRate?: boolean;
    defaultCurrency?: Currency;
    allowSwapCurrency?: boolean;
    showCustomMessage?: boolean;
    customMessage?: string;
    customMessageColor?: string;
  }): Promise<PaymentMethodTenant> {
    try {
      const { paymentOwnerFields, paymentOwnerData, ...paymentMethodData } =
        data;

      const paymentMethod = await PaymentMethodRepository.createPaymentMethod({
        name: paymentMethodData.name,
        description: paymentMethodData.description,
        reference: paymentMethodData.reference,
        isActive:
          paymentMethodData.isActive !== undefined
            ? paymentMethodData.isActive
            : true,
        showRate: paymentMethodData.showRate,
        defaultCurrency: paymentMethodData.defaultCurrency,
        allowSwapCurrency: paymentMethodData.allowSwapCurrency,
        tenantId: paymentMethodData.tenantId,
      });

      if (paymentOwnerFields && paymentOwnerFields.length > 0) {
        await Promise.all(
          paymentOwnerFields.map((field) =>
            PaymentOwnerFieldService.createPaymentOwnerField({
              ...field,
              paymentMethodTenantId: paymentMethod.id,
              tenantId: paymentMethodData.tenantId,
            })
          )
        );
      }

      if (paymentOwnerData && paymentOwnerData.length > 0) {
        await Promise.all(
          paymentOwnerData.map((data) =>
            PaymentOwnerDataRepository.create({
              data: data.data,
              isActive: data.isActive,
              paymentMethodTenantId: paymentMethod.id,
              tenantId: paymentMethodData.tenantId,
            })
          )
        );
      }

      return paymentMethod;
    } catch (error) {
      console.error("Error in createPaymentMethod:", error);
      throw new Error("Failed to create payment method");
    }
  }

  public static async updatePaymentMethod(
    id: number,
    data: {
      name?: string;
      description?: string;
      reference?: string;
      isActive?: boolean;
      defaultCurrency?: Currency;
      allowSwapCurrency?: boolean;
      showCustomMessage?: boolean;
      customMessage?: string;
      customMessageColor?: string;
      paymentOwnerFields?: Array<{
        id?: number;
        name: string;
        hint: string;
        isRequired: boolean;
      }>;
      paymentOwnerData?: Array<{
        id?: number;
        data: string;
        isActive?: boolean;
      }>;
      showRate?: boolean;
    }
  ): Promise<PaymentMethodTenant | null> {
    try {
      const { paymentOwnerFields, paymentOwnerData, ...paymentMethodData } =
        data;

      const paymentMethod = await PaymentMethodRepository.updatePaymentMethod(id, {
        name: paymentMethodData.name,
        description: paymentMethodData.description,
        reference: paymentMethodData.reference,
        isActive: paymentMethodData.isActive,
        defaultCurrency: paymentMethodData.defaultCurrency,
        allowSwapCurrency: paymentMethodData.allowSwapCurrency,
        showRate: paymentMethodData.showRate,
        showCustomMessage: paymentMethodData.showCustomMessage,
        customMessage: paymentMethodData.customMessage,
        customMessageColor: paymentMethodData.customMessageColor,
      });

      if (paymentOwnerFields && paymentOwnerFields.length > 0) {
        // Get existing fields
        const existingFields =
          await PaymentOwnerFieldService.getPaymentOwnerFieldsByPaymentMethodTenantId(
            id
          );

        // Create or update fields
        await Promise.all(
          paymentOwnerFields.map(async (field: any) => {
            if (field.id) {
              // Update existing field
              return PaymentOwnerFieldService.updatePaymentOwnerField(
                field.id,
                {
                  name: field.name,
                  hint: field.hint,
                  isRequired: field.isRequired,
                  type: field.type,
                }
              );
            } else {
              // Create new field
              return PaymentOwnerFieldService.createPaymentOwnerField({
                ...field,
                paymentMethodTenantId: id,
                tenantId: paymentMethod?.tenantId,
              });
            }
          })
        );

        // Delete fields that are not in the new array
        const newFieldIds = paymentOwnerFields
          .map((field) => field.id)
          .filter((id): id is number => id !== undefined);

        const fieldsToDelete = existingFields.filter(
          (field: PaymentOwnerField) => !newFieldIds.includes(field.id)
        );

        await Promise.all(
          fieldsToDelete.map((field: PaymentOwnerField) =>
            PaymentOwnerFieldService.deletePaymentOwnerField(field.id)
          )
        );
      }

      if (paymentOwnerData && paymentOwnerData.length > 0) {
        // Get existing data
        const existingData =
          await PaymentOwnerDataService.getPaymentOwnerDataByPaymentMethodTenantId(
            id
          );

        // Create or update data
        await Promise.all(
          paymentOwnerData.map(async (data) => {
            if (data.id) {
              // Update existing data
              return PaymentOwnerDataService.updatePaymentOwnerData(data.id, {
                data: data.data,
                isActive: data.isActive,
              });
            } else {
              // Create new data
              return PaymentOwnerDataService.createPaymentOwnerData({
                data: data.data,
                isActive: data.isActive,
                paymentMethodTenantId: id,
                tenantId: paymentMethod?.tenantId || undefined,
              });
            }
          })
        );

        // Delete data that are not in the new array
        const newDataIds = paymentOwnerData
          .map((data) => data.id)
          .filter((id): id is number => id !== undefined);

        const dataToDelete = existingData.filter(
          (data: PaymentOwnerData) => !newDataIds.includes(data.id)
        );

        await Promise.all(
          dataToDelete.map((data: PaymentOwnerData) =>
            PaymentOwnerDataService.deletePaymentOwnerData(data.id)
          )
        );
      }

      return paymentMethod;
    } catch (error) {
      console.error("Error in updatePaymentMethod:", error);
      throw new Error("Failed to update payment method");
    }
  }

  public static async deletePaymentMethod(
    id: number
  ): Promise<PaymentMethodTenant | null> {
    try {
      return await PaymentMethodService.deletePaymentMethod(id);
    } catch (error) {
      console.error("Error in deletePaymentMethod:", error);
      throw new Error("Failed to delete payment method");
    }
  }

  public static async softDeletePaymentMethod(
    id: number
  ): Promise<PaymentMethodTenant | null> {
    try {
      return await PaymentMethodService.softDeletePaymentMethod(id);
    } catch (error) {
      console.error("Error in softDeletePaymentMethod:", error);
      throw new Error("Failed to soft delete payment method");
    }
  }

  public static async getPaymentMethodsByTenantId(
    tenantId: number
  ): Promise<PaymentMethodTenant[]> {
    try {
      return await PaymentMethodRepository.getPaymentMethodsByTenantId(tenantId);
    } catch (error) {
      console.error("Error in getPaymentMethodsByTenantId:", error);
      throw new Error("Failed to retrieve payment methods for tenant");
    }
  }
}
