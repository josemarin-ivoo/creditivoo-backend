import Joi from "joi";

export const createUserSchema = Joi.object({
  email: Joi.string().email().required(),
  phone: Joi.string().required(),
  password: Joi.string().min(6).max(25).required(),
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const resetPasswordWithTokenSchema = Joi.object({
  token: Joi.string().required(),
  newPassword: Joi.string().min(6).required(),
});

export const forgotPasswordOtpSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const resetPasswordWithOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  otpCode: Joi.string().pattern(/^[0-9]{6}$/).required().messages({
    "string.pattern.base": "OTP code must be a 6-digit number",
  }),
  newPassword: Joi.string().min(6).max(25).required(),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).max(25).required(),
});

export const completeRegistrationSchema = Joi.object({
  password: Joi.string().min(6).max(25).required(),
  confirmationPassword: Joi.string()
    .valid(Joi.ref("password"))
    .required()
    .messages({
      "any.only": "Passwords do not match",
    }),
  name: Joi.string().required(),
  lastname: Joi.string().required(),
  document: Joi.string().required(),
});

export const updateProfileSchema = Joi.object({
  name: Joi.string().optional(),
  lastname: Joi.string().optional(),
  profession: Joi.string().optional(),
  phone: Joi.string().optional(),
  secondaryPhone: Joi.string().optional(),
  address: Joi.string().optional(),
  dob: Joi.string().optional(),
  gender: Joi.string().optional(),
  enableFaceIdCheck: Joi.boolean().optional(),
  enableBiometricCheck: Joi.boolean().optional(),
});

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
});
