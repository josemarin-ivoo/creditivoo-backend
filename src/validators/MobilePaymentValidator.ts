import Joi from "joi";

export const createMobilePaymentSchema = Joi.object({
  phone: Joi.string().required(),
  bank: Joi.string().required(),
  reference: Joi.string().required(),
  // amountInBs: Joi.number().required(),
  paymentDate: Joi.date().required(),
  // exchangeRateBs: Joi.number(),
  paymentIds: Joi.array().items(Joi.number()).required(),
});
