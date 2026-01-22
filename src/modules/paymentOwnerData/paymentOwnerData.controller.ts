import { Request, Response } from "express";
import { PaymentOwnerDataService } from "./paymentOwnerData.service";

export class PaymentOwnerDataController {
  static async create(req: Request, res: Response) {
    try {
      const paymentOwnerData =
        await PaymentOwnerDataService.createPaymentOwnerData(req.body);
      res.status(201).json(paymentOwnerData);
    } catch (error) {
      res.status(500).json({ error: "Failed to create payment owner data" });
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const paymentOwnerData =
        await PaymentOwnerDataService.getPaymentOwnerDataById(Number(id));
      if (!paymentOwnerData) {
        return res.status(404).json({ error: "Payment owner data not found" });
      }
      res.json(paymentOwnerData);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment owner data" });
    }
  }

  static async getAll(req: Request, res: Response) {
    try {
      const paymentOwnerData =
        await PaymentOwnerDataService.getAllPaymentOwnerData();
      res.json(paymentOwnerData);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment owner data" });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const paymentOwnerData =
        await PaymentOwnerDataService.updatePaymentOwnerData(
          Number(id),
          req.body
        );
      if (!paymentOwnerData) {
        return res.status(404).json({ error: "Payment owner data not found" });
      }
      res.json(paymentOwnerData);
    } catch (error) {
      res.status(500).json({ error: "Failed to update payment owner data" });
    }
  }

  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await PaymentOwnerDataService.deletePaymentOwnerData(Number(id));
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete payment owner data" });
    }
  }

  static async getByPaymentMethodTenantId(req: Request, res: Response) {
    try {
      const { paymentMethodTenantId } = req.params;
      const paymentOwnerData =
        await PaymentOwnerDataService.getPaymentOwnerDataByPaymentMethodTenantId(
          Number(paymentMethodTenantId)
        );
      res.json(paymentOwnerData);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment owner data" });
    }
  }
}
