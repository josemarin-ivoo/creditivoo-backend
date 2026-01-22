import Joi from "joi";

export const createPurchaseSchema = Joi.object({
  userId: Joi.number().integer().positive().required().messages({
    "number.base": "User ID must be a number",
    "number.integer": "User ID must be an integer",
    "number.positive": "User ID must be positive",
    "any.required": "User ID is required",
  }),
  tenantId: Joi.number().integer().positive().optional().messages({
    "number.base": "Tenant ID must be a number",
    "number.integer": "Tenant ID must be an integer",
    "number.positive": "Tenant ID must be positive",
  }),
  totalAmount: Joi.number()
    .positive()
    .when("isForPlanSubscription", {
      is: true,
      then: Joi.optional(),
      otherwise: Joi.required(),
    })
    .messages({
      "number.base": "Total amount must be a number",
      "number.positive": "Total amount must be greater than 0",
      "any.required": "Total amount is required",
    }),
  isForPlanSubscription: Joi.boolean()
    .optional()
    .default(false)
    .truthy("true", 1, "1")
    .falsy("false", 0, "0")
    .messages({
      "boolean.base": "isForPlanSubscription must be a boolean",
    }),
}).unknown(false);
