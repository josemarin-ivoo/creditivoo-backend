import { Request, Response } from "express";
import { PaymentOwnerFieldService } from "./paymentOwnerField.service";

export class PaymentOwnerFieldController {
  static async create(req: Request, res: Response) {
    try {
      const paymentOwnerField =
        await PaymentOwnerFieldService.createPaymentOwnerField(req.body);
      res.status(201).json(paymentOwnerField);
    } catch (error) {
      res.status(500).json({ error: "Failed to create payment owner field" });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const paymentOwnerField =
        await PaymentOwnerFieldService.getPaymentOwnerFieldById(Number(id));
      if (!paymentOwnerField) {
        return res.status(404).json({ error: "Payment owner field not found" });
      }
      res.json(paymentOwnerField);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment owner field" });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const paymentOwnerFields =
        await PaymentOwnerFieldService.getAllPaymentOwnerFields();
      res.json(paymentOwnerFields);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment owner fields" });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const paymentOwnerField =
        await PaymentOwnerFieldService.updatePaymentOwnerField(
          Number(id),
          req.body
        );
      if (!paymentOwnerField) {
        return res.status(404).json({ error: "Payment owner field not found" });
      }
      res.json(paymentOwnerField);
    } catch (error) {
      res.status(500).json({ error: "Failed to update payment owner field" });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await PaymentOwnerFieldService.deletePaymentOwnerField(Number(id));
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete payment owner field" });
    }
  }

  static async getByPaymentMethodTenantId(req: Request, res: Response) {
    try {
      const { paymentMethodTenantId } = req.params;
      const paymentOwnerFields =
        await PaymentOwnerFieldService.getPaymentOwnerFieldsByPaymentMethodTenantId(
          Number(paymentMethodTenantId)
        );
      res.json(paymentOwnerFields);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment owner fields" });
    }
  }
}
