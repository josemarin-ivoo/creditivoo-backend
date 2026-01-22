import { MegaSoftService, sanitizeFactura } from "@lib/integrations/megasoft";
import { CreatePaymentOrderInput } from "./megasoft.validator";
import { PurchaseRepository } from "../purchase/purchase.repository";
import { UserRepository } from "../user/user.repository";
import { PaymentRepository } from "../payment/payment.repository";
import { ExchangeRateService } from "../exchangeRate/exchangeRate.service";
import {
  PaymentConfirmationType,
  PaymentOrderType,
  PaymentOrderStatus,
} from "@prisma/client";
import { PurchaseStatus, PaymentStatus } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import prisma from "../../prisma/client";
import { FinancingRepository } from "../financing/financing.repository";
import { PointsService } from "../points/points.service";

// Hardcoded subscription amount (in USD)
export const SUBSCRIPTION_AMOUNT = 50;

/**
 * Convert USD amount to Bolívares (Bs) using the latest VES exchange rate
 * @param usdAmount - Amount in USD
 * @param tenantId - Optional tenant ID to get tenant-specific rate
 * @returns Amount in Bolívares
 */
async function convertUsdToBs(
  usdAmount: number,
  tenantId?: number | null
): Promise<number> {
  const result = await convertUsdToBsWithRate(usdAmount, tenantId);
  return result.bsAmount;
}

async function convertUsdToBsWithRate(
  usdAmount: number,
  tenantId?: number | null
): Promise<{ bsAmount: number; rate: number }> {
  try {
    // Use getLatestBcvUsdRate (same as /bcv-usd endpoint) to get the exchange rate
    const exchangeRate = await ExchangeRateService.getLatestBcvUsdRate();

    if (!exchangeRate || !exchangeRate.rate) {
      console.warn(
        `[MEGASOFT_CONVERSION] No exchange rate found, using USD amount as fallback. Amount: ${usdAmount}`
      );
      return { bsAmount: usdAmount, rate: 1 };
    }

    const rate =
      typeof exchangeRate.rate === "object" && exchangeRate.rate?.toNumber
        ? exchangeRate.rate.toNumber()
        : Number(exchangeRate.rate || 1);

    const bsAmount = usdAmount * rate;

    console.log(`[MEGASOFT_CONVERSION] Converting ${usdAmount} USD to Bs:`, {
      usdAmount,
      rate,
      bsAmount: bsAmount.toFixed(2),
      currency: exchangeRate.currency,
      source: exchangeRate.source,
      tenantId: tenantId || "global",
    });

    return { bsAmount, rate };
  } catch (error: any) {
    console.error(`[MEGASOFT_CONVERSION] Error converting USD to Bs:`, error);
    // Fallback: return USD amount if conversion fails
    console.warn(
      `[MEGASOFT_CONVERSION] Using USD amount as fallback due to conversion error. Amount: ${usdAmount}`
    );
    return { bsAmount: usdAmount, rate: 1 };
  }
}

export class MegaSoftPaymentService {
  /**
   * Create a payment order and return the payment URL
   * Extracts all necessary data from the purchase
   * @param userId - User ID making the payment (for authorization check)
   * @param request - Payment order details (only purchaseId)
   * @returns Payment URL for WebView
   */

