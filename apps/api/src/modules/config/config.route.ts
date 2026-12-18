import { Router } from "express";
import { configController } from "./config.controller";
import { validate } from "../../middleware/validate";
import {
  createAcademicYearSchema,
  updateAcademicYearSchema,
  createClassSectionSchema,
  updateClassSectionSchema,
  createSubjectSchema,
  updateSubjectSchema,
} from "./config.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/academic-years", rbac("config:read"), (req, res, next) => configController.getAcademicYears(req, res, next));
router.post("/academic-years", rbac("config:write"), validate(createAcademicYearSchema), (req, res, next) =>
  configController.createAcademicYear(req, res, next)
);
router.put("/academic-years/:id", rbac("config:write"), validate(updateAcademicYearSchema), (req, res, next) =>
  configController.updateAcademicYear(req, res, next)
);

router.get("/class-sections", rbac("config:read"), (req, res, next) => configController.getClassSections(req, res, next));
router.post("/class-sections", rbac("config:write"), validate(createClassSectionSchema), (req, res, next) =>
  configController.createClassSection(req, res, next)
);
router.put("/class-sections/:id", rbac("config:write"), validate(updateClassSectionSchema), (req, res, next) =>
  configController.updateClassSection(req, res, next)
);

router.get("/subjects", rbac("config:read"), (req, res, next) => configController.getSubjects(req, res, next));
router.post("/subjects", rbac("config:write"), validate(createSubjectSchema), (req, res, next) =>
  configController.createSubject(req, res, next)
);
router.put("/subjects/:id", rbac("config:write"), validate(updateSubjectSchema), (req, res, next) =>
  configController.updateSubject(req, res, next)
);

export default router;
