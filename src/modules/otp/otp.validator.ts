import Joi from "joi";

export const sendOtpSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Email must be a valid email address",
    "string.empty": "Email is required",
    "any.required": "Email is required",
  }),
});

export const verifyOtpSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Email must be a valid email address",
    "string.empty": "Email is required",
    "any.required": "Email is required",
  }),
  otpCode: Joi.string()
    .length(6)
    .pattern(/^[0-9]+$/)
    .required()
    .messages({
      "string.length": "OTP code must be exactly 6 digits",
      "string.pattern.base": "OTP code must contain only digits",
      "string.empty": "OTP code is required",
      "any.required": "OTP code is required",
    }),
});

export const resendOtpSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Email must be a valid email address",
    "string.empty": "Email is required",
    "any.required": "Email is required",
  }),
});

export const sendSmsOtpSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^[\d\s\-+]+$/)
    .min(10)
    .max(15)
    .required()
    .messages({
      "string.pattern.base": "Phone must contain only digits, spaces, dashes, or plus signs",
      "string.min": "Phone must be at least 10 characters",
      "string.max": "Phone must be at most 15 characters",
      "string.empty": "Phone is required",
      "any.required": "Phone is required",
    }),
});

export const verifySmsOtpSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^[\d\s\-+]+$/)
    .min(10)
    .max(15)
    .required()
    .messages({
      "string.pattern.base": "Phone must contain only digits, spaces, dashes, or plus signs",
      "string.min": "Phone must be at least 10 characters",
      "string.max": "Phone must be at most 15 characters",
      "string.empty": "Phone is required",
      "any.required": "Phone is required",
    }),
  otpCode: Joi.string()
    .length(6)
    .pattern(/^[0-9]+$/)
    .required()
    .messages({
      "string.length": "OTP code must be exactly 6 digits",
      "string.pattern.base": "OTP code must contain only digits",
      "string.empty": "OTP code is required",
      "any.required": "OTP code is required",
    }),
});

export const resendSmsOtpSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^[\d\s\-+]+$/)
    .min(10)
    .max(15)
    .required()
    .messages({
      "string.pattern.base": "Phone must contain only digits, spaces, dashes, or plus signs",
      "string.min": "Phone must be at least 10 characters",
      "string.max": "Phone must be at most 15 characters",
      "string.empty": "Phone is required",
      "any.required": "Phone is required",
    }),
});

