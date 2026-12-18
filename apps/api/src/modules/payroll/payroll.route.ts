import { Router } from "express";
import { payrollController } from "./payroll.controller";
import { validate } from "../../middleware/validate";
import { createPayrollSchema, runPayrollBatchSchema, updatePayrollStatusSchema, queryPayrollSchema } from "./payroll.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/", rbac("payroll:read"), validate(queryPayrollSchema), (req, res, next) =>
  payrollController.getPayrolls(req, res, next)
);

router.get("/:id", rbac("payroll:read"), (req, res, next) =>
  payrollController.getPayrollById(req, res, next)
);

router.post("/", rbac("payroll:write"), validate(createPayrollSchema), (req, res, next) =>
  payrollController.createPayroll(req, res, next)
);

router.post("/batch", rbac("payroll:write"), validate(runPayrollBatchSchema), (req, res, next) =>
  payrollController.runBatch(req, res, next)
);

router.patch("/:id/status", rbac("payroll:write"), validate(updatePayrollStatusSchema), (req, res, next) =>
  payrollController.updateStatus(req, res, next)
);

export default router;
