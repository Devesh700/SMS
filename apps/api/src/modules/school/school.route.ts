import { Router } from "express";
import { schoolController } from "./school.controller";
import { validate } from "../../middleware/validate";
import { registerSchoolSchema, updateSchoolSchema } from "./school.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.post("/register", validate(registerSchoolSchema), (req, res, next) => schoolController.registerSchool(req, res, next));
router.get("/profile", authGuard, tenantContextGuard, (req, res, next) => schoolController.getProfile(req, res, next));
router.put("/profile", authGuard, tenantContextGuard, rbac("config:write"), validate(updateSchoolSchema), (req, res, next) =>
  schoolController.updateProfile(req, res, next)
);

router.get("/", authGuard, tenantContextGuard, rbac("school:manage"), (req, res, next) =>
  schoolController.listSchools(req, res, next)
);

router.post("/", authGuard, tenantContextGuard, rbac("school:manage"), validate(registerSchoolSchema), (req, res, next) =>
  schoolController.registerSchool(req, res, next)
);

router.put("/:id", authGuard, tenantContextGuard, rbac("school:manage"), validate(updateSchoolSchema), (req, res, next) =>
  schoolController.updateSchoolById(req, res, next)
);

export default router;
