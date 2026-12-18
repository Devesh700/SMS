import { Router } from "express";
import { attendanceController } from "./attendance.controller";
import { validate } from "../../middleware/validate";
import { markAttendanceSchema, bulkAttendanceSchema, bulkTeacherAttendanceSchema, queryAttendanceSchema } from "./attendance.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/", rbac("attendance:read"), validate(queryAttendanceSchema), (req, res, next) =>
  attendanceController.getRecords(req, res, next)
);

router.get("/summary", rbac("attendance:read"), validate(queryAttendanceSchema), (req, res, next) =>
  attendanceController.getSummary(req, res, next)
);

router.get("/my-class", rbac("attendance:read"), (req, res, next) =>
  attendanceController.getMyClassSections(req, res, next)
);

router.post("/teachers", rbac("attendance:write"), validate(bulkTeacherAttendanceSchema), (req, res, next) =>
  attendanceController.bulkMarkTeachers(req, res, next)
);

router.post("/single", rbac("attendance:write"), validate(markAttendanceSchema), (req, res, next) =>
  attendanceController.markSingle(req, res, next)
);

router.post("/bulk", rbac("attendance:write"), validate(bulkAttendanceSchema), (req, res, next) =>
  attendanceController.bulkMark(req, res, next)
);

export default router;
