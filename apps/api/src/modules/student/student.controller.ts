import { Request, Response, NextFunction } from "express";
import { studentService } from "./student.service";

export class StudentController {
  async getStudents(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await studentService.getStudents(req.tenant!.schoolId, req.query as any);
      res.json({
        success: true,
        data: result.students,
        meta: result.meta,
      });
    } catch (err) {
      next(err);
    }
  }

  async getStudentById(req: Request, res: Response, next: NextFunction) {
    try {
      const student = await studentService.getStudentById(req.tenant!.schoolId, req.params.id);
      res.json({
        success: true,
        data: student,
      });
    } catch (err) {
      next(err);
    }
  }

  async createStudent(req: Request, res: Response, next: NextFunction) {
    try {
      const student = await studentService.createStudent(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({
        success: true,
        data: student,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateStudent(req: Request, res: Response, next: NextFunction) {
    try {
      const student = await studentService.updateStudent(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({
        success: true,
        data: student,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const student = await studentService.updateStudentStatus(
        req.tenant!.schoolId,
        req.params.id,
        req.body.status,
        req.user?.id || "SYSTEM"
      );
      res.json({
        success: true,
        data: student,
      });
    } catch (err) {
      next(err);
    }
  }

  async getStudentHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { academicYearId } = req.query as { academicYearId?: string };
      const history = await studentService.getStudentHistory(req.tenant!.schoolId, id, academicYearId);
      res.json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }

  async addFeeLedgerEntry(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const history = await studentService.addFeeLedgerEntry(
        req.tenant!.schoolId,
        id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.status(201).json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }

  async verifyToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { token } = req.params;
      const data = await studentService.verifyEnrollmentToken(token);
      res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const studentController = new StudentController();
