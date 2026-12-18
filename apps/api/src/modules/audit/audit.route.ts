import { Router } from "express";
import { auditController } from "./audit.controller";
import { validate } from "../../middleware/validate";
import { queryAuditLogSchema } from "./audit.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/", rbac("audit:read"), validate(queryAuditLogSchema), (req, res, next) =>
  auditController.getAuditLogs(req, res, next)
);

export default router;