  /* 
Resumen del flujo createPaymentOrder
- Valida que la compra existe y pertenece al usuario.
- Extrae datos del usuario (nombre, documento).
- Determina si es suscripción o compra regular.
- Calcula el monto:
   - Suscripción: totalAmount de la compra
   - Compra regular: monto del pago inicial (isInitialPayment: true)
- Si el monto es 0: marca el pago como completado y reserva crédito; retorna sin URL.
- Si el monto > 0: crea la orden en MegaSoft y guarda el registro interno.
- Retorna la URL de pago y la referencia.
*/
  static async createPaymentOrder(
    userId: number,
    request: CreatePaymentOrderInput
  ): Promise<{ paymentUrl: string; referencia: string }> {
    try {
      // Determine if this is a test payment (with amount) or a purchase payment (with purchaseId)
      const isTestPayment = request.amount !== undefined && !request.purchaseId;
      const isPurchasePayment = request.purchaseId !== undefined;

      if (!isTestPayment && !isPurchasePayment) {
        throw new Error(
          "Debe proporcionar purchaseId o amount para crear una orden de pago"
        );
      }

      if (isPurchasePayment) {
        console.log(
          `[MEGASOFT_PAYMENT] Creating payment order for purchase ${request.purchaseId} by user ${userId}`
        );
      } else {
        console.log(
          `[MEGASOFT_PAYMENT] Creating test payment order with amount ${request.amount} by user ${userId}`
        );
      }

      let user: any;
      let purchase: any = null;
      let factura: string = "";
      let monto = 0;
      let usdAmount = 0;
      let exchangeRate: number | null = null;
      let paymentOrderType: PaymentOrderType = PaymentOrderType.PURCHASE;
      let tenantId: number | null = null;

      // Handle purchase payment case (existing behavior)
      if (isPurchasePayment && request.purchaseId) {
        // Get purchase with user information
        purchase = await PurchaseRepository.getPurchaseById(request.purchaseId);

        if (!purchase) {
          throw new Error("Purchase not found");
        }

        // Verify that the purchase belongs to the authenticated user
        if (purchase.userId !== userId) {
          throw new Error("Purchase does not belong to the authenticated user");
        }

        // Extract user information
        user = purchase.user;
        if (!user) {
          throw new Error("User information not found in purchase");
        }

        tenantId = purchase.tenantId;
      } else if (isTestPayment && request.amount) {
        // Handle test payment case (new behavior)
        // Get user information directly
        user = await UserRepository.getUserById(userId);
        if (!user) {
          throw new Error("User not found");
        }

        // For test payments, use the amount provided directly (NO conversion)
        // The amount is already in the correct currency (Bs) as provided by MegaSoft requirements
        monto = request.amount;
        usdAmount = request.amount; // Store for metadata, but no conversion needed
        exchangeRate = null; // No conversion for test payments

        // Generate test invoice number (only letters and numbers allowed by MegaSoft)
        const rawFactura = `TEST${userId}${Date.now()}`;
        factura = sanitizeFactura(rawFactura);

        paymentOrderType = PaymentOrderType.PURCHASE; // Use PURCHASE type for test payments

        console.log(
          `[MEGASOFT_PAYMENT] Test payment order (NO conversion, using amount directly):`,
          {
            userId,
            factura,
            amount: monto, // Already in the correct currency
          }
        );

        // Skip to document extraction and payment creation
        // We'll handle this after the if/else block
      }

      // Extract document type (first character) and raw document (without first character)
      // Note: According to MegaSoft docs, nombre, tipo, and cedula_rif are optional
      const document = (user.document || "").trim();
      let documentType: string | undefined;
      let rawDocument: string | undefined;

      if (document.length > 0) {
        const firstChar = document.charAt(0).toUpperCase().trim();
        const docWithoutFirst =
          document.length > 1 ? document.substring(1).trim() : "";

        // Validate document type if provided
        const validTypes = ["V", "J", "G", "E", "P"];
        if (firstChar && validTypes.includes(firstChar)) {
          documentType = firstChar; // Exactly one character
          // Validate raw document (must be only numbers) if provided
          if (docWithoutFirst && /^\d+$/.test(docWithoutFirst)) {
            rawDocument = docWithoutFirst;
          }
          // If raw document is invalid, documentType is set but rawDocument stays undefined
        }
        // If documentType is invalid, both stay undefined (they're optional)
      }

      console.log(`[MEGASOFT_PAYMENT] Document parsing for user ${user.id}:`, {
        originalDocument: user.document,
        documentType,
        rawDocument,
        documentLength: document.length,
      });

      // Handle purchase payment logic (only if not a test payment)
      if (isPurchasePayment && purchase) {
        // Check if this is a subscription purchase
        const isSubscriptionPurchase =
          purchase.isForPlanSubscription === true ||
          purchase.isForPlanSubscription === "true" ||
          purchase.isForPlanSubscription === 1;

        // Extract purchase information
        // Sanitize invoice number to ensure it only contains letters and numbers
        const rawFactura = purchase.invoiceNumber || purchase.id.toString();
        factura = sanitizeFactura(rawFactura);

        if (isSubscriptionPurchase) {
          // For subscription purchases, use the totalAmount from the purchase
          usdAmount =
            typeof purchase.totalAmount === "object" &&
            purchase.totalAmount?.toNumber
              ? purchase.totalAmount.toNumber()
              : Number(purchase.totalAmount || 0);

          // Convert USD to Bs with rate
          const conversion = await convertUsdToBsWithRate(
            usdAmount,
            purchase.tenantId
          );
          monto = conversion.bsAmount;
          exchangeRate = conversion.rate;
          paymentOrderType = PaymentOrderType.PLUS_SUBSCRIPTION;
          console.log(
            `[MEGASOFT_PAYMENT] Subscription purchase detected, converted ${usdAmount} USD to ${monto} Bs at rate ${exchangeRate}`
          );
        } else {
          // For regular purchases, get the initial payment amount (isInitialPayment: true)
          // This is the amount that should be paid, not the total purchase amount
          let initialPayment: any = null;

          if (purchase.payments && Array.isArray(purchase.payments)) {
            initialPayment = (purchase.payments as any[]).find(
              (p: any) => p.isInitialPayment === true
            );

            if (initialPayment) {
              usdAmount =
                typeof initialPayment.amount === "object" &&
                initialPayment.amount?.toNumber
                  ? initialPayment.amount.toNumber()
                  : Number(initialPayment.amount || 0);

              // Convert USD to Bs with rate
              const conversion = await convertUsdToBsWithRate(
                usdAmount,
                purchase.tenantId
              );
              monto = conversion.bsAmount;
              exchangeRate = conversion.rate;

              console.log(
                `[MEGASOFT_PAYMENT] Found initial payment for purchase ${purchase.id}:`,
                {
                  paymentId: initialPayment.id,
                  usdAmount,
                  bsAmount: monto,
                  isInitialPayment: initialPayment.isInitialPayment,
                }
              );
            } else {
              throw new Error(
                "Initial payment not found for this purchase. Cannot create payment order."
              );
            }
          } else {
            throw new Error(
              "Purchase payments not found. Cannot determine initial payment amount."
            );
          }

          // If initial payment is 0, mark it as completed automatically
          // No need to create a PaymentOrder in MegaSoft
          // BUT we still need to reserve credit for the financed amount
          if (monto <= 0) {
            console.log(
              `[MEGASOFT_PAYMENT] Initial payment is 0 for purchase ${purchase.id}. Marking as completed automatically and reserving credit for financed amount.`
            );

            // Mark the initial payment as completed, release reserved credit, and reserve credit for financed amount
            if (initialPayment) {
              await prisma.$transaction(async (tx) => {
                // Mark payment as completed
                await tx.payment.update({
                  where: { id: initialPayment.id },
                  data: {
                    status: PaymentStatus.COMPLETED,
                    paidAt: new Date(),
                  },
                });

                console.log(
                  `[MEGASOFT_PAYMENT] ✅ Initial payment ${initialPayment.id} marked as COMPLETED automatically (amount was 0)`
                );

                // Release credit that was reserved for the initial payment (if any)
                try {
                  const { PurchaseService } = await import(
                    "../purchase/purchase.service"
                  );
                  await PurchaseService.releaseInitialPaymentCredit(
                    purchase.id,
                    tx
                  );
                  console.log(
                    `[MEGASOFT_PAYMENT] ✅ Credit released for initial payment (amount was 0)`
                  );
                } catch (error: any) {
                  console.error(
                    `[MEGASOFT_PAYMENT] Error releasing initial payment credit:`,
                    error
                  );
                  // Don't fail the transaction if credit release fails
                  // It's possible there was no credit reserved
                }

                // IMPORTANT: Reserve credit for the financed amount (totalAmount - initialPayment)
                // Even though initial payment is 0, we still need to reserve credit for the financed portion
                // Since initialPayment = 0, financedAmount = totalAmount - 0 = totalAmount
                try {
                  const { PurchaseService } = await import(
                    "../purchase/purchase.service"
                  );

                  // Get fresh purchase data after marking payment as completed
                  const freshPurchase =
                    await PurchaseRepository.getPurchaseById(purchase.id);

                  if (!freshPurchase) {
                    throw new Error(
                      "Purchase not found after marking payment as completed"
                    );
                  }

                  // Calculate financed amount: totalAmount - initialPayment (which is 0)
                  const totalAmount = freshPurchase.totalAmount.toNumber();
                  const financedAmount = totalAmount - 0; // initialPayment is 0

                  console.log(
                    `[MEGASOFT_PAYMENT] Reserving credit for financed amount:`,
                    {
                      totalAmount,
                      initialPayment: 0,
                      financedAmount,
                    }
                  );

                  // Call reserveCreditForPurchase which will handle the credit reservation
                  // It will calculate financedAmount = totalAmount - initialPayment = totalAmount - 0 = totalAmount
                  await PurchaseService.reserveCreditForPurchase(
                    purchase.id,
                    tx
                  );
                  console.log(
                    `[MEGASOFT_PAYMENT] ✅ Credit reserved for financed amount ${financedAmount} (initial payment was 0)`
                  );
                } catch (error: any) {
                  console.error(
                    `[MEGASOFT_PAYMENT] Error reserving credit for financed amount:`,
                    error
                  );
                  // This is critical - if we can't reserve credit, we should fail
                  throw error;
                }
              });
            }

            // Return a special response indicating payment is already completed
            // The frontend should handle this case and proceed without redirecting to MegaSoft
            return {
              paymentUrl: "", // Empty URL indicates no payment needed
              referencia: `AUTO_COMPLETED_${purchase.id}_${Date.now()}`, // Special reference for tracking
            };
          }
        } // End of else block (regular purchases)
      } // End of purchase payment logic block

      // nombre is optional according to MegaSoft docs, but we'll try to provide it
      const nombre =
        `${user.name || ""} ${user.lastname || ""}`.trim() || undefined;

      console.log(
        `[MEGASOFT_PAYMENT] Extracted data ${isTestPayment ? "for test payment" : `from purchase ${purchase?.id}`}:`,
        {
          factura,
          monto,
          nombre,
          tipo: documentType,
          cedula_rif: rawDocument,
        }
      );

      // Create payment order with MegaSoft
      // Note: nombre, tipo, and cedula_rif are optional according to MegaSoft docs
      // IMPORTANT: monto is already in Bs (Bolívares)
      // - For purchase payments: converted from USD above
      // - For test payments: used directly without conversion (as provided)
      const paymentRequest: {
        factura: string;
        monto: number;
        nombre?: string;
        tipo?: string;
        cedula_rif?: string;
      } = {
        factura,
        monto, // Amount in Bs (Bolívares) - already converted from USD
      };

      // Only add optional fields if they have values
      if (nombre) {
        paymentRequest.nombre = nombre;
      }
      if (documentType) {
        paymentRequest.tipo = documentType;
      }
      if (rawDocument) {
        paymentRequest.cedula_rif = rawDocument;
      }

      // Log payment request details before sending to MegaSoft
      // monto is in Bs (Bolívares) as required by MegaSoft
      console.log(
        `[MEGASOFT_PAYMENT] Sending payment request to MegaSoft with amount in Bs:`,
        {
          factura: paymentRequest.factura,
          monto: paymentRequest.monto, // Amount in Bs (Bolívares)
          montoUsd: usdAmount, // Original USD amount for reference
          nombre: paymentRequest.nombre,
          tipo: paymentRequest.tipo,
          cedula_rif: paymentRequest.cedula_rif,
        }
      );

      const result = await MegaSoftService.preRegisterPayment(paymentRequest);

      // Create PaymentOrder record automatically after successful preRegisterPayment
      // This is for internal tracking only
      const paymentOrder = await prisma.paymentOrder.create({
        data: {
          userId,
          type: paymentOrderType,
          status: PaymentOrderStatus.PENDING,
          referencia: result.referencia,
          control: result.referencia, // Control number (same as referencia)
          paymentUrl: result.paymentUrl,
          amount: new Decimal(monto), // Amount in Bs (Bolívares)
          amountUsd: usdAmount > 0 ? new Decimal(usdAmount) : undefined, // Original amount in USD
          exchangeRate: exchangeRate ? new Decimal(exchangeRate) : undefined, // Exchange rate used
          purchaseId: purchase?.id || null, // null for test payments
          factura: factura, // Store factura in direct field for easy searching
          metadata: {
            factura, // Also keep in metadata for consistency
            nombre,
            tipo: documentType,
            cedula_rif: rawDocument,
            ...(purchase
              ? {
                  purchaseId: purchase.id,
                  isForPlanSubscription:
                    purchase.isForPlanSubscription === true ||
                    purchase.isForPlanSubscription === "true" ||
                    purchase.isForPlanSubscription === 1,
                }
              : {
                  isTestPayment: true, // Mark as test payment
                }),
            // Store both USD and Bs amounts (also in metadata for backward compatibility)
            amountUsd: usdAmount,
            amountBs: monto,
            ...(isTestPayment
              ? { testAmount: monto, testAmountUsd: usdAmount }
              : purchase &&
                  (purchase.isForPlanSubscription === true ||
                    purchase.isForPlanSubscription === "true" ||
                    purchase.isForPlanSubscription === 1)
                ? {
                    subscriptionAmount: monto,
                    subscriptionAmountUsd: usdAmount,
                  }
                : {
                    initialPaymentAmount: monto,
                    initialPaymentAmountUsd: usdAmount,
                  }),
          },
          tenantId: purchase?.tenantId || tenantId || undefined,
          branchId: purchase?.branchId || undefined,
        },
      });

      console.log(
        `[MEGASOFT_PAYMENT] ✅ Payment order created ${isTestPayment ? "for test payment" : `for purchase ${request.purchaseId}`}:`,
        {
          referencia: result.referencia,
          paymentUrl: result.paymentUrl,
          paymentOrderId: paymentOrder.id, // Internal tracking only
          isTestPayment,
        }
      );

      return {
        paymentUrl: result.paymentUrl,
        referencia: result.referencia,
      };
    } catch (error: any) {
      const isTestPayment = request.amount !== undefined && !request.purchaseId;
      console.error(
        `[MEGASOFT_PAYMENT] ❌ Error creating payment order ${isTestPayment ? "for test payment" : `for purchase ${request.purchaseId}`}:`,
        error
      );
      throw new Error(error.message || "Failed to create payment order");
    }
  }

