import Joi from "joi";

export const createTenantSchema = Joi.object({
  name: Joi.string().required().messages({
    "string.base": "Name must be a string",
    "any.required": "Name is required",
  }),
  slug: Joi.string()
    .required()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .messages({
      "string.base": "Slug must be a string",
      "any.required": "Slug is required",
      "string.pattern.base":
        "Slug must contain only lowercase letters, numbers, and hyphens",
    }),
  description: Joi.string().optional().allow(null, ""),
  address: Joi.string().optional().allow(null, ""),
  latitude: Joi.number().optional().allow(null),
  longitude: Joi.number().optional().allow(null),
}).unknown(false);

export const updateTenantSchema = Joi.object({
  name: Joi.string().optional(),
  slug: Joi.string()
    .optional()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .messages({
      "string.base": "Slug must be a string",
      "string.pattern.base":
        "Slug must contain only lowercase letters, numbers, and hyphens",
    }),
  description: Joi.string().optional().allow(null, ""),
  address: Joi.string().optional().allow(null, ""),
  latitude: Joi.number().optional().allow(null),
  longitude: Joi.number().optional().allow(null),
}).unknown(false);

export const checkSlugAvailabilitySchema = Joi.object({
  slug: Joi.string()
    .required()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .messages({
      "string.base": "Slug must be a string",
      "any.required": "Slug is required",
      "string.pattern.base":
        "Slug must contain only lowercase letters, numbers, and hyphens",
    }),
  excludeId: Joi.number().integer().positive().optional(),
}).unknown(false);

