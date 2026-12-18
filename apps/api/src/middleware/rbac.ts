import { Request, Response, NextFunction } from "express";
import { Permission, Role, ROLE_PERMISSIONS } from "@school-erp/shared-types";
import { ForbiddenError, UnauthorizedError } from "./errors";

export function rbac(permission: Permission) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    const userRole = req.user.role as Role;
    const allowedPermissions = ROLE_PERMISSIONS[userRole] || [];

    if (!allowedPermissions.includes(permission)) {
      return next(new ForbiddenError(`Role ${userRole} lacks permission: ${permission}`));
    }

    next();
  };
}
