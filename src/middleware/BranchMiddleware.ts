import { RoleName } from "@prisma/client";
import { Request, Response, NextFunction } from "express";
import prisma from "../prisma/client";

interface BranchRequest extends Request {
  user?: {
    id: number;
    role: { name: string };
    isBranchUser?: boolean
    isBranchManager?: boolean
    tenant: {
      id: number;
      has_multi_branches?: boolean;
    }
  };
  branchId?: number;
}

/**
 * Middleware que valida que el usuario tenga acceso a la sucursal (Branch)
 * indicada en la petición.  La lógica es:
 *
 * 1. Usuarios SUPER_ADMIN ➜ pueden indicar cualquier branchId mediante body o query.
 *    Si no envían ninguno, la petición queda sin branchId (acceso a data global del tenant).
 *
 * 2. Resto de usuarios ➜ deben pertenecer a la sucursal solicitada.
 *    - Si el usuario pertenece a una sola sucursal y no envía branchId, asumimos esa única sucursal.
 *    - Si envía branchId, validamos que esté dentro de las sucursales asignadas al usuario.
 *
 * En todos los casos se setea req.branchId para que las siguientes capas puedan filtrar por ella.
 */
export const branchMiddleware = async (
  req: BranchRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const requestedBranchIdRaw = req.body?.branchId ?? req.query?.branchId;
    const requestedBranchId = requestedBranchIdRaw
      ? Number(requestedBranchIdRaw)
      : undefined;

    // Usuario autenticado (se espera que Authentication Middleware ya haya añadido req.user)
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: "Usuario no autenticado" });
    }

    // 👑 1.1 SUPER_ADMIN tiene acceso libre
    if (user.role?.name === RoleName.SUPER_ADMIN) {
      if (requestedBranchId) {
        req.branchId = requestedBranchId;
      }
      return next();
    }

    //1.2 Si el tenant no tiene multi branches no se especifica branchId
    if(!user.tenant.has_multi_branches){
      return next();
    }

    // 1.3 Si el usuario es branch manager, se le asigna la sucursal indicada en la petición
    if(user.isBranchManager){
      if (requestedBranchId) {
        req.branchId = requestedBranchId;
      }
      return next();
    }

    //1.4  Si el usuario viene de un dispositivo, no se especifica branchId
    if(req.query?.is_device){
      return next();
    }

    // 2. Para otros roles, obtenemos las sucursales a las que pertenece el usuario
    //    (relación User.branchs)
    const userBranches = await prisma.user.findUnique({
      where: { id: user.id },
      select: { branchs: { select: { id: true } } },
    });

    const branchIds = userBranches?.branchs.map((b) => b.id) || [];

    // Si el usuario no tiene sucursales asignadas => acceso denegado
    if (branchIds.length === 0) {
      return res.status(403).json({ error: "El usuario no tiene sucursales asignadas" });
    }

    // a) No se especificó branchId ➜ Si tiene una sola sucursal, la usamos. Sino error.
    if (!requestedBranchId) {
      if (branchIds.length === 1) {
        req.branchId = branchIds[0];
        return next();
      }
      return res
        .status(400)
        .json({ error: "Debe especificar branchId al tener múltiples sucursales" });
    }

    // b) Se especificó branchId ➜ Validamos pertenencia
    if (!branchIds.includes(requestedBranchId)) {
      return res.status(403).json({ error: "Acceso denegado a la sucursal solicitada" });
    }

    req.branchId = requestedBranchId;
    return next();
  } catch (error) {
    console.error("BranchMiddleware error", error);
    return res.status(500).json({ error: "Error interno de servidor" });
  }
}; 