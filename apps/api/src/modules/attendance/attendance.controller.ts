import { Request, Response, NextFunction } from "express";
import { attendanceService } from "./attendance.service";

export class AttendanceController {
  async markSingle(req: Request, res: Response, next: NextFunction) {
    try {
      const { studentId, teacherId, date, status } = req.body;
      const markedBy = req.user!.email;
      const result = await attendanceService.markSingleAttendance(
        req.tenant!.schoolId,
        studentId,
        teacherId,
        date,
        status,
        markedBy
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async bulkMark(req: Request, res: Response, next: NextFunction) {
    try {
      const markedBy = req.user!.email;
      const result = await attendanceService.bulkMarkStudentAttendance(req.tenant!.schoolId, req.body, markedBy);
      res.status(201).json({ success: true, data: { count: result.length } });
    } catch (err) {
      next(err);
    }
  }

  async getRecords(req: Request, res: Response, next: NextFunction) {
    try {
      const records = await attendanceService.getAttendanceRecords(req.tenant!.schoolId, req.query as any);
      res.json({ success: true, data: records });
    } catch (err) {
      next(err);
    }
  }

  async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const summary = await attendanceService.getAttendanceSummary(req.tenant!.schoolId, req.query as any);
      res.json({ success: true, data: summary });
    } catch (err) {
      next(err);
    }
  }

  async getMyClassSections(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await attendanceService.getMyClassSections(
        req.tenant!.schoolId,
        req.user!.id,
        req.user!.role
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async bulkMarkTeachers(req: Request, res: Response, next: NextFunction) {
    try {
      const { date, records } = req.body;
      const markedBy = req.user!.email;
      const result = await attendanceService.bulkMarkTeacherAttendance(
        req.tenant!.schoolId,
        date,
        records,
        markedBy
      );
      res.status(201).json({ success: true, data: { count: result.length } });
    } catch (err) {
      next(err);
    }
  }
}

export const attendanceController = new AttendanceController();
