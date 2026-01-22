import { Request, Response } from "express";
import {
  MegaSoftPaymentService,
  SUBSCRIPTION_AMOUNT,
} from "./megasoft.service";
import {
  CreatePaymentOrderInput,
  VerifyPaymentOrderInput,
  CreateMultiplePaymentsOrderInput,
} from "./megasoft.validator";
import { PurchaseRepository } from "../purchase/purchase.repository";
import prisma from "../../prisma/client";
import { MegaSoftService } from "../../lib/integrations/megasoft";
import { PaymentOrderStatus, PaymentOrderType } from "@prisma/client";

export class MegaSoftController {
  /**
   * Create payment order
   * @route POST /api/megasoft/payment-order
   */
  public static async createPaymentOrder(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const request = req.body as CreatePaymentOrderInput;

      const result = await MegaSoftPaymentService.createPaymentOrder(
        userId,
        request
      );

      // Check if payment was automatically completed (paymentUrl is empty or null)
      // Also check if referencia starts with "AUTO_COMPLETED" as an additional indicator
      const isAutoCompleted =
        !result.paymentUrl ||
        result.paymentUrl.trim() === "" ||
        result.referencia.startsWith("AUTO_COMPLETED");

      if (isAutoCompleted) {
        res.status(200).json({
          message: "Initial payment completed automatically (amount was 0)",
          paymentUrl: null,
          referencia: result.referencia,
          autoCompleted: true,
          isAlreadyVerified: true, // Payment was automatically verified/completed
          requiresPayment: false, // No payment needed
        });
        return;
      }

      res.status(200).json({
        message: "Payment order created successfully",
        paymentUrl: result.paymentUrl,
        referencia: result.referencia,
        autoCompleted: false,
        isAlreadyVerified: false, // Payment needs to be processed via MegaSoft
        requiresPayment: true, // Payment is required
      });
    } catch (error: any) {
      console.error("Error creating payment order:", error);
      res.status(500).json({
        message: "Failed to create payment order",
        error: error.message,
      });
    }
  }

  /**
   * Create payment order for multiple payments
   * @route POST /api/megasoft/multiple-payments-order
   */
  public static async createMultiplePaymentsOrder(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const request = req.body as CreateMultiplePaymentsOrderInput;

      const result = await MegaSoftPaymentService.createMultiplePaymentsOrder(
        userId,
        request
      );

      res.status(200).json({
        message: "Multiple payments order created successfully",
        paymentUrl: result.paymentUrl,
        referencia: result.referencia,
        autoCompleted: false,
        isAlreadyVerified: false,
        requiresPayment: true,
      });
    } catch (error: any) {
      console.error("Error creating multiple payments order:", error);
      res.status(500).json({
        message: "Failed to create multiple payments order",
        error: error.message,
      });
    }
  }

  /**
   * Confirm payment status
   * @route POST /api/megasoft/payment/confirm
   */
  public static async confirmPayment(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      // Validate that only expected body fields are present
      const { control, purchaseId, tipo } = req.body;

      // Check for unexpected fields
      const allowedFields = ["control", "purchaseId", "tipo"];
      const receivedFields = Object.keys(req.body || {});
      const unexpectedFields = receivedFields.filter(
        (field) => !allowedFields.includes(field)
      );

      if (unexpectedFields.length > 0) {
        res.status(400).json({
          message: "Invalid request: unexpected fields in body",
          unexpected_fields: unexpectedFields,
          allowed_fields: allowedFields,
        });
        return;
      }

      // Validate query params - should be empty
      if (Object.keys(req.query).length > 0) {
        res.status(400).json({
          message: "Invalid request: query parameters are not allowed",
          received_query_params: Object.keys(req.query),
        });
        return;
      }

      if (!control) {
        res.status(400).json({ message: "Control (referencia) is required" });
        return;
      }

      // Validate control is a string
      if (typeof control !== "string" || control.trim().length === 0) {
        res.status(400).json({
          message: "Invalid control: must be a non-empty string",
        });
        return;
      }

      // purchaseId is optional for subscription payments
      // For purchase payments, we validate it
      if (purchaseId) {
        // Verify purchase belongs to user
        const purchase = await PurchaseRepository.getPurchaseById(
          Number(purchaseId)
        );
        if (!purchase) {
          res.status(404).json({ message: "Purchase not found" });
          return;
        }

        if (purchase.userId !== userId) {
          res.status(403).json({
            message: "Purchase does not belong to the authenticated user",
          });
          return;
        }
      }

      const result = await MegaSoftPaymentService.confirmPayment(
        control,
        purchaseId ? Number(purchaseId) : 0,
        tipo
      );

      res.status(200).json({
        message: "Payment status confirmed",
        status: result.status,
        description: result.description,
        estado: result.estado,
        codigo: result.codigo,
        authid: result.authid,
        referencia: result.referencia,
      });
    } catch (error: any) {
      console.error("Error confirming payment:", error);
      res.status(500).json({
        message: "Failed to confirm payment",
        error: error.message,
      });
    }
  }

  /**
   * Create subscription payment order
   * @route POST /api/megasoft/subscription-payment-order
   */
  public static async createSubscriptionPaymentOrder(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const result =
        await MegaSoftPaymentService.createSubscriptionPaymentOrder(userId);

      res.status(200).json({
        message: "Subscription payment order created successfully",
        paymentUrl: result.paymentUrl,
        referencia: result.referencia,
      });
    } catch (error: any) {
      console.error("Error creating subscription payment order:", error);
      res.status(500).json({
        message: "Failed to create subscription payment order",
        error: error.message,
      });
    }
  }

  /**
   * Get subscription amount
   * @route GET /api/megasoft/subscription-amount
   */
  public static async getSubscriptionAmount(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      res.status(200).json({
        amount: SUBSCRIPTION_AMOUNT,
      });
    } catch (error: any) {
      console.error("Error getting subscription amount:", error);
      res.status(500).json({
        message: "Failed to get subscription amount",
        error: error.message,
      });
    }
  }

  /**
   * Verify payment order status locally
   * @route POST /api/megasoft/payment-order/verify
   */
  public static async verifyPaymentOrder(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const { control, purchaseId } = req.body as VerifyPaymentOrderInput;

      // Validate that only expected body fields are present
      const allowedFields = ["control", "purchaseId"];
      const receivedFields = Object.keys(req.body || {});
      const unexpectedFields = receivedFields.filter(
        (field) => !allowedFields.includes(field)
      );

      if (unexpectedFields.length > 0) {
        res.status(400).json({
          message: "Invalid request: unexpected fields in body",
          unexpected_fields: unexpectedFields,
          allowed_fields: allowedFields,
        });
        return;
      }

      if (!control) {
        res.status(400).json({
          message: "Control (referencia) is required",
        });
        return;
      }

      // Validate control is a string
      if (typeof control !== "string" || control.trim().length === 0) {
        res.status(400).json({
          message: "Invalid control: must be a non-empty string",
        });
        return;
      }

      // Check if this is an auto-completed payment (initial payment was 0)
      // These payments don't have a PaymentOrder in the database
      if (control.startsWith("AUTO_COMPLETED")) {
        console.log(
          `[VERIFY_PAYMENT_ORDER] Auto-completed payment detected: ${control}`
        );

        // Verify purchaseId if provided
        if (purchaseId) {
          const purchase = await PurchaseRepository.getPurchaseById(purchaseId);
          if (!purchase) {
            res.status(404).json({
              message: "Purchase not found",
              control,
              approved: false,
            });
            return;
          }

          if (purchase.userId !== userId) {
            res.status(403).json({
              message: "Purchase does not belong to the authenticated user",
              control,
              approved: false,
            });
            return;
          }

          // Check if the initial payment is actually completed
          if (purchase.payments && Array.isArray(purchase.payments)) {
            const initialPayment = (purchase.payments as any[]).find(
              (p: any) => p.isInitialPayment === true
            );

            if (initialPayment && initialPayment.status === "COMPLETED") {
              res.status(200).json({
                control,
                purchaseId: purchaseId,
                approved: true, // Auto-completed payment is always approved
                status: "APPROVED",
                autoCompleted: true,
                message:
                  "Payment was automatically completed (initial payment was 0)",
                createdAt: initialPayment.paidAt || purchase.createdAt,
                updatedAt: initialPayment.paidAt || purchase.updatedAt,
              });
              return;
            }
          }
        }

        // If no purchaseId or purchase validation fails, still return approved for auto-completed
        res.status(200).json({
          control,
          purchaseId: purchaseId || null,
          approved: true, // Auto-completed payment is always approved
          status: "APPROVED",
          autoCompleted: true,
          message:
            "Payment was automatically completed (initial payment was 0)",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        return;
      }

      // Find PaymentOrder by control/referencia
      const whereClause: any = {
        OR: [{ control: control }, { referencia: control }],
        userId: userId, // Ensure it belongs to the authenticated user
      };

      // For MULTIPLE_PAYMENTS, don't filter by purchaseId in the where clause
      // because it can be null. We'll verify purchaseId separately if provided.
      // For other types, we can filter by purchaseId if provided.
      if (purchaseId) {
        // Only add purchaseId filter for non-MULTIPLE_PAYMENTS orders
        // We'll handle MULTIPLE_PAYMENTS verification separately
        whereClause.purchaseId = purchaseId;
      }

      const paymentOrder = await prisma.paymentOrder.findFirst({
        where: whereClause,
        include: {
          purchase: true,
        },
      });

      if (!paymentOrder) {
        // If not found and purchaseId was provided, try without purchaseId filter
        // (in case it's a MULTIPLE_PAYMENTS order)
        if (purchaseId) {
          const paymentOrderWithoutPurchaseId =
            await prisma.paymentOrder.findFirst({
              where: {
                OR: [{ control: control }, { referencia: control }],
                userId: userId,
                type: PaymentOrderType.MULTIPLE_PAYMENTS,
              },
              include: {
                purchase: true,
              },
            });

          if (paymentOrderWithoutPurchaseId) {
            // Verify that at least one payment belongs to the provided purchaseId
            const paymentIds =
              (paymentOrderWithoutPurchaseId.paymentIds as number[]) || [];
            const payments = await prisma.payment.findMany({
              where: {
                id: { in: paymentIds },
                purchaseId: purchaseId,
                userId: userId,
              },
            });

            if (payments.length === 0) {
              res.status(404).json({
                message:
                  "Payment order found but no payments belong to the provided purchase",
                control,
                purchaseId,
                approved: false,
              });
              return;
            }

            // Use the found payment order
            const isApproved =
              paymentOrderWithoutPurchaseId.status ===
              PaymentOrderStatus.APPROVED;

            res.status(200).json({
              control,
              purchaseId: purchaseId,
              approved: isApproved,
              status: paymentOrderWithoutPurchaseId.status,
              type: paymentOrderWithoutPurchaseId.type,
              isMultiplePayments: true,
              paymentIds: paymentIds,
              createdAt: paymentOrderWithoutPurchaseId.createdAt,
              updatedAt: paymentOrderWithoutPurchaseId.updatedAt,
            });
            return;
          }
        }

        res.status(404).json({
          message: "Payment order not found",
          control,
          approved: false,
        });
        return;
      }

      // Handle MULTIPLE_PAYMENTS order type
      if (paymentOrder.type === PaymentOrderType.MULTIPLE_PAYMENTS) {
        // For MULTIPLE_PAYMENTS, purchaseId is optional
        // If provided, verify that at least one payment belongs to that purchase
        if (purchaseId) {
          const paymentIds = (paymentOrder.paymentIds as number[]) || [];
          const payments = await prisma.payment.findMany({
            where: {
              id: { in: paymentIds },
              purchaseId: purchaseId,
              userId: userId,
            },
          });

          if (payments.length === 0) {
            res.status(400).json({
              message:
                "No payments in this order belong to the provided purchase",
              control,
              providedPurchaseId: purchaseId,
              approved: false,
            });
            return;
          }
        }

        const isApproved = paymentOrder.status === PaymentOrderStatus.APPROVED;

        res.status(200).json({
          control,
          purchaseId: purchaseId || null,
          approved: isApproved,
          status: paymentOrder.status,
          type: paymentOrder.type,
          isMultiplePayments: true,
          paymentIds: paymentOrder.paymentIds || [],
          createdAt: paymentOrder.createdAt,
          updatedAt: paymentOrder.updatedAt,
        });
        return;
      }

      // For non-MULTIPLE_PAYMENTS orders, verify purchaseId matches
      if (purchaseId && paymentOrder.purchaseId !== purchaseId) {
        res.status(400).json({
          message: "Purchase ID does not match the payment order",
          control,
          providedPurchaseId: purchaseId,
          paymentOrderPurchaseId: paymentOrder.purchaseId,
          approved: false,
        });
        return;
      }

      // Check if payment is approved locally
      const isApproved = paymentOrder.status === PaymentOrderStatus.APPROVED;

      res.status(200).json({
        control,
        purchaseId: paymentOrder.purchaseId,
        approved: isApproved,
        status: paymentOrder.status,
        type: paymentOrder.type,
        createdAt: paymentOrder.createdAt,
        updatedAt: paymentOrder.updatedAt,
      });
    } catch (error: any) {
      console.error("Error verifying payment order:", error);
      res.status(500).json({
        message: "Failed to verify payment order",
        error: error.message,
        approved: false,
      });
    }
  }

  /**
   * Get payment status by purchase ID
   * @route GET /api/megasoft/payment-status/:purchaseId
   */
  public static async getPaymentStatusByPurchaseId(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const authenticatedReq = req as any;
      const userId = authenticatedReq.user?.id;

      if (!userId) {
        res.status(401).json({ message: "User not authenticated" });
        return;
      }

      const { purchaseId } = req.params;

      if (!purchaseId) {
        res.status(400).json({ message: "Purchase ID is required" });
        return;
      }

      const purchaseIdNumber = parseInt(purchaseId, 10);
      if (isNaN(purchaseIdNumber)) {
        res.status(400).json({ message: "Invalid purchase ID" });
        return;
      }

      // Validate query params - should be empty
      if (Object.keys(req.query).length > 0) {
        res.status(400).json({
          message: "Invalid request: query parameters are not allowed",
          received_query_params: Object.keys(req.query),
        });
        return;
      }

      // Verify purchase exists and belongs to user
      const purchase =
        await PurchaseRepository.getPurchaseById(purchaseIdNumber);
      if (!purchase) {
        res.status(404).json({ message: "Purchase not found" });
        return;
      }

      if (purchase.userId !== userId) {
        res.status(403).json({
          message: "Purchase does not belong to the authenticated user",
        });
        return;
      }

      // Find PaymentOrder by purchaseId
      const paymentOrder = await prisma.paymentOrder.findFirst({
        where: {
          purchaseId: purchaseIdNumber,
          userId: userId,
        },
        orderBy: {
          createdAt: "desc", // Get the most recent payment order
        },
      });

      if (!paymentOrder) {
        res.status(404).json({
          message: "Payment order not found for this purchase",
          purchaseId: purchaseIdNumber,
        });
        return;
      }

      // Query status from MegaSoft using the control/referencia
      const control = paymentOrder.control || paymentOrder.referencia;
      if (!control) {
        res.status(400).json({
          message: "Payment order does not have a control number",
          paymentOrderId: paymentOrder.id,
        });
        return;
      }

      // Query status from MegaSoft
      const queryResult = await MegaSoftService.queryStatus({
        control: control,
      });

      // Determine payment status
      const estado = queryResult.estado?.toUpperCase() || "";
      const codigo = queryResult.codigo || "";
      const isSuccessful = estado === "A" && codigo === "00";

      let paymentStatus: "APPROVED" | "PENDING" | "REJECTED";
      if (isSuccessful) {
        paymentStatus = "APPROVED";
      } else if (estado === "R") {
        paymentStatus = "REJECTED";
      } else {
        paymentStatus = "PENDING";
      }

      res.status(200).json({
        purchaseId: purchaseIdNumber,
        paymentOrderId: paymentOrder.id,
        control: control,
        status: paymentStatus,
        estado: estado,
        codigo: codigo,
        descripcion: queryResult.descripcion,
        monto: queryResult.monto,
        factura: queryResult.factura,
        authid: queryResult.authid,
        referencia: queryResult.referencia,
        paymentOrderStatus: paymentOrder.status,
        createdAt: paymentOrder.createdAt,
        updatedAt: paymentOrder.updatedAt,
      });
    } catch (error: any) {
      console.error("Error getting payment status:", error);
      res.status(500).json({
        message: "Failed to get payment status",
        error: error.message,
      });
    }
  }
}
