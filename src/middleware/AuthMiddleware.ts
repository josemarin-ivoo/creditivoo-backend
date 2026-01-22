import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import prisma from "../prisma/client";
import { env } from "../config/environment";

interface AuthenticatedRequest extends Request {
  user?: any;
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.sendStatus(401);
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as any;

    // // ✅ Si es token de dispositivo, no buscar usuario
    // if (decoded.type === "device") {
    //   req.user = {
    //     type: "device",
    //     tenantId: decoded.tenantId,
    //     purchaseId: decoded.purchaseId,
    //   };
    //   return next();
    // }

    // // ✅ Si es token de usuario
    // if (!decoded.id) {
    //   return res.sendStatus(401);
    // }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { role: true, tenant: true , branchs: true},
    });

    if (!user) {
      return res.sendStatus(401);
    }

    req.user = user;
    next();
  } catch (err) {
    console.error(err);
    return res.sendStatus(403);
  }
};
