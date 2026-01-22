import { Request, Response, NextFunction } from "express";
import { generateRequestId } from "../config/request";

export const requestIdMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const id = generateRequestId();
  (req as any).id = id;
  res.setHeader("X-Request-ID", id);
  next();
};
