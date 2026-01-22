import Joi from "joi";

export const createPaymentOrderSchema = Joi.object({
  purchaseId: Joi.number().integer().positive().optional().messages({
    "number.base": "El purchaseId debe ser un número",
    "number.positive": "El purchaseId debe ser mayor a 0",
  }),
  amount: Joi.number().positive().optional().messages({
    "number.base": "El amount debe ser un número",
    "number.positive": "El amount debe ser mayor a 0",
  }),
})
  .or("purchaseId", "amount")
  .messages({
    "object.missing": "Debe proporcionar purchaseId o amount (para pagos de prueba)",
  })
  .custom((value, helpers) => {
    // Si ambos están presentes, permitir pero preferir purchaseId
    if (value.purchaseId && value.amount) {
      console.warn(
        "[VALIDATION] Tanto purchaseId como amount están presentes. Se usará purchaseId."
      );
      // No fallar, solo usar purchaseId
    }
    return value;
  });

export interface CreatePaymentOrderInput {
  purchaseId?: number;
  amount?: number;
}

export const confirmPaymentSchema = Joi.object({
  control: Joi.string().required().messages({
    "string.empty": "Control (referencia) is required",
    "any.required": "Control (referencia) is required",
  }),
  purchaseId: Joi.number().integer().positive().optional().messages({
    "number.base": "Purchase ID must be a number",
    "number.integer": "Purchase ID must be an integer",
    "number.positive": "Purchase ID must be positive",
  }),
  tipo: Joi.string().optional(),
});

export interface ConfirmPaymentInput {
  control: string;
  purchaseId: number;
  tipo?: string;
}

export const verifyPaymentOrderSchema = Joi.object({
  control: Joi.string().required().messages({
    "string.empty": "Control (referencia) is required",
    "any.required": "Control (referencia) is required",
  }),
  purchaseId: Joi.number().integer().positive().optional().messages({
    "number.base": "Purchase ID must be a number",
    "number.integer": "Purchase ID must be an integer",
    "number.positive": "Purchase ID must be positive",
  }),
});

export interface VerifyPaymentOrderInput {
  control: string;
  purchaseId?: number;
}

export const createMultiplePaymentsOrderSchema = Joi.object({
  paymentIds: Joi.array()
    .items(Joi.number().integer().positive())
    .min(1)
    .max(50) // Limit to 50 payments per order
    .required()
    .messages({
      "array.base": "paymentIds must be an array",
      "array.min": "At least one payment ID is required",
      "array.max": "Maximum 50 payments allowed per order",
      "any.required": "paymentIds is required",
    }),
});

export interface CreateMultiplePaymentsOrderInput {
  paymentIds: number[];
}
