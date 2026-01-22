import { Request, Response } from "express";
import { PaymentMethodService } from "./paymentMethod.service";



export class PaymentMethodController {
  public static async getAllPaymentMethods(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      
      const { page, pageSize, name, isActive } = req.query;

      const filters = {
        page: Number(page) || 1,
        pageSize: Number(pageSize) || 50,
        name: name ? String(name) : undefined,
        isActive: isActive !== undefined ? isActive === "true" : undefined,
      };

      const paymentMethods = await PaymentMethodService.getAllPaymentMethods(
        filters
      );

      res.status(200).json(paymentMethods);
    } catch (error: any) {
      console.error("Error in getAllPaymentMethods:", error);
      res.status(500).json({
        message: "An error occurred while retrieving the payment methods",
      });
    }
  }

  public static async getPaymentMethodById(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const paymentMethod = await PaymentMethodService.getPaymentMethodById(id);

      if (paymentMethod) {
        res.status(200).json(paymentMethod);
      } else {
        res.status(404).json({ message: "Payment method not found" });
      }
    } catch (error: any) {
      console.error("Error in getPaymentMethodById:", error);
      res.status(500).json({
        message: "An error occurred while retrieving the payment method",
      });
    }
  }

  public static async createPaymentMethod(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      
      const {
        name,
        description,
        reference,
        isActive,
        paymentOwnerFields,
        paymentOwnerData,
        showRate,
        showCustomMessage,
        customMessage,
        customMessageColor,
        defaultCurrency,
        allowSwapCurrency,
      } = req.body;

      if (!name) {
        res.status(400).json({ message: "Name is required" });
        return;
      }

      const paymentMethod = await PaymentMethodService.createPaymentMethod({
        name,
        description,
        reference,
        isActive,
        paymentOwnerFields,
        paymentOwnerData,
        showRate,
        showCustomMessage,
        customMessage,
        customMessageColor,
        defaultCurrency,
        allowSwapCurrency,
      });

      res.status(201).json(paymentMethod);
    } catch (error: any) {
      console.error("Error in createPaymentMethod:", error);
      res.status(500).json({
        message: "An error occurred while creating the payment method",
      });
    }
  }

  public static async updatePaymentMethod(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const {
        name,
        description,
        reference,
        isActive,
        defaultCurrency,
        allowSwapCurrency,
        paymentOwnerFields,
        paymentOwnerData,
        showRate,
        showCustomMessage,
        customMessage,
        customMessageColor,
      } = req.body;

      const paymentMethod = await PaymentMethodService.updatePaymentMethod(id, {
        name,
        description,
        reference,
        isActive,
        defaultCurrency,
        allowSwapCurrency,
        paymentOwnerFields,
        paymentOwnerData,
        showRate,
        showCustomMessage,
        customMessage,
        customMessageColor,
      });

      if (paymentMethod) {
        res.status(200).json(paymentMethod);
      } else {
        res.status(404).json({ message: "Payment method not found" });
      }
    } catch (error: any) {
      console.error("Error in updatePaymentMethod:", error);
      res.status(500).json({
        message: "An error occurred while updating the payment method",
      });
    }
  }

  public static async deletePaymentMethod(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const paymentMethod = await PaymentMethodService.deletePaymentMethod(id);

      if (paymentMethod) {
        res
          .status(200)
          .json({ message: "Payment method deleted successfully" });
      } else {
        res.status(404).json({ message: "Payment method not found" });
      }
    } catch (error: any) {
      console.error("Error in deletePaymentMethod:", error);
      res.status(500).json({
        message: "An error occurred while deleting the payment method",
      });
    }
  }

  public static async softDeletePaymentMethod(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const paymentMethod =
        await PaymentMethodService.softDeletePaymentMethod(id);

      if (paymentMethod) {
        res
          .status(200)
          .json({ message: "Payment method soft deleted successfully" });
      } else {
        res.status(404).json({ message: "Payment method not found" });
      }
    } catch (error: any) {
      console.error("Error in softDeletePaymentMethod:", error);
      res.status(500).json({
        message: "An error occurred while soft deleting the payment method",
      });
    }
  }

  public static async getPaymentMethodsByTenantId(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const paymentMethods =
        await PaymentMethodService.getPaymentMethods();
      res.status(200).json(paymentMethods);
    } catch (error: any) {
      console.error("Error in getPaymentMethodsByTenantId:", error);
      res.status(500).json({
        message: "An error occurred while retrieving the payment methods",
      });
    }
  }
}
