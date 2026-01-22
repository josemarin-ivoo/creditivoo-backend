import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

export const validateRequest = (
  schema: Joi.ObjectSchema,
  source: 'body' | 'query' = 'body'
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const dataToValidate = source === 'body' ? req.body : req.query;
    const { error } = schema.validate(dataToValidate);
    if (error) {
      return res.status(400).json({ message: error.details[0].message });
    }
    next();
  };
};
