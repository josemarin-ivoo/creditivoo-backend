import Joi from "joi";

export const assignCreditFromScoreSchema = Joi.object({
  score: Joi.number()
    .integer()
    .min(1)
    .max(1000)
    .required()
    .messages({
      "number.base": "Score must be a number",
      "number.integer": "Score must be an integer",
      "number.min": "Score must be between 1 and 1000",
      "number.max": "Score must be between 1 and 1000",
      "any.required": "Score is required",
    }),
}).unknown(false);

export const assignCreditManualSchema = Joi.object({
  userId: Joi.number().integer().positive().required().messages({
    "number.base": "User ID must be a number",
    "number.integer": "User ID must be an integer",
    "number.positive": "User ID must be positive",
    "any.required": "User ID is required",
  }),
  amount: Joi.number().positive().required().messages({
    "number.base": "Amount must be a number",
    "number.positive": "Amount must be greater than 0",
    "any.required": "Amount is required",
  }),
  reason: Joi.string().optional().allow("").messages({
    "string.base": "Reason must be a string",
  }),
}).unknown(false);

const scoreRangeSchema = Joi.object({
  min: Joi.number().integer().min(1).max(1000).required(),
  max: Joi.number().integer().min(1).max(1000).required(),
  creditAmount: Joi.number().min(0).required(),
  // Texto libre; puedes usarlo para el nivel de riesgo
  label: Joi.string().optional().allow(""),
  // Nivel (por ejemplo, 1 para "Nivel 1")
  level: Joi.number().integer().min(1).optional(),
  // Nivel de riesgo (por ejemplo, "Muy Alto", "Alto", "Moderado", etc.)
  riskLevel: Joi.string().optional().allow(""),
  // Campos opcionales que pueden venir en la respuesta (no se validan en input)
  configId: Joi.any().optional().strip(),
  configNumber: Joi.any().optional().strip(),
});

export const createScoreConfigSchema = Joi.object({
  name: Joi.string().optional().allow("").messages({
    "string.base": "Name must be a string",
  }),
  scoreRanges: Joi.array()
    .items(scoreRangeSchema)
    .min(1)
    .required()
    .messages({
      "array.base": "Score ranges must be an array",
      "array.min": "At least one score range is required",
      "any.required": "Score ranges are required",
    }),
  isEnabled: Joi.boolean().optional(),
  defaultCreditAmount: Joi.number().min(0).optional(),
  notes: Joi.string().optional().allow(""),
  metadata: Joi.object().optional(),
}).unknown(false);

export const updateScoreConfigSchema = Joi.object({
  name: Joi.string().optional().allow("").messages({
    "string.base": "Name must be a string",
  }),
  scoreRanges: Joi.array()
    .items(scoreRangeSchema)
    .min(1)
    .required()
    .messages({
      "array.base": "Score ranges must be an array",
      "array.min": "At least one score range is required",
      "any.required": "Score ranges are required",
    }),
  isEnabled: Joi.boolean().optional(),
  defaultCreditAmount: Joi.number().min(0).optional(),
  notes: Joi.string().optional().allow(""),
  metadata: Joi.object().optional(),
}).unknown(false);

export const saveScoreSchema = Joi.object({
  score: Joi.number()
    .integer()
    .min(1)
    .max(1000)
    .required()
    .messages({
      "number.base": "Score must be a number",
      "number.integer": "Score must be an integer",
      "number.min": "Score must be between 1 and 1000",
      "number.max": "Score must be between 1 and 1000",
      "any.required": "Score is required",
    }),
  source: Joi.string().optional().messages({
    "string.base": "Source must be a string",
  }),
  metadata: Joi.object().optional(),
  notes: Joi.string().optional().allow(""),
}).unknown(false);

export const getCreditHistorySchema = Joi.object({
  source: Joi.string()
    .valid("SCORE_BASED", "MANUAL", "SYSTEM")
    .optional()
    .messages({
      "any.only": "Source must be one of: SCORE_BASED, MANUAL, SYSTEM",
    }),
  limit: Joi.number().integer().min(1).max(100).optional(),
  offset: Joi.number().integer().min(0).optional(),
}).unknown(false);