  /**
   * Create a subscription payment order and return the payment URL
   * Extracts all necessary data from the user
   * @param userId - User ID making the payment (for authorization check)
   * @param request - Payment order details (amount)
   * @returns Payment URL for WebView
   */
  static async createSubscriptionPaymentOrder(
    userId: number
  ): Promise<{ paymentUrl: string; referencia: string }> {
    try {
      console.log(
        `[MEGASOFT_SUBSCRIPTION] Creating subscription payment order for user ${userId} with amount ${SUBSCRIPTION_AMOUNT}`
      );

      // Get user information
      const user = await UserRepository.getUserById(userId);
      if (!user) {
        throw new Error("User not found");
      }

      // Extract document type (first character) and raw document (without first character)
      // Note: According to MegaSoft docs, nombre, tipo, and cedula_rif are optional
      const document = (user.document || "").trim();
      let documentType: string | undefined;
      let rawDocument: string | undefined;

      if (document.length > 0) {
        const firstChar = document.charAt(0).toUpperCase().trim();
        const docWithoutFirst =
          document.length > 1 ? document.substring(1).trim() : "";

        // Validate document type if provided
        const validTypes = ["V", "J", "G", "E", "P"];
        if (firstChar && validTypes.includes(firstChar)) {
          documentType = firstChar; // Exactly one character
          // Validate raw document (must be only numbers) if provided
          if (docWithoutFirst && /^\d+$/.test(docWithoutFirst)) {
            rawDocument = docWithoutFirst;
          }
          // If raw document is invalid, documentType is set but rawDocument stays undefined
        }
        // If documentType is invalid, both stay undefined (they're optional)
      }

      console.log(
        `[MEGASOFT_SUBSCRIPTION] Document parsing for user ${user.id}:`,
        {
          originalDocument: user.document,
          documentType,
          rawDocument,
          documentLength: document.length,
        }
      );

      // Generate factura number for subscription (use timestamp + userId)
      // Sanitize to ensure it only contains letters and numbers (no hyphens)
      const rawFactura = `SUB${userId}${Date.now()}`;
      const factura = sanitizeFactura(rawFactura);

      // Use hardcoded subscription amount (in USD) and convert to Bs with rate
      const usdAmount = SUBSCRIPTION_AMOUNT;
      const conversion = await convertUsdToBsWithRate(
        usdAmount,
        user.tenantId || undefined
      );
      const monto = conversion.bsAmount;
      const exchangeRate = conversion.rate;

      // nombre is optional according to MegaSoft docs, but we'll try to provide it
      const nombre =
        `${user.name || ""} ${user.lastname || ""}`.trim() || undefined;

      console.log(
        `[MEGASOFT_SUBSCRIPTION] Extracted data for subscription payment:`,
        {
          factura,
          monto,
          nombre,
          tipo: documentType,
          cedula_rif: rawDocument,
        }
      );

      // Create payment order with MegaSoft
      // Note: nombre, tipo, and cedula_rif are optional according to MegaSoft docs
      const paymentRequest: {
        factura: string;
        monto: number;
        nombre?: string;
        tipo?: string;
        cedula_rif?: string;
      } = {
        factura,
        monto,
      };

      // Only add optional fields if they have values
      if (nombre) {
        paymentRequest.nombre = nombre;
      }
      if (documentType) {
        paymentRequest.tipo = documentType;
      }
      if (rawDocument) {
        paymentRequest.cedula_rif = rawDocument;
      }

      const result = await MegaSoftService.preRegisterPayment(paymentRequest);

      // Create PaymentOrder record automatically after successful preRegisterPayment
      // This is for internal tracking only
      const paymentOrder = await prisma.paymentOrder.create({
        data: {
          userId,
          type: PaymentOrderType.PLUS_SUBSCRIPTION,
          status: PaymentOrderStatus.PENDING,
          referencia: result.referencia,
          control: result.referencia, // Control number (same as referencia)
          paymentUrl: result.paymentUrl,
          amount: new Decimal(monto), // Amount in Bs (Bolívares)
          amountUsd: new Decimal(usdAmount), // Original amount in USD
          exchangeRate: new Decimal(exchangeRate), // Exchange rate used
          factura: factura, // Store factura in direct field for easy searching
          metadata: {
            factura, // Also keep in metadata for consistency
            nombre,
            tipo: documentType,
            cedula_rif: rawDocument,
            subscriptionAmount: monto,
            subscriptionAmountUsd: usdAmount,
            amountUsd: usdAmount,
            amountBs: monto,
          },
          tenantId: user.tenantId || undefined,
          branchId: undefined, // Subscriptions don't have branch
        },
      });

      console.log(
        `[MEGASOFT_SUBSCRIPTION] ✅ Subscription payment order created for user ${userId}:`,
        {
          referencia: result.referencia,
          paymentUrl: result.paymentUrl,
          paymentOrderId: paymentOrder.id, // Internal tracking only
        }
      );

      return {
        paymentUrl: result.paymentUrl,
        referencia: result.referencia,
      };
    } catch (error: any) {
      console.error(
        `[MEGASOFT_SUBSCRIPTION] ❌ Error creating subscription payment order for user ${userId}:`,
        error
      );
      throw new Error(
        error.message || "Failed to create subscription payment order"
      );
    }
  }

