import { Request, Response } from "express";
import { PaymentReferenceService } from "./paymentReference.service";

export class PaymentReferenceController {
  static async create(req: Request, res: Response) {
    try {
      const paymentReference =
        await PaymentReferenceService.createPaymentReference(req.body);
      res.status(201).json(paymentReference);
    } catch (error) {
      res.status(500).json({ error: "Failed to create payment reference" });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const paymentReference =
        await PaymentReferenceService.getPaymentReferenceById(Number(id));
      if (!paymentReference) {
        return res.status(404).json({ error: "Payment reference not found" });
      }
      res.json(paymentReference);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment reference" });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const paymentReferences =
        await PaymentReferenceService.getAllPaymentReferences();
      res.json(paymentReferences);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment references" });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const paymentReference =
        await PaymentReferenceService.updatePaymentReference(
          Number(id),
          req.body
        );
      if (!paymentReference) {
        return res.status(404).json({ error: "Payment reference not found" });
      }
      res.json(paymentReference);
    } catch (error) {
      res.status(500).json({ error: "Failed to update payment reference" });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await PaymentReferenceService.deletePaymentReference(Number(id));
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete payment reference" });
    }
  }

  static async getByPaymentMethodTenantId(req: Request, res: Response) {
    try {
      const { paymentMethodTenantId } = req.params;
      const paymentReferences =
        await PaymentReferenceService.getPaymentReferencesByPaymentMethodTenantId(
          Number(paymentMethodTenantId)
        );
      res.json(paymentReferences);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment references" });
    }
  }
}
