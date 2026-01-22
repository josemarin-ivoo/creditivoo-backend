import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/environment";

export const getToken = (req: Request): string | null => {
  const authHeader = req.headers["authorization"];
  return authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
};

export const authenticateDevice = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const requestFull: any = req;
  const token = getToken(req);
  if (!token) return res.sendStatus(401);

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as any;
    if (decoded.type !== "device") return res.sendStatus(401);
    requestFull.device = {
      tenantId: Number(decoded.tenantId),
      purchaseId: decoded.purchaseId ? Number(decoded.purchaseId) : null,
      imei: decoded.imei,
      token,
    };
    next();
  } catch (e) {
    console.error(e);
    res.sendStatus(403);
  }
};