  /**
   * Create a payment order for multiple payments
   * @param userId - User ID making the payment
   * @param request - Array of payment IDs to pay
   * @returns Payment URL for WebView
   */
  static async createMultiplePaymentsOrder(
    userId: number,
    request: { paymentIds: number[] }
  ): Promise<{ paymentUrl: string; referencia: string }> {
    try {
      // Validate paymentIds array
      if (!request.paymentIds || request.paymentIds.length === 0) {
        throw new Error("At least one payment ID is required");
      }

      if (request.paymentIds.length > 50) {
        throw new Error("Maximum 50 payments allowed per order");
      }

      // Get all payments
      const payments = await PaymentRepository.getPaymentsByIds(
        request.paymentIds
      );

      if (payments.length !== request.paymentIds.length) {
        throw new Error(
          `Some payments were not found. Expected ${request.paymentIds.length}, found ${payments.length}`
        );
      }

      // Validate all payments belong to the same user
      const allSameUser = payments.every((p) => p.userId === userId);
      if (!allSameUser) {
        throw new Error("All payments must belong to the authenticated user");
      }

      // Validate all payments are in a payable status (PENDING, PASS_DUE, or SCHEDULED)
      const payableStatuses: PaymentStatus[] = [
        PaymentStatus.PENDING,
        PaymentStatus.PASS_DUE,
        PaymentStatus.SCHEDULED,
      ];
      const invalidPayments = payments.filter(
        (p) => !payableStatuses.includes(p.status)
      );

      if (invalidPayments.length > 0) {
        const invalidIds = invalidPayments.map((p) => p.id);
        throw new Error(
          `Some payments are not payable. Payment IDs ${invalidIds.join(", ")} are not in PENDING, PASS_DUE, or SCHEDULED status`
        );
      }

      // Check for duplicate payment IDs
      const uniqueIds = new Set(request.paymentIds);
      if (uniqueIds.size !== request.paymentIds.length) {
        throw new Error("Duplicate payment IDs are not allowed");
      }

      // Get user information from first payment
      const firstPayment = payments[0];
      const user = await UserRepository.getUserById(firstPayment.userId);
      if (!user) {
        throw new Error("User not found");
      }

      // Calculate total amount in USD first
      let totalAmountUsd = 0;
      for (const payment of payments) {
        const amount =
          typeof payment.amount === "object" && payment.amount?.toNumber
            ? payment.amount.toNumber()
            : Number(payment.amount || 0);
        totalAmountUsd += amount;
      }

      if (totalAmountUsd <= 0) {
        throw new Error("Total amount must be greater than 0");
      }

      // Convert total amount from USD to Bs with rate
      const tenantId = payments[0].tenantId || undefined;
      const conversion = await convertUsdToBsWithRate(totalAmountUsd, tenantId);
      const totalAmount = conversion.bsAmount;
      const exchangeRate = conversion.rate;

      console.log(
        `[MEGASOFT_MULTIPLE_PAYMENTS] Converted total amount: ${totalAmountUsd} USD to ${totalAmount} Bs at rate ${exchangeRate}`
      );

      // Extract document type (first character) and raw document (without first character)
      const document = (user.document || "").trim();
      let documentType: string | undefined;
      let rawDocument: string | undefined;

      if (document.length > 0) {
        const firstChar = document.charAt(0).toUpperCase().trim();
        const docWithoutFirst =
          document.length > 1 ? document.substring(1).trim() : "";

        const validTypes = ["V", "J", "G", "E", "P"];
        if (firstChar && validTypes.includes(firstChar)) {
          documentType = firstChar;
          if (docWithoutFirst && /^\d+$/.test(docWithoutFirst)) {
            rawDocument = docWithoutFirst;
          }
        }
      }

      // Generate factura number (use first payment's purchase ID or timestamp)
      // MegaSoft only accepts letters and numbers, no special characters
      const firstPurchaseId = payments[0].purchaseId;
      const timestamp = Date.now();
      const rawFactura = `MULTI${firstPurchaseId}${timestamp}`;
      const factura = sanitizeFactura(rawFactura);

      // nombre is optional according to MegaSoft docs
      const nombre =
        `${user.name || ""} ${user.lastname || ""}`.trim() || undefined;

      // Create payment order with MegaSoft
      const paymentRequest: {
        factura: string;
        monto: number;
        nombre?: string;
        tipo?: string;
        cedula_rif?: string;
      } = {
        factura,
        monto: totalAmount,
      };

      if (nombre) {
        paymentRequest.nombre = nombre;
      }
      if (documentType) {
        paymentRequest.tipo = documentType;
      }
      if (rawDocument) {
        paymentRequest.cedula_rif = rawDocument;
      }

      const result = await MegaSoftService.preRegisterPayment(paymentRequest);

      // Get unique purchase IDs and tenant/branch info from payments
      const purchaseIds = [...new Set(payments.map((p) => p.purchaseId))];
      // tenantId already declared above (line 657)
      const branchId = payments[0].branchId || undefined;

      // Create PaymentOrder record
      const paymentOrder = await prisma.paymentOrder.create({
        data: {
          userId,
          type: PaymentOrderType.MULTIPLE_PAYMENTS,
          status: PaymentOrderStatus.PENDING,
          referencia: result.referencia,
          control: result.referencia,
          paymentUrl: result.paymentUrl,
          amount: new Decimal(totalAmount), // Amount in Bs (Bolívares)
          amountUsd: new Decimal(totalAmountUsd), // Original amount in USD
          exchangeRate: new Decimal(exchangeRate), // Exchange rate used
          factura: factura, // Store factura in direct field for easy searching
          paymentIds: request.paymentIds, // Store array of payment IDs
          metadata: {
            factura, // Also keep in metadata for consistency
            nombre,
            tipo: documentType,
            cedula_rif: rawDocument,
            paymentIds: request.paymentIds,
            paymentCount: payments.length,
            purchaseIds: purchaseIds,
            payments: payments.map((p) => ({
              id: p.id,
              amount: p.amount.toNumber(),
              paymentDate: p.paymentDate,
              purchaseId: p.purchaseId,
            })),
            totalAmount,
            totalAmountUsd,
            amountUsd: totalAmountUsd,
            amountBs: totalAmount,
          },
          tenantId,
          branchId,
        },
      });

      return {
        paymentUrl: result.paymentUrl,
        referencia: result.referencia,
      };
    } catch (error: any) {
      console.error(
        `[MEGASOFT_MULTIPLE_PAYMENTS] ❌ Error creating multiple payments order:`,
        error
      );
      throw new Error(
        error.message || "Failed to create multiple payments order"
      );
    }
  }

