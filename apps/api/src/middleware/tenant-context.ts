import { Request, Response, NextFunction } from "express";
import { UnauthorizedError } from "./errors";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        id: string;
        schoolId: string;
        email: string;
        role: string;
      };
      tenant?: {
        schoolId: string;
      };
    }
  }
}

export function tenantContextGuard(req: Request, res: Response, next: NextFunction) {
  if (!req.user || !req.user.schoolId) {
    return next(new UnauthorizedError("Tenant context missing: unauthenticated request"));
  }

  req.tenant = {
    schoolId: req.user.schoolId,
  };

  next();
}
