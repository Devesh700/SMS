import { Router } from "express";
import { coursesController } from "./courses.controller";
import { validate } from "../../middleware/validate";
import { assignTeacherSubjectSchema, updateTeacherSubjectSchema } from "./courses.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/catalog", rbac("config:read"), (req, res, next) =>
  coursesController.getCatalog(req, res, next)
);

router.post("/mappings", rbac("config:write"), validate(assignTeacherSubjectSchema), (req, res, next) =>
  coursesController.createMapping(req, res, next)
);

router.put("/mappings/:id", rbac("config:write"), validate(updateTeacherSubjectSchema), (req, res, next) =>
  coursesController.updateMapping(req, res, next)
);

router.delete("/mappings/:id", rbac("config:write"), (req, res, next) =>
  coursesController.deleteMapping(req, res, next)
);

export default router;
