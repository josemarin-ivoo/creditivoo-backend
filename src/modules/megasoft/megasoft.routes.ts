import { Router } from "express";
import { MegaSoftController } from "./megasoft.controller";
import { authenticateToken } from "@middleware/AuthMiddleware";
import { validateRequest } from "@middleware/ValidateRequest";
import {
  createPaymentOrderSchema,
  confirmPaymentSchema,
  verifyPaymentOrderSchema,
  createMultiplePaymentsOrderSchema,
} from "./megasoft.validator";

const router = Router();

/**
 * @swagger
 * /api/megasoft/payment-order:
 *   post:
 *     summary: Create a MegaSoft payment order
 *     tags: [MegaSoft]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Creates a payment order with MegaSoft and returns a payment URL
 *       that can be used in a WebView to process the payment.
 *
 *       Two modes available:
 *       1. Purchase payment: Provide `purchaseId` to create a payment for an existing purchase
 *       2. Test payment: Provide `amount` (in USD) to create a test payment with a fixed amount
 *
 *       **Note:** You must provide exactly one of: `purchaseId` or `amount`.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               purchaseId:
 *                 type: integer
 *                 description: Purchase ID to generate payment order for (optional if amount is provided)
 *                 example: 123
 *                 minimum: 1
 *               amount:
 *                 type: number
 *                 description: Fixed amount in USD for test payments (optional if purchaseId is provided)
 *                 example: 50.0
 *                 minimum: 0.01
 *     responses:
 *       200:
 *         description: Payment order created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Payment order created successfully"
 *                 paymentUrl:
 *                   type: string
 *                   description: Payment URL to use in WebView
 *                   example: "https://paytest.megasoft.com.ve/action/paymentgatewayuniversal-data?control=123456&tipo=V"
 *                 referencia:
 *                   type: string
 *                   description: Reference number from MegaSoft
 *                   example: "123456"
 *       400:
 *         description: Bad request (validation error)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Validation error"
 *                 errors:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized (user not authenticated)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "User not authenticated"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Failed to create payment order"
 *                 error:
 *                   type: string
 */
router.post(
  "/payment-order",
  authenticateToken,
  validateRequest(createPaymentOrderSchema),
  MegaSoftController.createPaymentOrder
);

/**
 * @swagger
 * /api/megasoft/subscription-payment-order:
 *   post:
 *     summary: Create a MegaSoft subscription payment order
 *     tags: [MegaSoft]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Creates a payment order for Plus subscription with MegaSoft and returns a payment URL
 *       that can be used in a WebView to process the payment.
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: No fields required - subscription amount is hardcoded to 50
 *             properties: {}
 *     responses:
 *       200:
 *         description: Subscription payment order created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Subscription payment order created successfully"
 *                 paymentUrl:
 *                   type: string
 *                   description: Payment URL to use in WebView
 *                   example: "https://paytest.megasoft.com.ve/action/paymentgatewayuniversal-data?control=123456&tipo=V"
 *                 referencia:
 *                   type: string
 *                   description: Reference number from MegaSoft
 *                   example: "123456"
 *       400:
 *         description: Bad request (validation error)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Validation error"
 *                 errors:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized (user not authenticated)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "User not authenticated"
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Failed to create subscription payment order"
 *                 error:
 *                   type: string
 */
router.post(
  "/subscription-payment-order",
  authenticateToken,
  MegaSoftController.createSubscriptionPaymentOrder
);

/**
 * @swagger
 * /api/megasoft/multiple-payments-order:
 *   post:
 *     summary: Create a MegaSoft payment order for multiple payments
 *     tags: [MegaSoft]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Creates a payment order for multiple payments at once with MegaSoft and returns a payment URL
 *       that can be used in a WebView to process the payment. The total amount is the sum of all selected payments.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - paymentIds
 *             properties:
 *               paymentIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: Array of payment IDs to pay together
 *                 minItems: 1
 *                 maxItems: 50
 *                 example: [1, 2, 3]
 *     responses:
 *       200:
 *         description: Multiple payments order created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Multiple payments order created successfully"
 *                 paymentUrl:
 *                   type: string
 *                   description: Payment URL to use in WebView
 *                   example: "https://paytest.megasoft.com.ve/action/paymentgatewayuniversal-data?control=123456&tipo=V"
 *                 referencia:
 *                   type: string
 *                   description: Reference number from MegaSoft
 *                   example: "123456"
 *                 autoCompleted:
 *                   type: boolean
 *                   example: false
 *                 isAlreadyVerified:
 *                   type: boolean
 *                   example: false
 *                 requiresPayment:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Bad request (validation error or invalid payments)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "All payments must belong to the authenticated user"
 *       401:
 *         description: Unauthorized (user not authenticated)
 *       500:
 *         description: Server error
 */
router.post(
  "/multiple-payments-order",
  authenticateToken,
  validateRequest(createMultiplePaymentsOrderSchema),
  MegaSoftController.createMultiplePaymentsOrder
);

/**
 * @swagger
 * /api/megasoft/subscription-amount:
 *   get:
 *     summary: Get subscription amount
 *     tags: [MegaSoft]
 *     description: |
 *       Returns the current subscription amount. This endpoint does not require authentication
 *       as it only returns public pricing information.
 *     responses:
 *       200:
 *         description: Subscription amount retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 amount:
 *                   type: number
 *                   description: Subscription amount in the default currency
 *                   example: 50
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Failed to get subscription amount"
 *                 error:
 *                   type: string
 */
router.get("/subscription-amount", MegaSoftController.getSubscriptionAmount);

