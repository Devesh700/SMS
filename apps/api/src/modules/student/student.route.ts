import { Router } from "express";
import { studentController } from "./student.controller";
import { validate } from "../../middleware/validate";
import {
  createStudentSchema,
  updateStudentSchema,
  updateStudentStatusSchema,
  createFeeLedgerEntrySchema,
  queryStudentSchema,
} from "./student.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

// Public QR-based Student Enrollment Verification endpoint
router.get("/verify/:token", (req, res, next) =>
  studentController.verifyToken(req, res, next)
);

router.use(authGuard, tenantContextGuard);

router.get("/", rbac("student:read"), validate(queryStudentSchema), (req, res, next) =>
  studentController.getStudents(req, res, next)
);

router.get("/:id", rbac("student:read"), (req, res, next) =>
  studentController.getStudentById(req, res, next)
);

router.get("/:id/history", rbac("student:read"), (req, res, next) =>
  studentController.getStudentHistory(req, res, next)
);

router.post("/:id/fee-ledger", rbac("fee:write"), validate(createFeeLedgerEntrySchema), (req, res, next) =>
  studentController.addFeeLedgerEntry(req, res, next)
);

router.post("/", rbac("student:write"), validate(createStudentSchema), (req, res, next) =>
  studentController.createStudent(req, res, next)
);

router.put("/:id", rbac("student:write"), validate(updateStudentSchema), (req, res, next) =>
  studentController.updateStudent(req, res, next)
);

router.patch("/:id/status", rbac("student:write"), validate(updateStudentStatusSchema), (req, res, next) =>
  studentController.updateStatus(req, res, next)
);

export default router;
