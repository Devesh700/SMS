import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "./errors";
import { logger } from "../lib/logger";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = Array.isArray((err.meta as any)?.target)
        ? ((err.meta as any).target as string[]).join(", ")
        : "field";
      return res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: `A record with the same ${target} already exists`,
        },
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Requested record was not found",
        },
      });
    }
    if (err.code === "P2003") {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Referenced record does not exist or cannot be removed while in use",
        },
      });
    }
  }

  logger.error({ err, path: req.path, method: req.method }, "Unhandled server error");

  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: process.env.NODE_ENV === "production" ? "An internal server error occurred" : err.message,
    },
  });
}
