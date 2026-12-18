import { Router } from "express";
import { examinationController } from "./examination.controller";
import { validate } from "../../middleware/validate";
import {
  createExamSchema,
  updateExamSchema,
  enterMarksSchema,
  updateMarksSchema,
  queryExamResultsSchema,
} from "./examination.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/exams", rbac("exam:read"), (req, res, next) =>
  examinationController.getExams(req, res, next)
);

router.post("/exams", rbac("exam:write"), validate(createExamSchema), (req, res, next) =>
  examinationController.createExam(req, res, next)
);

router.put("/exams/:id", rbac("exam:write"), validate(updateExamSchema), (req, res, next) =>
  examinationController.updateExam(req, res, next)
);

router.get("/results", rbac("exam:read"), validate(queryExamResultsSchema), (req, res, next) =>
  examinationController.getResults(req, res, next)
);

router.post("/marks", rbac("exam:write"), validate(enterMarksSchema), (req, res, next) =>
  examinationController.enterMarks(req, res, next)
);

router.put("/marks/:id", rbac("exam:write"), validate(updateMarksSchema), (req, res, next) =>
  examinationController.updateMarks(req, res, next)
);

router.get("/report-card/:examId/:studentId", rbac("exam:read"), (req, res, next) =>
  examinationController.getReportCard(req, res, next)
);

export default router;