  /**
   * Confirm payment status using MegaSoft QueryStatus
   * This is the ONLY source of truth for payment confirmation
   * @param control - Reference number from pre-register (referencia)
   * @param purchaseId - Purchase ID to update (for backward compatibility, but we'll find PaymentOrder by referencia)
   * @param tipo - Optional transaction type
   * @returns Payment confirmation status
   */
  static async confirmPayment(
    control: string,
    purchaseId: number,
    tipo?: string
  ): Promise<{
    status: "APPROVED" | "PENDING" | "REJECTED";
    description: string;
    estado: string;
    codigo?: string;
    authid?: string;
    referencia?: string;
  }> {
    try {
      console.log(
        `[MEGASOFT_CONFIRM] Confirming payment with control ${control}`
      );

      // Find PaymentOrder by referencia (control) - this is the source of truth
      const paymentOrder = await prisma.paymentOrder.findUnique({
        where: { referencia: control },
      });

      if (!paymentOrder) {
        throw new Error(
          `Payment order not found for referencia: ${control}. Make sure the payment order was created.`
        );
      }

      // Verify purchaseId matches if provided (for backward compatibility)
      // For subscription payments, purchaseId may be 0 or undefined
      if (
        purchaseId &&
        purchaseId > 0 &&
        paymentOrder.purchaseId &&
        paymentOrder.purchaseId !== purchaseId
      ) {
        console.warn(
          `[MEGASOFT_CONFIRM] PurchaseId mismatch: provided ${purchaseId}, order has ${paymentOrder.purchaseId}. Using order's purchaseId.`
        );
      }

      // Get purchase for tenant/branch info and validation
      const purchase = paymentOrder.purchaseId
        ? await PurchaseRepository.getPurchaseById(paymentOrder.purchaseId)
        : null;

      // Query status from MegaSoft (ONLY source of truth)
      const queryResult = await MegaSoftService.queryStatus({
        control,
        tipo,
      });

      console.log(
        `[MEGASOFT_CONFIRM] QueryStatus result for order ${paymentOrder.id}:`,
        {
          estado: queryResult.estado,
          codigo: queryResult.codigo,
          descripcion: queryResult.descripcion,
          orderType: paymentOrder.type,
        }
      );

      // Determine payment status based on estado and codigo
      // According to MegaSoft docs:
      // - A (Aceptado) + codigo 00 = Pago exitoso ✅
      // - R (Rechazado) = Pago rechazado ❌
      // - P (Pendiente) = Pendiente ⏳
      // - C (Por aprobar) = Pendiente ⏳
      // - S (Verificación 3D Secure) = Pendiente ⏳
      // - D (Desafío 3D Secure) = Pendiente ⏳
      let paymentStatus: "APPROVED" | "PENDING" | "REJECTED";
      let orderStatus: PaymentOrderStatus;

      const estado = queryResult.estado?.toUpperCase() || "";
      const codigo = queryResult.codigo || "";

      // Only approve if estado is "A" AND codigo is "00"
      // This is the correct way to validate successful payment according to MegaSoft docs
      if (estado === "A" && codigo === "00") {
        paymentStatus = "APPROVED";
        orderStatus = PaymentOrderStatus.APPROVED;
        console.log(
          `[MEGASOFT_CONFIRM] ✅ Payment APPROVED: estado=${estado}, codigo=${codigo}`
        );
      } else if (estado === "R") {
        paymentStatus = "REJECTED";
        orderStatus = PaymentOrderStatus.REJECTED;
        console.log(
          `[MEGASOFT_CONFIRM] ❌ Payment REJECTED: estado=${estado}, codigo=${codigo}`
        );
      } else if (
        estado === "P" ||
        estado === "C" ||
        estado === "S" ||
        estado === "D"
      ) {
        paymentStatus = "PENDING";
        orderStatus = PaymentOrderStatus.PENDING;
        console.log(
          `[MEGASOFT_CONFIRM] ⏳ Payment PENDING: estado=${estado}, codigo=${codigo}`
        );
      } else if (estado === "A" && codigo !== "00") {
        // Estado A pero codigo no es 00 - no es exitoso
        paymentStatus = "PENDING";
        orderStatus = PaymentOrderStatus.PENDING;
        console.warn(
          `[MEGASOFT_CONFIRM] ⚠️ Payment PENDING: estado=${estado} but codigo=${codigo} (expected 00 for approval)`
        );
      } else {
        // Unknown estado, treat as pending
        paymentStatus = "PENDING";
        orderStatus = PaymentOrderStatus.PENDING;
        console.warn(
          `[MEGASOFT_CONFIRM] ⚠️ Unknown estado '${estado}' with codigo '${codigo}' for order ${paymentOrder.id}, treating as PENDING`
        );
      }

      // Use purchaseId from PaymentOrder (more reliable)
      const actualPurchaseId = paymentOrder.purchaseId || purchaseId;

      // Save confirmation record and update PaymentOrder and purchase in transaction
      await prisma.$transaction(async (tx) => {
        // Update PaymentOrder status and metadata with MegaSoft response
        await tx.paymentOrder.update({
          where: { id: paymentOrder.id },
          data: {
            status: orderStatus,
            metadata: {
              ...((paymentOrder.metadata as any) || {}),
              // Add MegaSoft response data to metadata
              megasoftResponse: {
                estado: queryResult.estado,
                codigo: queryResult.codigo,
                descripcion: queryResult.descripcion,
                monto: queryResult.monto,
                factura: queryResult.factura,
                authid: queryResult.authid,
                referencia: queryResult.referencia,
                authname: queryResult.authname,
              },
              confirmedAt: new Date().toISOString(),
            },
          },
        });

        // Create or update payment confirmation
        const existingConfirmation = await tx.paymentConfirmation.findFirst({
          where: {
            control,
            purchaseId: actualPurchaseId || undefined,
          },
          orderBy: { createdAt: "desc" },
        });

        const confirmationData = {
          type:
            paymentOrder.type === PaymentOrderType.PLUS_SUBSCRIPTION
              ? PaymentConfirmationType.SUBSCRIPTION
              : PaymentConfirmationType.PURCHASE,
          purchaseId: actualPurchaseId || undefined,
          control,
          estado: queryResult.estado,
          codigo: queryResult.codigo,
          descripcion: queryResult.descripcion,
          monto: queryResult.monto,
          factura: queryResult.factura,
          authid: queryResult.authid,
          referencia: queryResult.referencia,
          rawData: queryResult.rawXml ? { xml: queryResult.rawXml } : undefined,
          tenantId: paymentOrder.tenantId || undefined,
          branchId: paymentOrder.branchId || undefined,
        };

        if (existingConfirmation) {
          // Update existing confirmation
          await tx.paymentConfirmation.update({
            where: { id: existingConfirmation.id },
            data: confirmationData,
          });
        } else {
          // Create new confirmation
          await tx.paymentConfirmation.create({
            data: confirmationData,
          });
        }

        // Update purchase status if payment is approved (only for PURCHASE type)
        if (
          paymentStatus === "APPROVED" &&
          paymentOrder.type === PaymentOrderType.PURCHASE &&
          actualPurchaseId &&
          purchase
        ) {
          await tx.purchase.update({
            where: { id: actualPurchaseId },
            data: {
              status: PurchaseStatus.IN_PROGRESS,
            },
          });

          // Award points for selecting financing type (if configured)
          const financingType =
            await FinancingRepository.getFinancingByPurchaseId(
              actualPurchaseId
            );
          if (
            financingType &&
            financingType.points &&
            financingType.points > 0
          ) {
            await PointsService.awardPoints(
              purchase.userId,
              "HIGH_INITIAL_PAYMENT",
              {
                financingTypeId: financingType.id,
                financingTypeName: financingType.name,
                points: financingType.points,
              },
              tx
            );
          }

          if (purchase.payments && Array.isArray(purchase.payments)) {
            const initialPayment = (purchase.payments as any[]).find(
              (p: any) => p.isInitialPayment === true
            );
            if (
              initialPayment &&
              initialPayment.status !== PaymentStatus.COMPLETED
            ) {
              await tx.payment.update({
                where: { id: initialPayment.id },
                data: {
                  status: PaymentStatus.COMPLETED,
                  paidAt: new Date(),
                },
              });

              // Release credit that was reserved for the initial payment (if any)
              // Note: Initial payments don't restore credit, they just release what was reserved
              try {
                const { PurchaseService } = await import(
                  "../purchase/purchase.service"
                );
                await PurchaseService.releaseInitialPaymentCredit(
                  actualPurchaseId,
                  tx
                );
                console.log(
                  `[MEGASOFT_CONFIRM] ✅ Credit released for initial payment ${initialPayment.id}`
                );
              } catch (error: any) {
                console.error(
                  `[MEGASOFT_CONFIRM] Error releasing initial payment credit:`,
                  error
                );
                // Don't fail the confirmation if credit release fails
              }
            }
          }

          // Reserve credit if not already reserved
          try {
            const { PurchaseService } = await import(
              "../purchase/purchase.service"
            );
            const existingTransaction = await tx.creditTransaction.findFirst({
              where: {
                purchaseId: actualPurchaseId,
                type: "CREDIT_USED",
              },
            });
            if (!existingTransaction) {
              await PurchaseService.reserveCreditForPurchase(
                actualPurchaseId,
                tx
              );
            }
          } catch (error: any) {
            console.error(
              `[MEGASOFT_CONFIRM] Error reserving credit for purchase ${actualPurchaseId}:`,
              error
            );
            // Don't fail the confirmation if credit reservation fails
          }
        }

        // Handle PAYMENT type (individual cuota payment)
        if (
          paymentStatus === "APPROVED" &&
          paymentOrder.type === PaymentOrderType.PAYMENT
        ) {
          // Get payment ID from metadata
          const paymentId = (paymentOrder.metadata as any)?.paymentId;
          if (paymentId) {
            // Mark payment as completed
            const payment = await tx.payment.findUnique({
              where: { id: paymentId },
            });

            if (payment && payment.status !== PaymentStatus.COMPLETED) {
              await tx.payment.update({
                where: { id: paymentId },
                data: {
                  status: PaymentStatus.COMPLETED,
                  paidAt: new Date(),
                  paymentOrderId: paymentOrder.id,
                },
              });

              console.log(
                `[MEGASOFT_CONFIRM] Payment ${paymentId} marked as COMPLETED for PAYMENT order ${paymentOrder.id}`
              );

              // Restore credit for this payment (cuota)
              try {
                const { PurchaseService } = await import(
                  "../purchase/purchase.service"
                );
                await PurchaseService.restoreCreditForPayment(paymentId, tx);
              } catch (error: any) {
                console.error(
                  `[MEGASOFT_CONFIRM] Error restoring credit for payment ${paymentId}:`,
                  error
                );
                // Don't fail the confirmation if credit restoration fails
              }

              // Award points for payment
              try {
                const { PointsService } = await import(
                  "../points/points.service"
                );
                await PointsService.awardPointsForPayment(paymentId, tx);
              } catch (error: any) {
                console.error(
                  `[MEGASOFT_CONFIRM] Error awarding points for payment ${paymentId}:`,
                  error
                );
                // Don't fail the confirmation if points award fails
              }
            }
          }
        }

        // Handle MULTIPLE_PAYMENTS type
        if (
          paymentStatus === "APPROVED" &&
          paymentOrder.type === PaymentOrderType.MULTIPLE_PAYMENTS
        ) {
          // Get payment IDs from paymentOrder.paymentIds or metadata
          const paymentIds =
            (paymentOrder.paymentIds as number[]) ||
            ((paymentOrder.metadata as any)?.paymentIds as number[]) ||
            [];

          if (paymentIds.length > 0) {
            console.log(
              `[MEGASOFT_CONFIRM] Processing ${paymentIds.length} payments for MULTIPLE_PAYMENTS order ${paymentOrder.id}`
            );

            // Get all payments
            const payments = await tx.payment.findMany({
              where: {
                id: { in: paymentIds },
              },
            });

            // Process each payment
            for (const payment of payments) {
              if (payment.status !== PaymentStatus.COMPLETED) {
                await tx.payment.update({
                  where: { id: payment.id },
                  data: {
                    status: PaymentStatus.COMPLETED,
                    paidAt: new Date(),
                    paymentOrderId: paymentOrder.id,
                  },
                });

                console.log(
                  `[MEGASOFT_CONFIRM] Payment ${payment.id} marked as COMPLETED for MULTIPLE_PAYMENTS order`
                );

                // Restore credit for this payment (cuota)
                try {
                  const { PurchaseService } = await import(
                    "../purchase/purchase.service"
                  );
                  await PurchaseService.restoreCreditForPayment(payment.id, tx);
                } catch (error: any) {
                  console.error(
                    `[MEGASOFT_CONFIRM] Error restoring credit for payment ${payment.id}:`,
                    error
                  );
                  // Don't fail the confirmation if credit restoration fails
                }

                // Award points for payment
                try {
                  const { PointsService } = await import(
                    "../points/points.service"
                  );
                  await PointsService.awardPointsForPayment(payment.id, tx);
                } catch (error: any) {
                  console.error(
                    `[MEGASOFT_CONFIRM] Error awarding points for payment ${payment.id}:`,
                    error
                  );
                  // Don't fail the confirmation if points award fails
                }
              }
            }

            // Check if all payments for each purchase are completed
            const uniquePurchaseIds = [
              ...new Set(payments.map((p) => p.purchaseId).filter(Boolean)),
            ];

            for (const purchaseId of uniquePurchaseIds) {
              if (purchaseId) {
                const allPayments = await tx.payment.findMany({
                  where: { purchaseId },
                });

                const allPaymentsCompleted = allPayments.every(
                  (p) => p.status === PaymentStatus.COMPLETED
                );

                if (allPaymentsCompleted) {
                  const purchase = await tx.purchase.findUnique({
                    where: { id: purchaseId },
                  });

                  if (
                    purchase &&
                    purchase.status !== PurchaseStatus.COMPLETED
                  ) {
                    await tx.purchase.update({
                      where: { id: purchaseId },
                      data: {
                        status: PurchaseStatus.COMPLETED,
                      },
                    });

                    console.log(
                      `[MEGASOFT_CONFIRM] Purchase ${purchaseId} marked as COMPLETED (all payments completed)`
                    );

                    // Award points for purchase completion
                    try {
                      const { PointsService } = await import(
                        "../points/points.service"
                      );
                      await PointsService.awardPointsForPurchaseCompletion(
                        purchaseId,
                        tx
                      );
                    } catch (error: any) {
                      console.error(
                        `[MEGASOFT_CONFIRM] Error awarding points for purchase completion ${purchaseId}:`,
                        error
                      );
                    }
                  }
                }
              }
            }
          }
        }

        // Update user Plus status and purchase status if payment is approved (only for PLUS_SUBSCRIPTION type)
        if (
          paymentStatus === "APPROVED" &&
          paymentOrder.type === PaymentOrderType.PLUS_SUBSCRIPTION
        ) {
          // Update user to Plus status
          await tx.user.update({
            where: { id: paymentOrder.userId },
            data: {
              isPlusUser: true,
            },
          });
          console.log(
            `[MEGASOFT_CONFIRM] User ${paymentOrder.userId} marked as Plus user after subscription payment approval`
          );

          // If there's a purchase associated, mark it as COMPLETED
          if (actualPurchaseId && purchase) {
            const isSubscriptionPurchase =
              purchase.isForPlanSubscription === true ||
              purchase.isForPlanSubscription === "true" ||
              purchase.isForPlanSubscription === 1;

            if (isSubscriptionPurchase) {
              await tx.purchase.update({
                where: { id: actualPurchaseId },
                data: {
                  status: PurchaseStatus.COMPLETED,
                },
              });
              console.log(
                `[MEGASOFT_CONFIRM] Subscription purchase ${actualPurchaseId} marked as COMPLETED after payment approval`
              );
            }
          }
        }
      });

      console.log(
        `[MEGASOFT_CONFIRM] ✅ Payment confirmed for order ${paymentOrder.id}:`,
        {
          status: paymentStatus,
          orderStatus,
          estado: queryResult.estado,
          orderType: paymentOrder.type,
        }
      );

      return {
        status: paymentStatus,
        description: queryResult.descripcion || queryResult.estado,
        estado: queryResult.estado,
        codigo: queryResult.codigo,
        authid: queryResult.authid,
        referencia: queryResult.referencia,
      };
    } catch (error: any) {
      console.error(`[MEGASOFT_CONFIRM] ❌ Error confirming payment:`, error);
      throw new Error(error.message || "Failed to confirm payment");
    }
  }
}
