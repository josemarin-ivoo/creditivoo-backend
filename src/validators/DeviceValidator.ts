import Joi from 'joi';

export const createDeviceSchema = Joi.object({
    name: Joi.string().required(),
    model_number: Joi.string().required(),
    price: Joi.number().required(),
    ram: Joi.string().required(),
    color: Joi.string().required(),
    status: Joi.string().required(),
    brandId: Joi.number().required()
});

