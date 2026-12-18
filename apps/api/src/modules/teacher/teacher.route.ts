import { Router } from "express";
import { teacherController } from "./teacher.controller";
import { validate } from "../../middleware/validate";
import {
  createTeacherSchema,
  updateTeacherSchema,
  createQualificationSchema,
  updateQualificationSchema,
  createSalaryRevisionSchema,
  queryTeacherSchema,
} from "./teacher.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/", rbac("teacher:read"), validate(queryTeacherSchema), (req, res, next) =>
  teacherController.getTeachers(req, res, next)
);

router.get("/:id", rbac("teacher:read"), (req, res, next) =>
  teacherController.getTeacherById(req, res, next)
);

router.get("/:id/history", rbac("teacher:read"), (req, res, next) =>
  teacherController.getTeacherHistory(req, res, next)
);

router.post("/:id/qualifications", rbac("teacher:write"), validate(createQualificationSchema), (req, res, next) =>
  teacherController.addQualification(req, res, next)
);

router.put("/:id/qualifications/:qualId", rbac("teacher:write"), validate(updateQualificationSchema), (req, res, next) =>
  teacherController.updateQualification(req, res, next)
);

router.delete("/:id/qualifications/:qualId", rbac("teacher:write"), (req, res, next) =>
  teacherController.deleteQualification(req, res, next)
);

router.post("/:id/salary-revisions", rbac("payroll:write"), validate(createSalaryRevisionSchema), (req, res, next) =>
  teacherController.addSalaryRevision(req, res, next)
);

router.post("/", rbac("teacher:write"), validate(createTeacherSchema), (req, res, next) =>
  teacherController.createTeacher(req, res, next)
);

router.put("/:id", rbac("teacher:write"), validate(updateTeacherSchema), (req, res, next) =>
  teacherController.updateTeacher(req, res, next)
);

export default router;
