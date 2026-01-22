import { Request, Response } from "express";
import { FinancingService } from "./financing.service";
import { mapFinancingResponse } from "@/response/FinancingMapper";

export class FinancingController {
  public static async getAllFinancing(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { page, pageSize } = req.query;

      const financing = await FinancingService.getAllFinancing(
        Number(page) || 1,
        Number(pageSize) || 10
      );
      res.json(financing);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  public static async getFinancing(req: Request, res: Response): Promise<void> {
    try {
      const financing = await FinancingService.getFinancing(
        Number(req.params.id)
      );
      if (!financing) {
        res.status(404).json({ message: "Financing not found" });
        return;
      }
      res.json(mapFinancingResponse(financing));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  // public static async getFinancingOptionsForDevice(
  //   req: Request,
  //   res: Response
  // ): Promise<void> {
  //   try {
  //     const financingId = Number(req.params.financingId);
  //     const devicePriceId = Number(req.params.devicePriceId);

  //     const financing = await FinancingService.getFinancingOptionsForDevice({
  //       devicePriceId,
  //       financingId
  //     });
  //     res.json(financing);
  //   } catch (error: any) {
  //     res.status(500).json({ message: error.message });
  //   }
  // }

  public static async getFinancingOptionsForProduct(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const financingId = Number(req.params.financingId);
      const productPriceId = Number(req.params.productPriceId);
      const financing = await FinancingService.getFinancingOptionsForProduct({
        productPriceId,
        financingId,
      });
      res.json(financing);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  public static async createFinancing(req: any, res: Response): Promise<void> {
    try {
      const user = req.user as any;
      req.body.sellerId = user.id;
      req.body.sellerName = user.name;
      req.body.sellerLastName = user.last_name;
      const financing = await FinancingService.createFinancing(req.body);
      res.json(mapFinancingResponse(financing));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  public static async updateFinancing(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const financing = await FinancingService.updateFinancing(
        Number(req.params.id),
        req.body
      );
      if (!financing) {
        res.status(404).json({ message: "Financing not found" });
        return;
      }
      res.json(mapFinancingResponse(financing));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  public static async deleteFinancing(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const financing = await FinancingService.deleteFinancing(
        Number(req.params.id)
      );
      res.json({ message: "Financiamiento eliminado exitosamente", financing });
    } catch (error: any) {
      if (error.message.includes("No se puede eliminar")) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({
          message:
            "Error interno del servidor al intentar eliminar financiamiento",
        });
      }
    }
  }

  public static async softDeleteFinancing(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const financing = await FinancingService.softDeleteFinancing(
        Number(req.params.id)
      );
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async createFinancingFromPurchase(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { purchaseId, amount, installmentsCount } = req.body;

      if (!purchaseId || !amount || !installmentsCount) {
        res.status(400).json({
          message:
            "purchaseId, amount, and installmentsCount are required fields",
        });
        return;
      }

      const financing = await FinancingService.createFinancingFromPurchase({
        purchaseId: Number(purchaseId),
        amount: Number(amount),
        installmentsCount: Number(installmentsCount),
      });

      res.status(201).json(mapFinancingResponse(financing));
    } catch (error: any) {
      if (error.message === "Purchase not found") {
        res.status(404).json({ message: error.message });
      } else if (
        error.message.includes("must be greater than 0") ||
        error.message.includes("required")
      ) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(500).json({ message: error.message });
      }
    }
  }
}
