import { Router } from "express";
import { authController } from "./auth.controller";
import { validate } from "../../middleware/validate";
import { loginSchema, createUserSchema } from "./auth.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";
import { authRateLimiter } from "../../middleware/rate-limit";

const router = Router();

router.post("/login", authRateLimiter, validate(loginSchema), (req, res, next) => authController.login(req, res, next));
router.post("/refresh", (req, res, next) => authController.refreshToken(req, res, next));
router.post("/logout", authGuard, (req, res, next) => authController.logout(req, res, next));
router.get("/me", authGuard, tenantContextGuard, (req, res, next) => authController.me(req, res, next));
router.post("/users", authGuard, tenantContextGuard, rbac("school:manage"), validate(createUserSchema), (req, res, next) =>
  authController.createUser(req, res, next)
);

export default router;
