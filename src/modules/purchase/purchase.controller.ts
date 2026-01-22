import { Request, Response } from "express";
import { PurchaseService } from "./purchase.service";
import {
  PurchaseStatus,
  User,
  PaymentStatus,
  PaymentConfirmationType,
  PaymentOrderStatus,
  PaymentOrderType,
} from "@prisma/client";
import { jsonToXlsxBuffer } from "@/utils/excel";
import { PaymentService } from "../payment/payment.service";
import { parseString } from "xml2js";
import { PaymentConfirmationRepository } from "../paymentConfirmation/paymentConfirmation.repository";
import { PaymentReferenceRepository } from "../paymentReference/paymentReference.repository";
import { PurchaseRepository } from "./purchase.repository";
import prisma from "../../prisma/client";
import { MegaSoftService } from "../../lib/integrations/megasoft";
import { FinancingRepository } from "../financing/financing.repository";
import { PointsService } from "../points/points.service";

/**
 * Generate HTML success page for payment confirmation
 */
function renderPaymentSuccessPage(data: {
  purchaseId: number;
  control: string;
  estado: string;
  codigo: string;
  descripcion: string;
  monto?: number;
  factura?: string;
  referencia?: string;
  seqnum?: string;
  voucher?: string;
}): string {
  // Escape HTML in voucher content to prevent XSS
  const escapeHtml = (text: string) => {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // Convert voucher to string if it's an object, and ensure it's a single line
  const voucherString = data.voucher
    ? typeof data.voucher === "string"
      ? data.voucher
      : JSON.stringify(data.voucher)
    : "";

  // Clean voucher: replace newlines and multiple spaces with single space, then trim
  const voucherContent = voucherString
    ? escapeHtml(voucherString.replace(/\s+/g, " ").trim())
    : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pago Exitoso - Creditivoo</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .modal {
      background: white;
      border-radius: 20px;
      max-width: 500px;
      width: 100%;
      padding: 40px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }
    .header {
      padding: 0;
      text-align: center;
      position: relative;
      background: white;
      margin-bottom: 20px;
    }
    .icon-container {
      width: 80px;
      height: 80px;
      background: #10b981;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
    }
    .icon-container::after {
      content: '✓';
      color: white;
      font-size: 50px;
      font-weight: bold;
    }
    .header h1 {
      color: #1f2937;
      font-size: 28px;
      font-weight: bold;
      margin: 0;
      margin-bottom: 10px;
    }
    .content {
      padding: 0;
      text-align: center;
    }
    .message {
      color: #6b7280;
      font-size: 16px;
      margin-bottom: 30px;
    }
    .details {
      background: #f9fafb;
      border-radius: 10px;
      padding: 20px;
      margin-top: 20px;
      text-align: left;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #e5e7eb;
      gap: 10px;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      color: #1f2937;
      font-weight: 500;
      flex-shrink: 0;
      min-width: 120px;
    }
    .detail-value {
      color: #1f2937;
      font-weight: 600;
      text-align: right;
      flex: 1;
      overflow-wrap: break-word;
      word-break: break-word;
    }
    .detail-value.amount {
      color: #10b981;
      font-size: 18px;
    }
    .voucher-row {
      padding: 10px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .voucher-row:last-child {
      border-bottom: none;
    }
    .voucher-label {
      color: #1f2937;
      font-weight: 500;
      margin-bottom: 5px;
      display: block;
      text-align: left;
    }
    .voucher-value {
      color: #1f2937;
      font-weight: normal;
      text-align: center;
      word-wrap: break-word;
      white-space: normal;
      display: block;
      width: 100%;
      max-width: 600px;
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div class="modal">
    <div class="header">
      <div class="icon-container"></div>
      <h1>¡Pago Exitoso!</h1>
    </div>
    <div class="content">
      <p class="message">Tu pago ha sido procesado correctamente.</p>
      <div class="details">
        ${
          data.descripcion
            ? `
        <div class="detail-row">
          <span class="detail-label">Estado:</span>
          <span class="detail-value">${escapeHtml(data.descripcion)}</span>
        </div>
        `
            : ""
        }
        ${
          data.monto
            ? `
        <div class="detail-row">
          <span class="detail-label">Monto:</span>
          <span class="detail-value amount">Bs.${(data.monto / 100).toFixed(2)}</span>
        </div>
        `
            : ""
        }
        ${
          data.factura
            ? `
        <div class="detail-row">
          <span class="detail-label">Factura:</span>
          <span class="detail-value">${escapeHtml(data.factura)}</span>
        </div>
        `
            : ""
        }
        ${
          data.referencia
            ? `
        <div class="detail-row">
          <span class="detail-label">Referencia:</span>
          <span class="detail-value">${escapeHtml(data.referencia)}</span>
        </div>
        `
            : ""
        }
        ${
          data.seqnum
            ? `
        <div class="detail-row">
          <span class="detail-label">Número de Secuencia:</span>
          <span class="detail-value">${escapeHtml(data.seqnum)}</span>
        </div>
        `
            : ""
        }
        ${
          voucherContent
            ? `
        <div class="voucher-row">
          <span class="voucher-label">Voucher:</span>
          <span class="voucher-value">${voucherContent}</span>
        </div>
        `
            : ""
        }
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Generate HTML error page for payment failure
 */
function renderPaymentErrorPage(data: {
  message: string;
  estado?: string;
  codigo?: string;
  descripcion?: string;
  control?: string;
  voucher?: string;
}): string {
  // Escape HTML to prevent XSS
  const escapeHtml = (text: string) => {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // Convert voucher to string if it's an object, and ensure it's a single line
  const voucherString = data.voucher
    ? typeof data.voucher === "string"
      ? data.voucher
      : JSON.stringify(data.voucher)
    : "";

  // Clean voucher: replace newlines and multiple spaces with single space, then trim
  const voucherContent = voucherString
    ? escapeHtml(voucherString.replace(/\s+/g, " ").trim())
    : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Error en el Pago - Creditivoo</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      max-width: 700px;
      width: 100%;
      padding: 40px;
      text-align: center;
    }
    .error-icon {
      width: 80px;
      height: 80px;
      background: #ef4444;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
    }
    .error-icon::after {
      content: '✕';
      color: white;
      font-size: 50px;
      font-weight: bold;
    }
    h1 {
      color: #1f2937;
      font-size: 28px;
      margin-bottom: 10px;
    }
    .message {
      color: #6b7280;
      font-size: 16px;
      margin-bottom: 30px;
    }
    .details {
      background: #fef2f2;
      border-radius: 10px;
      padding: 20px;
      margin-top: 20px;
      text-align: left;
      max-width: 600px;
      width: 100%;
      margin-left: auto;
      margin-right: auto;
    }
    .detail-row {
      padding: 10px 0;
      border-bottom: 1px solid #fee2e2;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      color: #6b7280;
      font-weight: 500;
      margin-bottom: 5px;
      display: block;
    }
    .detail-value {
      color: #dc2626;
      font-weight: 600;
      word-wrap: break-word;
      white-space: normal;
    }
    .voucher-row {
      padding: 10px 0;
      border-bottom: 1px solid #fee2e2;
      text-align: center;
    }
    .voucher-row:last-child {
      border-bottom: none;
    }
    .voucher-label {
      color: #6b7280;
      font-weight: 500;
      margin-bottom: 5px;
      display: block;
      text-align: center;
    }
    .voucher-value {
      color: #4a4a4a;
      font-weight: normal;
      word-wrap: break-word;
      white-space: normal;
      text-align: center;
      display: block;
      width: 100%;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="error-icon"></div>
    <h1>Error en el Pago</h1>
    <p class="message">${escapeHtml(data.message)}</p>
    ${
      data.descripcion || voucherContent
        ? `
    <div class="details">
      ${
        data.descripcion
          ? `
      <div class="detail-row">
        <span class="detail-label">Descripción:</span>
        <span class="detail-value">${escapeHtml(data.descripcion)}</span>
      </div>
      `
          : ""
      }
      ${
        voucherContent
          ? `
      <div class="voucher-row">
        <span class="voucher-label">Voucher:</span>
        <span class="voucher-value">${voucherContent}</span>
      </div>
      `
          : ""
      }
    </div>
    `
        : ""
    }
  </div>
</body>
</html>`;
}

interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    [key: string]: any;
  };
  params: any;
  body: any;
  query: any;
}

export class PurchaseController {
  public static async getAllPurchases(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const requestWithTenant = req as any;
      const tenantId = requestWithTenant.tenantId;
      const {
        page,
        pageSize,
        name,
        document,
        email,
        imei,
        hasOverdueInstallments,
        allPaymentsCompleted,
        status,
        purchaseDateFrom,
        purchaseDateTo,
      } = req.query;

      const filters = {
        page: Number(page) || 1,
        pageSize: Number(pageSize) || 10,
        name: name ? String(name) : undefined,
        document: document ? String(document) : undefined,
        email: email ? String(email) : undefined,
        hasOverdueInstallments:
          hasOverdueInstallments !== undefined
            ? hasOverdueInstallments === "true"
            : undefined,
        allPaymentsCompleted:
          allPaymentsCompleted !== undefined
            ? allPaymentsCompleted === "true"
            : undefined,
        status: status ? String(status) : undefined,
        imei: imei ? String(imei) : undefined,
        purchaseDateFrom: purchaseDateFrom
          ? String(purchaseDateFrom)
          : undefined,
        purchaseDateTo: purchaseDateTo ? String(purchaseDateTo) : undefined,
        tenantId,
      };

      const purchases = await PurchaseService.getAllPurchases(filters);
      res.status(200).json(purchases);
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ error: "An error occurred while retrieving the purchases" });
    }
  }

  public static async exportPurchases(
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
        purchaseDateFrom,
        purchaseDateTo,
        storeId,
        sellerId,
        imei,
      } = req.query;

      if (!tenantId) {
        res.status(400).json({ message: "Tenant ID is required" });
        return;
      }

      if (!purchaseDateFrom || !purchaseDateTo) {
        res.status(400).json({
          message: "Es necesario seleccionar un rango de fecha de compra",
        });
        return;
      }

      if (purchaseDateFrom > purchaseDateTo) {
        res.status(400).json({
          message:
            "La fecha de compra desde no puede ser mayor a la fecha de compra hasta",
        });
        return;
      }

      const from = new Date(purchaseDateFrom as string);
      const to = new Date(purchaseDateTo as string);
      const diffTime = Math.abs(to.getTime() - from.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 100) {
        res.status(400).json({
          message: "El rango de fecha de compra no puede ser mayor a 100 días",
        });
        return;
      }

      const filters = {
        username: username ? String(username) : undefined,
        status: status ? String(status) : undefined,
        purchaseDateFrom: String(purchaseDateFrom),
        purchaseDateTo: String(purchaseDateTo),
        storeId: storeId ? Number(storeId) : undefined,
        sellerId: sellerId ? Number(sellerId) : undefined,
        imei: imei ? String(imei) : undefined,
      };

      const purchases = await PurchaseService.getAllPurchasesForExport(
        filters,
        tenantId,
        branchId
      );

      const buffer = jsonToXlsxBuffer(purchases, "Compras");

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader("Content-Disposition", "attachment; filename=compras.xlsx");
      res.setHeader("Content-Encoding", "identity");

      res.end(buffer);
    } catch (error: any) {
      console.error("Error in exportPurchases:", error);

      if (error.message === "MAX_ROWS_EXCEEDED") {
        res.status(400).json({
          message:
            "El reporte excede el límite de 50 000 filas; refine los filtros.",
        });
        return;
      }

      res.status(500).json({
        message: "An error occurred while exporting the purchases",
      });
    }
  }

  public static async getPurchaseById(
    req: Request,
    res: Response
  ): Promise<void> {
    const purchase = await PurchaseService.getPurchaseById(
      Number(req.params.purchaseId)
    );
    if (purchase) {
      res.json(purchase);
    } else {
      res.status(404).json({ message: "Purchase not found" });
    }
  }

  public static async movePurchaseToInReview(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> {
    try {
      const user = req.user as any;
      if (!user) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }
      console.log("user", user);
      const purchase = await PurchaseService.findPurchaseDraftByUserId(user.id);
      if (!purchase) {
        res.status(404).json({ message: "Compra no encontrada" });
        return;
      }

      if (
        purchase.status !== PurchaseStatus.DRAFT &&
        purchase.status !== PurchaseStatus.IN_REVIEW_BY_CLIENT
      ) {
        res.status(400).json({ message: "Purchase is not in draft status" });
        return;
      }

      if (purchase.userId !== user.id) {
        res
          .status(400)
          .json({ message: "You are not the owner of this purchase" });
        return;
      }

      const updatedPurchase = await PurchaseService.updatePurchase(
        purchase.id,
        {
          status: PurchaseStatus.IN_REVIEW_BY_CLIENT,
        }
      );

      if (updatedPurchase) {
        res.json(updatedPurchase);
      } else {
        res.status(404).json({ message: "Purchase not found" });
      }
    } catch (error) {
      console.error(error);
      res.status(500).json({
        message: "An error occurred while moving the purchase to in review",
      });
    }
  }

  static async getPurchasesByUserId(req: Request, res: Response) {
    const { userId } = req.params;
    try {
      console.log("userId", userId);
      const purchases = await PurchaseService.getPurchasesByUserId(
        Number(userId)
      );
      if (purchases.length > 0) {
        res.status(200).json(purchases);
      } else {
        res.status(404).json({ message: "No purchases found for this user" });
      }
    } catch (error) {
      res
        .status(500)
        .json({ error: "An error occurred while retrieving the purchases" });
    }
  }

  public static async createPurchase(req: any, res: Response): Promise<void> {
    try {
      const { user } = req;
      if (!user) {
        res.status(401).json({ message: "User not authenticated." });
        return;
      }

      const purchaseData = {
        ...req.body,
        status: PurchaseStatus.DRAFT,
        sellerId: user.id,
      };

      const purchase = await PurchaseService.createPurchase(purchaseData);
      res.status(201).json(purchase);
    } catch (error: any) {
      console.error(error);
      res.status(400).json({ message: error.message });
    }
  }

  public static async updatePurchase(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const purchase = await PurchaseService.updatePurchase(
        Number(req.params.id),
        req.body
      );
      if (purchase) {
        res.json(purchase);
      } else {
        res.status(404).json({ message: "Purchase not found" });
      }
    } catch (error: any) {
      console.error(error);
      res.status(400).json({ message: error.message });
      return;
    }
  }

  public static async acceptTermsAndConditions(
    req: Request,
    res: Response
  ): Promise<void> {
    const purchase = await PurchaseService.acceptTermsAndConditions(
      Number(req.params.id)
    );
    if (purchase) {
      res.json(purchase);
    } else {
      res.status(404).json({ message: "Purchase not found" });
    }
  }

  public static async deletePurchase(
    req: Request,
    res: Response
  ): Promise<void> {
    const purchase = await PurchaseService.deletePurchase(
      Number(req.params.id)
    );
    if (purchase) {
      res.status(204).send();
    } else {
      res.status(404).json({ message: "Purchase not found" });
    }
  }

  /**
   * Webhook endpoint for payment validator transaction confirmation
   * Receives XML response from payment gateway and updates payment status
   * @route POST /purchases/paymentValidator/transaction/confirm/p/@control@
   * Note: In Express the route uses :control, but in documentation it's shown as @control@
   */
  public static async paymentValidatorWebhook(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { control } = req.params;

      // Validate that only control parameter is present, no query params or body
      if (Object.keys(req.query).length > 0) {
        res.status(400).send(
          renderPaymentErrorPage({
            message:
              "Solicitud inválida: solo se permite el parámetro control en la URL",
          })
        );
        return;
      }

      if (req.body && Object.keys(req.body).length > 0) {
        res.status(400).send(
          renderPaymentErrorPage({
            message: "Solicitud inválida: no se permite body en la solicitud",
          })
        );
        return;
      }

      // Validate control parameter
      if (
        !control ||
        typeof control !== "string" ||
        control.trim().length === 0
      ) {
        res.status(400).send(
          renderPaymentErrorPage({
            message: "Parámetro control inválido: control es requerido",
          })
        );
        return;
      }

      try {
        // First, find PaymentOrder by control/referencia
        // The control can be stored in either the 'control' field or the 'referencia' field
        const paymentOrder = await prisma.paymentOrder.findFirst({
          where: {
            OR: [{ control: control }, { referencia: control }],
          },
          include: {
            purchase: true,
          },
        });

        console.log("[PAYMENT_VALIDATOR_WEBHOOK] PaymentOrder search:", {
          control,
          controlType: typeof control,
          controlLength: control.length,
          found: !!paymentOrder,
          paymentOrderId: paymentOrder?.id,
          paymentOrderControl: paymentOrder?.control,
          paymentOrderReferencia: paymentOrder?.referencia,
        });

        // If not found, try to find any PaymentOrder with similar control (for debugging)
        if (!paymentOrder) {
          const allRecentOrders = await prisma.paymentOrder.findMany({
            where: {
              OR: [
                { control: { contains: control.substring(0, 10) } },
                { referencia: { contains: control.substring(0, 10) } },
              ],
            },
            take: 5,
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              control: true,
              referencia: true,
              purchaseId: true,
              createdAt: true,
            },
          });
          console.log(
            "[PAYMENT_VALIDATOR_WEBHOOK] Recent PaymentOrders (for debugging):",
            allRecentOrders
          );
        }

        if (!paymentOrder) {
          res.status(404).send(
            renderPaymentErrorPage({
              message:
                "Orden de pago no encontrada para el control proporcionado",
              control,
            })
          );
          return;
        }

        const isMultiplePaymentsOrder =
          paymentOrder.type === PaymentOrderType.MULTIPLE_PAYMENTS;

        // Check if this is a test payment (has isTestPayment in metadata)
        const metadata = (paymentOrder.metadata as any) || {};
        const isTestPayment = metadata.isTestPayment === true;

        // Get purchaseId from PaymentOrder (may be null for MULTIPLE_PAYMENTS or test payments)
        const purchaseId = paymentOrder.purchaseId;

        // For MULTIPLE_PAYMENTS and test payments, purchaseId is optional
        // For other types, purchaseId is required
        if (!isMultiplePaymentsOrder && !isTestPayment && !purchaseId) {
          res.status(400).send(
            renderPaymentErrorPage({
              message: "La orden de pago no está asociada a una compra",
              control,
            })
          );
          return;
        }

        // Query status from MegaSoft
        const queryResult = await MegaSoftService.queryStatus({
          control: control,
        });

        console.log(
          `[PAYMENT_VALIDATOR_WEBHOOK] MegaSoft QueryStatus result:`,
          queryResult
        );

        // Convert the query result to the format we expect
        const estadoStr = String(queryResult.estado || "").trim();
        const codigoStr = String(queryResult.codigo || "").trim();
        const descripcionStr = String(queryResult.descripcion || "").trim();
        const facturaStr = String(queryResult.factura || "").trim();
        const authidStr = String(queryResult.authid || "").trim();
        const referenciaStr = String(queryResult.referencia || control).trim();
        const seqnumStr = queryResult.seqnum
          ? String(queryResult.seqnum).trim()
          : undefined;
        const monto = queryResult.monto ? Number(queryResult.monto) : undefined;
        const voucherStr = String(queryResult.voucher || "").trim();

        // For non-MULTIPLE_PAYMENTS and non-test orders, verify purchase exists
        // (For MULTIPLE_PAYMENTS and test payments, we don't need purchase)
        let payment = null;
        if (!isMultiplePaymentsOrder && !isTestPayment && purchaseId) {
          payment = await PurchaseService.getPurchaseById(purchaseId);
          if (!payment) {
            res.status(404).send(
              renderPaymentErrorPage({
                message: "Compra no encontrada",
                control,
                voucher: voucherStr,
              })
            );
            return;
          }
        }

        // Determine payment status based on estado and codigo
        // According to MegaSoft: estado = A AND codigo = 00 means successful payment
        const estado = estadoStr.toUpperCase();
        const codigo = codigoStr;
        const isSuccessful = estado === "A" && codigo === "00";

        let paymentStatus: "APPROVED" | "PENDING" | "REJECTED";
        let orderStatus: PaymentOrderStatus;

        if (isSuccessful) {
          paymentStatus = "APPROVED";
          orderStatus = PaymentOrderStatus.APPROVED;
        } else if (estado === "R") {
          paymentStatus = "REJECTED";
          orderStatus = PaymentOrderStatus.REJECTED;
        } else {
          paymentStatus = "PENDING";
          orderStatus = PaymentOrderStatus.PENDING;
        }

        // Create PaymentConfirmation record and update PaymentOrder
        // Track completed payments and purchases for operations outside transaction
        const completedPaymentIds: number[] = [];
        const completedPurchaseIds: number[] = [];

        await prisma.$transaction(
          async (tx) => {
            // Update PaymentOrder status and metadata with MegaSoft response
            await tx.paymentOrder.update({
              where: { id: paymentOrder.id },
              data: {
                status: orderStatus,
                metadata: {
                  ...((paymentOrder.metadata as any) || {}),
                  // Add MegaSoft response data to metadata
                  megasoftResponse: {
                    estado: estadoStr,
                    codigo: codigoStr,
                    descripcion: descripcionStr,
                    monto: monto,
                    factura: facturaStr,
                    authid: authidStr,
                    referencia: referenciaStr,
                    voucher: voucherStr,
                  },
                  confirmedAt: new Date().toISOString(),
                },
              },
            });

            // Create payment confirmation (only for non-MULTIPLE_PAYMENTS and non-test orders)
            // For MULTIPLE_PAYMENTS, we create individual confirmations per payment
            // For test payments, we don't create PaymentConfirmation (no purchase to confirm)
            if (
              !isMultiplePaymentsOrder &&
              !isTestPayment &&
              purchaseId &&
              payment
            ) {
              await PaymentConfirmationRepository.create(
                {
                  type: PaymentConfirmationType.PURCHASE,
                  purchaseId: purchaseId,
                  control: control,
                  estado: estadoStr,
                  codigo: codigoStr,
                  descripcion: descripcionStr,
                  monto: monto,
                  factura: facturaStr,
                  authid: authidStr,
                  referencia: referenciaStr,
                  rawData: queryResult, // Store query result
                  tenantId: payment.tenantId || undefined,
                  branchId: payment.branchId || undefined,
                },
                tx
              );
            }

            // Handle MULTIPLE_PAYMENTS order type
            if (isMultiplePaymentsOrder && isSuccessful) {
              // Get payment IDs from paymentOrder.paymentIds or metadata
              const paymentIds =
                (paymentOrder.paymentIds as number[]) ||
                ((paymentOrder.metadata as any)?.paymentIds as number[]) ||
                [];

              if (paymentIds.length === 0) {
                console.error(
                  `[PAYMENT_VALIDATOR_WEBHOOK] No payment IDs found in MULTIPLE_PAYMENTS order ${paymentOrder.id}`
                );
              } else {
                console.log(
                  `[PAYMENT_VALIDATOR_WEBHOOK] Processing ${paymentIds.length} payments for MULTIPLE_PAYMENTS order`
                );

                // Get all payments
                const payments = await tx.payment.findMany({
                  where: {
                    id: { in: paymentIds },
                  },
                  include: {
                    purchase: true,
                  },
                });

                // Process each payment
                for (const payment of payments) {
                  // Only process payments that are not already completed
                  if (payment.status !== PaymentStatus.COMPLETED) {
                    // Create PaymentReference for this payment
                    const paymentReference =
                      await PaymentReferenceRepository.create(
                        {
                          paymentData: {
                            control: control,
                            referencia: referenciaStr,
                            estado: estadoStr,
                            codigo: codigoStr,
                            descripcion: descripcionStr,
                            monto: monto,
                            factura: facturaStr,
                            authid: authidStr,
                            paymentOrderId: paymentOrder.id,
                            paidAt: new Date().toISOString(),
                          },
                          tenantId: payment.tenantId || undefined,
                          branchId: payment.branchId || undefined,
                          // paymentMethodTenantId is optional - we don't have it for MegaSoft payments
                        },
                        tx
                      );

                    // Mark payment as completed
                    await tx.payment.update({
                      where: { id: payment.id },
                      data: {
                        status: PaymentStatus.COMPLETED,
                        paidAt: new Date(),
                        paymentReferenceId: paymentReference.id,
                      },
                    });

                    // Track completed payment for operations outside transaction
                    completedPaymentIds.push(payment.id);

                    // Create PaymentConfirmation for this specific payment
                    await PaymentConfirmationRepository.create(
                      {
                        type: PaymentConfirmationType.PAYMENT,
                        paymentId: payment.id,
                        purchaseId: payment.purchaseId || undefined,
                        control: control,
                        estado: estadoStr,
                        codigo: codigoStr,
                        descripcion: descripcionStr,
                        monto: payment.amount.toNumber(),
                        factura: facturaStr,
                        authid: authidStr,
                        referencia: referenciaStr,
                        rawData: queryResult,
                        tenantId: payment.tenantId || undefined,
                        branchId: payment.branchId || undefined,
                      },
                      tx
                    );
                  }
                }

                const uniquePurchaseIds = [
                  ...new Set(
                    payments
                      .map((p) => p.purchaseId)
                      .filter((id): id is number => id !== null)
                  ),
                ];

                // Check each purchase to see if all payments are completed
                for (const purchaseIdToCheck of uniquePurchaseIds) {
                  // Get the purchase with all its payments
                  const purchaseToCheck = await tx.purchase.findUnique({
                    where: { id: purchaseIdToCheck },
                    include: {
                      payments: true,
                    },
                  });

                  if (!purchaseToCheck) {
                    console.warn(
                      `[PAYMENT_VALIDATOR_WEBHOOK] Purchase ${purchaseIdToCheck} not found, skipping completion check`
                    );
                    continue;
                  }

                  // Check if all payments are completed
                  const allPaymentsCompleted = purchaseToCheck.payments.every(
                    (p) => p.status === PaymentStatus.COMPLETED
                  );

                  // Check if purchase is not already completed
                  const isNotCompleted =
                    purchaseToCheck.status !== PurchaseStatus.COMPLETED;

                  if (allPaymentsCompleted && isNotCompleted) {
                    // Mark purchase as completed
                    await PurchaseRepository.updatePurchase(
                      purchaseIdToCheck,
                      {
                        status: PurchaseStatus.COMPLETED,
                      },
                      tx
                    );

                    console.log(
                      `[PAYMENT_VALIDATOR_WEBHOOK] ✅ Purchase ${purchaseIdToCheck} marked as COMPLETED (all ${purchaseToCheck.payments.length} payments are completed)`
                    );

                    // Track completed purchase for operations outside transaction
                    completedPurchaseIds.push(purchaseIdToCheck);
                  }
                }
              }
            } else if (!isMultiplePaymentsOrder && !isTestPayment) {
              // Handle regular purchase or subscription purchase orders
              // Skip test payments - they don't have purchases
              // Verify payment exists (already checked above, but verify again in transaction)
              if (!purchaseId) {
                throw new Error(
                  "PurchaseId is required for non-test payment orders"
                );
              }

              const paymentInTx = await tx.purchase.findUnique({
                where: { id: purchaseId },
              });
              if (!paymentInTx) {
                throw new Error("Compra no encontrada en la transacción");
              }

              // Check if this is a subscription purchase
              const isSubscriptionPurchase =
                paymentInTx.isForPlanSubscription === true;

              // Update purchase status based on payment result
              if (isSuccessful) {
                if (isSubscriptionPurchase) {
                  // For subscription purchases, mark as COMPLETED and set user as Plus
                  await PurchaseRepository.updatePurchase(
                    purchaseId!,
                    {
                      status: PurchaseStatus.COMPLETED,
                    },
                    tx
                  );

                  // Update user to Plus status
                  await tx.user.update({
                    where: { id: paymentInTx.userId },
                    data: {
                      isPlusUser: true,
                    },
                  });
                } else {
                  // For regular purchases, mark as IN_PROGRESS
                  await PurchaseRepository.updatePurchase(
                    purchaseId!,
                    {
                      status: PurchaseStatus.IN_PROGRESS,
                    },
                    tx
                  );

                  // Get purchase with payments within transaction
                  const purchaseWithPayments = await tx.purchase.findUnique({
                    where: { id: purchaseId! },
                    include: { payments: true },
                  });

                  // First, mark initial payment as completed if it exists and is not completed
                  if (purchaseWithPayments?.payments) {
                    const initialPayment = (
                      purchaseWithPayments.payments as any[]
                    ).find((p: any) => p.isInitialPayment === true);

                    if (
                      initialPayment &&
                      initialPayment.status !== PaymentStatus.COMPLETED
                    ) {
                      // Mark initial payment as completed within transaction
                      await tx.payment.update({
                        where: { id: initialPayment.id },
                        data: {
                          status: PaymentStatus.COMPLETED,
                          paidAt: new Date(),
                        },
                      });

                      // IMPORTANT: Release credit that was reserved for the initial payment (if any)
                      // This handles TWO scenarios:
                      // 1. Credit WAS reserved when purchase was created: Release it now
                      // 2. Credit was NOT reserved: This will do nothing (no error, just returns)
                      // This must happen BEFORE reserving credit for the purchase
                      // so that reserveCreditForPurchase knows the initial is already paid
                      try {
                        const initialPaymentAmount =
                          initialPayment.amount.toNumber();
                        console.log(
                          `[PAYMENT_VALIDATOR_WEBHOOK] Attempting to release credit for initial payment ${initialPayment.id}, amount: ${initialPaymentAmount}`
                        );

                        // Try to release credit - this will find and release if it exists
                        // If credit wasn't reserved, this will return early without error
                        await PurchaseService.releaseInitialPaymentCredit(
                          purchaseId!,
                          tx
                        );

                        console.log(
                          `[PAYMENT_VALIDATOR_WEBHOOK] ✅ Credit released for initial payment ${initialPayment.id} (or was not reserved)`
                        );
                      } catch (error: any) {
                        // If release fails for any reason, log but don't fail the transaction
                        // This is OK - reserveCreditForPurchase will handle credit reservation correctly
                        console.warn(
                          `[PAYMENT_VALIDATOR_WEBHOOK] Could not release initial payment credit:`,
                          error.message
                        );
                        // Don't fail the confirmation if credit release fails
                      }
                    }
                  }

                  // Reserve credit for the purchase (financed amount only, since initial is already paid)
                  // This must happen AFTER marking initial payment as completed and releasing its credit
                  try {
                    await PurchaseService.reserveCreditForPurchase(
                      purchaseId!,
                      tx
                    );
                  } catch (error: any) {
                    console.error(
                      `Error reserving credit for purchase ${purchaseId}:`,
                      error
                    );
                  }

                  // Award points for high initial payment (outside transaction for efficiency)
                  try {
                    const fullPurchase = await PurchaseService.getPurchaseById(
                      purchaseId!
                    );
                    const financingType =
                      await FinancingRepository.getFinancingByPurchaseId(
                        purchaseId!
                      );
                    if (
                      financingType &&
                      financingType.points &&
                      financingType.points > 0
                    ) {
                      await PointsService.awardPoints(
                        fullPurchase!.userId,
                        "HIGH_INITIAL_PAYMENT",
                        {
                          financingTypeId: financingType.id,
                          financingTypeName: financingType.name,
                          points: financingType.points,
                        }
                      );
                    }
                  } catch (error: any) {
                    console.error(
                      `Error awarding points for high initial payment ${purchaseId}:`,
                      error
                    );
                  }
                }
              } else {
                await PurchaseRepository.updatePurchase(
                  purchaseId!,
                  {
                    status: PurchaseStatus.PENDING_INVOICE,
                  },
                  tx
                );
              }
            }
          },
          {
            maxWait: 60000, // Maximum time to wait for a transaction slot (60 seconds)
            timeout: 120000, // Maximum time the transaction can run (120 seconds / 2 minutes)
          }
        );

        for (const paymentId of completedPaymentIds) {
          try {
            const { PurchaseService } = await import(
              "../purchase/purchase.service"
            );
            await PurchaseService.restoreCreditForPayment(paymentId);
          } catch (error: any) {
            console.error(
              `[PAYMENT_VALIDATOR_WEBHOOK] Error restoring credit for payment ${paymentId}:`,
              error
            );
          }
        }

        for (const paymentId of completedPaymentIds) {
          try {
            const { PointsService } = await import("../points/points.service");
            await PointsService.awardPointsForPayment(paymentId);
          } catch (error: any) {
            console.error(
              `[PAYMENT_VALIDATOR_WEBHOOK] Error awarding points for payment ${paymentId}:`,
              error
            );
          }
        }

        for (const purchaseId of completedPurchaseIds) {
          try {
            const { PointsService } = await import("../points/points.service");
            await PointsService.awardPointsForPurchaseCompletion(purchaseId);
          } catch (error: any) {
            console.error(
              `[PAYMENT_VALIDATOR_WEBHOOK] Error awarding points for purchase completion ${purchaseId}:`,
              error
            );
            // Don't fail purchase completion if points award fails
          }
        }

        // Return HTML view based on payment status
        if (isSuccessful) {
          res.status(200).send(
            renderPaymentSuccessPage({
              purchaseId: purchaseId || 0, // Use 0 if no purchaseId (MULTIPLE_PAYMENTS)
              control,
              estado: estadoStr,
              codigo: codigoStr,
              voucher: voucherStr,
              descripcion: descripcionStr,
              monto,
              factura: facturaStr,
              referencia: referenciaStr,
              seqnum: seqnumStr,
            })
          );
        } else {
          res.status(200).send(
            renderPaymentErrorPage({
              message:
                estadoStr === "R"
                  ? "El pago fue rechazado"
                  : "El pago está pendiente de confirmación",
              estado: estadoStr,
              codigo: codigoStr,
              descripcion: descripcionStr,
              control,
              voucher: voucherStr,
            })
          );
        }
      } catch (error: any) {
        console.error(
          `[PAYMENT_VALIDATOR_WEBHOOK] Error querying MegaSoft:`,
          error
        );
        res.status(500).send(
          renderPaymentErrorPage({
            message: "Error al consultar el estado del pago",
            control,
          })
        );
      }
    } catch (error: any) {
      console.error("Error in paymentValidatorWebhook:", error);
      res.status(500).send(
        renderPaymentErrorPage({
          message: "Ocurrió un error al procesar la solicitud",
        })
      );
    }
  }

  /**
   * Simulate purchase payment plan
   * Returns a simulation of the purchase payment plan
   */
  public static async simulatePurchase(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { purchaseId } = req.params;

      if (!purchaseId) {
        res.status(400).json({ message: "Purchase ID is required" });
        return;
      }

      const purchaseIdNumber = Number(purchaseId);
      if (isNaN(purchaseIdNumber)) {
        res.status(400).json({ message: "Invalid purchase ID" });
        return;
      }

      const simulation =
        await PurchaseService.simulatePurchase(purchaseIdNumber);

      console.log("simulation", simulation);
      res.status(200).json(simulation);
    } catch (error: any) {
      console.error(error);
      res.status(400).json({ message: error.message });
    }
  }
}
