import Joi from "joi";

export const sendVerificationCodeSchema = Joi.object({
  phoneNumber: Joi.string().required().messages({
    "string.empty": "Phone number is required",
    "any.required": "Phone number is required",
  }),
  channel: Joi.string().valid("whatsapp").default("whatsapp").messages({
    "any.only": "Channel must be 'whatsapp'",
  }),
});

export const verifyPhoneNumberSchema = Joi.object({
  phoneNumber: Joi.string().required().messages({
    "string.empty": "Phone number is required",
    "any.required": "Phone number is required",
  }),
  code: Joi.string().required().messages({
    "string.empty": "Verification code is required",
    "any.required": "Verification code is required",
  }),
});

export const verifyCustomerNumberSchema = Joi.object({
  phoneNumber: Joi.string().required().messages({
    "string.empty": "Phone number is required",
    "any.required": "Phone number is required",
  }),
  code: Joi.string().optional().messages({
    "string.empty": "Verification code must not be empty if provided",
  }),
});
