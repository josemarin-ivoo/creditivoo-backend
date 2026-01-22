import { RoleName } from "@prisma/client";
import { Request, Response, NextFunction } from "express";

interface TenantRequest extends Request {
  user?: {
    id: number;
    role: { name: string };
    tenantId?: number;
  };
  tenantId?: number | undefined;
}

export const tenantMiddleware = (
  req: TenantRequest,
  res: Response,
  next: NextFunction
) => {
  // ⚙️ 2. Si viene de un usuario
  const userTenantId = req.user?.tenantId;

  if (req.user?.role?.name === RoleName.SUPER_ADMIN) {
    req.tenantId = undefined;
    return next();
  }

  const incomingTenantId = req.body?.tenantId || req.query?.tenantId;
  if (incomingTenantId && Number(incomingTenantId) !== userTenantId) {
    console.error("Tenant ID mismatch for the logged in user");
    return res
      .status(403)
      .json({ error: "Tenant ID mismatch for the logged in user." });
  }

  if (!userTenantId) {
    return res
      .status(400)
      .json({ error: "Tenant ID is required for non-super_admin users." });
  }

  req.tenantId = userTenantId;
  next();
};
