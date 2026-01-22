import Joi from "joi";

// El userId, email y phone se obtienen del token JWT (req.user)
// Por lo tanto, el body puede estar vacío o solo contener datos opcionales para sobrescribir
export const createKycSessionSchema = Joi.object({
  email: Joi.string().email().optional().messages({
    "string.email": "Email must be a valid email address",
  }),
  phone: Joi.string().optional().messages({
    "string.base": "Phone must be a string",
  }),
}).unknown(false); // No permitir campos adicionales

export const webhookSchema = Joi.object({
  session_id: Joi.string().required().messages({
    "string.empty": "session_id is required",
    "any.required": "session_id is required",
  }),
  status: Joi.string().optional(),
  decision: Joi.string().optional(),
  decision_reason: Joi.string().optional(),
  vendor_data: Joi.string().optional(),
  metadata: Joi.object().optional(),
  timestamp: Joi.string().optional(),
});
