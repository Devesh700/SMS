import { Request, Response, NextFunction } from "express";
import { examinationService } from "./examination.service";

export class ExaminationController {
  async getExams(req: Request, res: Response, next: NextFunction) {
    try {
      const { academicYearId } = req.query as { academicYearId?: string };
      const exams = await examinationService.getExams(req.tenant!.schoolId, academicYearId);
      res.json({ success: true, data: exams });
    } catch (err) {
      next(err);
    }
  }

  async createExam(req: Request, res: Response, next: NextFunction) {
    try {
      const exam = await examinationService.createExam(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: exam });
    } catch (err) {
      next(err);
    }
  }

  async updateExam(req: Request, res: Response, next: NextFunction) {
    try {
      const exam = await examinationService.updateExam(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: exam });
    } catch (err) {
      next(err);
    }
  }

  async enterMarks(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await examinationService.enterMarks(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async updateMarks(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await examinationService.updateMarks(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async getResults(req: Request, res: Response, next: NextFunction) {
    try {
      const results = await examinationService.getResults(req.tenant!.schoolId, req.query as any);
      res.json({ success: true, data: results });
    } catch (err) {
      next(err);
    }
  }

  async getReportCard(req: Request, res: Response, next: NextFunction) {
    try {
      const { examId, studentId } = req.params;
      const reportCard = await examinationService.getStudentReportCard(req.tenant!.schoolId, examId, studentId);
      res.json({ success: true, data: reportCard });
    } catch (err) {
      next(err);
    }
  }
}

export const examinationController = new ExaminationController();
