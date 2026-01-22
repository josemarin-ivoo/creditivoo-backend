// src/controllers/PaymentController.ts
import { Request, Response } from "express";
import { PaymentService } from "./payment.service";

import { PaymentMethod, PaymentStatus, User } from "@prisma/client";
import { jsonToXlsxBuffer } from "@/utils/excel";

export class PaymentController {
  public static async createPayment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
    } catch (error: any) {}
  }

  public static async deletePaymentById(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const paymentId = parseInt(req.params.id);

      await PaymentService.deletePaymentById(parseInt(req.params.id));
    } catch (error: any) {
      console.log("Error en deletePaymentById", error);
      res
        .status(500)
        .json({ message: "An error occurred while deleting the payment" });
    }
  }

  public static async getTotalAmountBs(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const paymentIds = req.body.paymentIds;
      if (!paymentIds || paymentIds.length === 0) {
        res.status(400).json({ message: "paymentIds is required" });
        return;
      }
      const totalAmountBs = await PaymentService.getTotalAmountBs(paymentIds);
      res.status(200).json({ total: totalAmountBs });
    } catch (error: any) {
      console.log("Error en getTotalAmountBs", error);
      res.status(500).json({
        message: "An error occurred while retrieving the total amount",
      });
    }
  }

  public static async bulkUpdatePayments(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const paymentIds = req.body.paymentIds;
      const status = req.body.status as PaymentStatus;
      const method = req.body.method as PaymentMethod;

      const updatedPayments = await PaymentService.bulkUpdatePayments({
        paymentIds,
        status,
        method,
      });

      res.status(200).json(updatedPayments);
    } catch (error: any) {
      console.log("Error en bulkUpdatePayments", error);
      res.status(500).json({
        message: "An error occurred while bulk updating the payments",
      });
    }
  }

  public static async getAllPayments(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const {
        page,
        pageSize,
        username,
        status,
        paymentDateFrom,
        paymentDateTo,
        paymentMethodId,
        storeId,
        isRegistrationDate,
      } = req.query;

      const filters = {
        page: Number(page) || 1,
        pageSize: Number(pageSize) || 50,
        username: username ? String(username) : undefined,
        status: status ? String(status) : undefined,
        paymentDateFrom: paymentDateFrom ? String(paymentDateFrom) : undefined,
        paymentDateTo: paymentDateTo ? String(paymentDateTo) : undefined,
        paymentMethodId: paymentMethodId ? Number(paymentMethodId) : undefined,
        storeId: storeId ? Number(storeId) : undefined,
        isRegistrationDate: isRegistrationDate
          ? Boolean(isRegistrationDate)
          : undefined,
      };

      const payments = await PaymentService.getAllPayments(
        filters,
        tenantId,
        branchId
      );

      res.status(200).json(payments);
    } catch (error: any) {
      console.error("Error in getAllPayments:", error);
      res.status(500).json({
        message: "An error occurred while retrieving the payments",
      });
    }
  }

  public static async getPaymentsByUserId(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
    } catch (error: any) {}
  }

  public static async getPaymentsByPurchaseId(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const purchaseId = parseInt(req.params.purchaseId);
      const payments = await PaymentService.getPaymentsByPurchaseId(purchaseId);
      res.status(200).json(payments);
    } catch (error: any) {
      console.log("Error en getPaymentsByPurchaseId", error);
      res
        .status(500)
        .json({ message: "An error occurred while retrieving the payments" });
    }
  }

  public static async getPendingConfirmationPayments(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const payments = await PaymentService.getPendingConfirmationPayments();
      if (payments.length > 0) {
        res.status(200).json(payments);
      } else {
        res.status(404).json({ message: "Not payments pending confirmation" });
      }
    } catch (error) {
      console.log("Error en PendingConfirmationPayments", error);
      res.status(500).json({
        message:
          "An error occurred while retrieving pending confirmation payments",
      });
    }
  }

  public static async updatePaymentById(
    req: any,
    res: Response
  ): Promise<void> {
    try {
      const user = req.user as User;
      const paymentId = parseInt(req.params.id);
      const paymentData = req.body;

      const isByAdmin = true;
      const updatedPayment = await PaymentService.updatePaymentById(
        paymentId,
        paymentData,
        isByAdmin,
        user
      );

      if (updatedPayment) {
        res.status(200).json(updatedPayment);
      } else {
        res.status(404).json({ message: "Payment not found" });
      }
    } catch (error: any) {
      console.log("Error en updatePaymentById", error);
      res
        .status(500)
        .json({ message: "An error occurred while updating the payment" });
    }
  }

  public static async createMobilePayment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const paymentIds = req.body.paymentIds;
      if (!paymentIds || paymentIds.length === 0) {
        res.status(400).json({ message: "paymentIds is required" });
        return;
      }
      const mobilePayment = await PaymentService.createMobilePayment({
        paymentIds,
        phone: req.body.phone,
        bank: req.body.bank,
        reference: req.body.reference,
        paymentDate: req.body.paymentDate,
      });

      console.log("mobilePayment", mobilePayment);
      res.status(200).json(mobilePayment);
    } catch (error: any) {
      console.log("Error en createMobilePayment", error);
      res
        .status(500)
        .json({ error: "An error occurred creating mobile payment" });
    }
  }

  public static async confirmPayment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const paymentId = parseInt(req.params.paymentId);
      const request: any = req;
      const user = request.user;

      if (!paymentId) {
        res.status(400).json({ message: "Payment ID is required" });
        return;
      }

      const isByAdmin = true;
      const updatedPayment = await PaymentService.confirmPayment(
        paymentId,
        user,
        isByAdmin
      );

      res.status(200).json({
        message: "Payment confirmed successfully",
        payment: updatedPayment,
      });
    } catch (error: any) {
      console.error("Error in confirmPayment:", error);
      res
        .status(500)
        .json({ message: "An error occurred while confirming the payment" });
    }
  }

  public static async registerPayment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const request: any = req;
      const user = request.user as User;
      const { paymentDetails, paymentMethodId, storeId, invoiceNumber } =
        request.body;
      const paymentId = parseInt(req.params.paymentId);

      if (!paymentId) {
        res.status(400).json({ message: "Payment ID is required" });
        return;
      }

      const paymentData = {
        paymentId,
        paymentDetails,
        paymentMethodId,
        userId: request.user.id,
        storeId: storeId ?? null,
        invoiceNumber: invoiceNumber || null,
      };

      const isByAdmin = true;
      const updatedPayment = await PaymentService.registerPayment(
        paymentData,
        isByAdmin,
        user
      );

      res.status(200).json({
        message: "Payment registered successfully",
        payment: updatedPayment,
      });
    } catch (error: any) {
      console.error("Error in registerPayment:", error);
      res
        .status(500)
        .json({ message: "An error occurred while registering the payment" });
    }
  }

  public static async partialPayment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const request: any = req;
      const user = request.user as User;
      const paymentId = parseInt(req.params.paymentId);
      const { partialPaymentAmount, paymentDetails, paymentMethodId, storeId } =
        request.body;

      if (!paymentId) {
        res.status(400).json({ message: "Payment ID is required" });
        return;
      }

      const partialPaymentData = {
        paymentId,
        partialPaymentAmount,
        paymentDetails,
        paymentMethodId,
        userId: request.user.id,
        storeId: storeId ?? null,
      };

      const isByAdmin = true;
      const partialPayment = await PaymentService.partialPayment(
        partialPaymentData,
        isByAdmin,
        user
      );

      res.status(200).json({
        message: "Partial payment registered successfully",
        partialPayment,
      });
    } catch (error: any) {
      console.error("Error in partialPayment:", error);
      res.status(500).json({
        message: "An error occurred while registering the partial payment",
      });
    }
  }

  public static async exportPayments(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const branchId = requestWithTenant.branchId;
      const {
        username,
        status,
        paymentDateFrom,
        paymentDateTo,
        paymentMethodId,
        storeId,
        isRegistrationDate,
      } = req.query;

      if (!tenantId) {
        res.status(400).json({ message: "Tenant ID is required" });
        return;
      }

      if (!paymentDateFrom || !paymentDateTo) {
        res.status(400).json({
          message: "Es necesario seleccionar un rango de fecha de pago",
        });
        return;
      }

      if (paymentDateFrom > paymentDateTo) {
        res.status(400).json({
          message:
            "La fecha de pago desde no puede ser mayor a la fecha de pago hasta",
        });
        return;
      }

      const from = new Date(paymentDateFrom as string);
      const to = new Date(paymentDateTo as string);
      const diffTime = Math.abs(to.getTime() - from.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 100) {
        res.status(400).json({
          message: "El rango de fecha de pago no puede ser mayor a 100 días",
        });
        return;
      }

      const filters = {
        username: username ? String(username) : undefined,
        status: status ? String(status) : undefined,
        paymentDateFrom: String(paymentDateFrom),
        paymentDateTo: String(paymentDateTo),
        paymentMethodId: paymentMethodId ? Number(paymentMethodId) : undefined,
        storeId: storeId ? Number(storeId) : undefined,
        isRegistrationDate: isRegistrationDate
          ? Boolean(isRegistrationDate)
          : undefined,
      };

      const payments = await PaymentService.getAllPaymentsForExport(
        filters,
        tenantId,
        branchId
      );

      const buffer = jsonToXlsxBuffer(payments, "Pagos");

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader("Content-Disposition", "attachment; filename=pagos.xlsx");
      res.setHeader("Content-Encoding", "identity");

      res.end(buffer);
    } catch (error: any) {
      console.error("Error in exportPayments:", error);

      if (error.message === "MAX_ROWS_EXCEEDED") {
        res.status(400).json({
          message:
            "El reporte excede el límite de 50 000 filas; refine los filtros.",
        });
        return;
      }

      res.status(500).json({
        message: "An error occurred while exporting the payments",
      });
    }
  }
}
