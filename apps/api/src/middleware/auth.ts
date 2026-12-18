import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../lib/env";
import { UnauthorizedError } from "./errors";

export interface JwtPayload {
  userId: string;
  schoolId: string;
  email: string;
  role: string;
}

export function authGuard(req: Request, res: Response, next: NextFunction) {
  let token = req.cookies?.accessToken;

  if (!token && req.headers.authorization) {
    const parts = req.headers.authorization.split(" ");
    if (parts.length === 2 && parts[0] === "Bearer") {
      token = parts[1];
    }
  }

  if (!token) {
    return next(new UnauthorizedError("Authentication token is required"));
  }

  try {
    const secret = env.JWT_ACCESS_SECRET;
    const payload = jwt.verify(token, secret) as JwtPayload;

    req.user = {
      id: payload.userId,
      schoolId: payload.schoolId,
      email: payload.email,
      role: payload.role,
    };

    req.tenant = {
      schoolId: payload.schoolId,
    };

    next();
  } catch (err) {
    return next(new UnauthorizedError("Invalid or expired authentication token"));
  }
}