/**
 * @swagger
 * /api/megasoft/payment-order/verify:
 *   post:
 *     summary: Verify payment order status locally
 *     tags: [MegaSoft]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Verifies the payment order status locally from the database.
 *       Returns whether the payment was approved (true/false) without querying MegaSoft.
 *       This is useful for quick local checks without making external API calls.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - control
 *             properties:
 *               control:
 *                 type: string
 *                 description: Control number (referencia) from the payment order
 *                 example: "1766430801746309091"
 *               purchaseId:
 *                 type: integer
 *                 description: Optional purchase ID to verify it matches the payment order
 *                 example: 123
 *     responses:
 *       200:
 *         description: Payment order status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 control:
 *                   type: string
 *                   example: "1766430801746309091"
 *                 purchaseId:
 *                   type: integer
 *                   example: 123
 *                 approved:
 *                   type: boolean
 *                   description: Whether the payment was approved (true) or not (false)
 *                   example: true
 *                 status:
 *                   type: string
 *                   enum: [PENDING, APPROVED, REJECTED, CANCELLED]
 *                   description: Current status of the payment order
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Bad request (missing control or invalid fields)
 *       401:
 *         description: Unauthorized (user not authenticated)
 *       404:
 *         description: Payment order not found
 *       500:
 *         description: Server error
 */
router.post(
  "/payment-order/verify",
  authenticateToken,
  validateRequest(verifyPaymentOrderSchema),
  MegaSoftController.verifyPaymentOrder
);

/**
 * @swagger
 * /api/megasoft/payment-status/{purchaseId}:
 *   get:
 *     summary: Get payment status by purchase ID
 *     tags: [MegaSoft]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Queries the payment status from MegaSoft for a specific purchase.
 *       Returns the current payment status including estado, codigo, and other details.
 *     parameters:
 *       - in: path
 *         name: purchaseId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Purchase ID to query payment status for
 *         example: 123
 *     responses:
 *       200:
 *         description: Payment status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 purchaseId:
 *                   type: integer
 *                   example: 123
 *                 paymentOrderId:
 *                   type: integer
 *                   example: 456
 *                 control:
 *                   type: string
 *                   example: "1234567890123456789"
 *                 status:
 *                   type: string
 *                   enum: [APPROVED, PENDING, REJECTED]
 *                   description: Payment status
 *                 estado:
 *                   type: string
 *                   description: Estado from MegaSoft (A, P, C, R, S, D)
 *                 codigo:
 *                   type: string
 *                   description: Código from MegaSoft
 *                 descripcion:
 *                   type: string
 *                   description: Description from MegaSoft
 *                 monto:
 *                   type: number
 *                   description: Amount from MegaSoft
 *                 factura:
 *                   type: string
 *                   description: Invoice number
 *                 authid:
 *                   type: string
 *                   description: Auth ID from MegaSoft
 *                 referencia:
 *                   type: string
 *                   description: Referencia from MegaSoft
 *                 paymentOrderStatus:
 *                   type: string
 *                   enum: [PENDING, APPROVED, REJECTED, CANCELLED]
 *                   description: Payment order status in database
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Bad request (invalid purchase ID or query params)
 *       401:
 *         description: Unauthorized (user not authenticated)
 *       403:
 *         description: Forbidden (purchase does not belong to user)
 *       404:
 *         description: Purchase or payment order not found
 *       500:
 *         description: Server error
 */
router.get(
  "/payment-status/:purchaseId",
  authenticateToken,
  MegaSoftController.getPaymentStatusByPurchaseId
);

/**
 * @swagger
 * /api/megasoft/payment/confirm:
 *   post:
 *     summary: Confirm payment status using MegaSoft QueryStatus
 *     tags: [MegaSoft]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Confirms the payment status by querying MegaSoft's QueryStatus API.
 *       This is the ONLY source of truth for payment confirmation.
 *       The frontend should call this endpoint after the user completes payment in the WebView.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - control
 *             properties:
 *               control:
 *                 type: string
 *                 description: Reference number (referencia) returned from payment-order or subscription-payment-order endpoint
 *                 example: "1234567890123456789"
 *               purchaseId:
 *                 type: integer
 *                 description: Purchase ID (required for purchase payments, optional for subscription payments)
 *                 example: 123
 *               tipo:
 *                 type: string
 *                 description: Optional transaction type (CREDITO, C2P, P2C, ZELLE, etc.)
 *                 example: "CREDITO"
 *     responses:
 *       200:
 *         description: Payment status confirmed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Payment status confirmed"
 *                 status:
 *                   type: string
 *                   enum: [APPROVED, PENDING, REJECTED]
 *                   description: Payment status
 *                 description:
 *                   type: string
 *                   description: Status description from MegaSoft
 *                 estado:
 *                   type: string
 *                   description: Estado from MegaSoft (A, P, C, R)
 *                 codigo:
 *                   type: string
 *                   description: Código from MegaSoft
 *                 authid:
 *                   type: string
 *                   description: Auth ID from MegaSoft
 *                 referencia:
 *                   type: string
 *                   description: Referencia from MegaSoft
 *       400:
 *         description: Bad request (missing control)
 *       401:
 *         description: Unauthorized (user not authenticated)
 *       403:
 *         description: Forbidden (purchase does not belong to user)
 *       404:
 *         description: Purchase not found
 *       500:
 *         description: Server error
 */
router.post(
  "/payment/confirm",
  authenticateToken,
  validateRequest(confirmPaymentSchema),
  MegaSoftController.confirmPayment
);

export default router;
