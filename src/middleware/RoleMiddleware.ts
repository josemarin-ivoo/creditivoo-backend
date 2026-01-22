import { Request, Response, NextFunction } from 'express';
import { User } from '@prisma/client';

interface AuthenticatedRequest extends Request {
  user?: User & { role: { name: string } };
}

export const checkRole = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const user = req.user;

    if (!user) {
      return res.sendStatus(401); // Unauthorized
    }

    if (roles.includes(user.role.name)) {
      next();
    } else {
      return res.sendStatus(403); // Forbidden
    }
  };
};
