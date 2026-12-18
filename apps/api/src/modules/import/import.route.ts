import { Router } from "express";
import { importController } from "./import.controller";
import { validate } from "../../middleware/validate";
import { uploadImportSchema, mapColumnsSchema, executeImportSchema } from "./import.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/jobs", rbac("import:manage"), (req, res, next) =>
  importController.getJobs(req, res, next)
);

router.post("/jobs", rbac("import:manage"), validate(uploadImportSchema), (req, res, next) =>
  importController.initJob(req, res, next)
);

router.post("/jobs/mapping", rbac("import:manage"), validate(mapColumnsSchema), (req, res, next) =>
  importController.setMapping(req, res, next)
);

router.get("/jobs/:jobId/validate", rbac("import:manage"), (req, res, next) =>
  importController.validateDryRun(req, res, next)
);

router.post("/jobs/execute", rbac("import:manage"), validate(executeImportSchema), (req, res, next) =>
  importController.executeImport(req, res, next)
);

export default router;
