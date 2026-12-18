import { Router } from "express";
import { expenseController } from "./expense.controller";
import { validate } from "../../middleware/validate";
import { createExpenseSchema, updateExpenseSchema, updateExpenseStatusSchema, queryExpenseSchema } from "./expense.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/", rbac("expense:read"), validate(queryExpenseSchema), (req, res, next) =>
  expenseController.getExpenses(req, res, next)
);

router.get("/:id", rbac("expense:read"), (req, res, next) =>
  expenseController.getExpenseById(req, res, next)
);

router.post("/", rbac("expense:write"), validate(createExpenseSchema), (req, res, next) =>
  expenseController.createExpense(req, res, next)
);

router.put("/:id", rbac("expense:write"), validate(updateExpenseSchema), (req, res, next) =>
  expenseController.updateExpense(req, res, next)
);

router.patch("/:id/status", rbac("expense:approve"), validate(updateExpenseStatusSchema), (req, res, next) =>
  expenseController.updateStatus(req, res, next)
);

export default router;
