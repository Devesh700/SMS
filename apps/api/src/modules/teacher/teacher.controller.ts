import { Request, Response, NextFunction } from "express";
import { teacherService } from "./teacher.service";

export class TeacherController {
  async getTeachers(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await teacherService.getTeachers(req.tenant!.schoolId, req.query as any);
      res.json({
        success: true,
        data: result.teachers,
        meta: result.meta,
      });
    } catch (err) {
      next(err);
    }
  }

  async getTeacherById(req: Request, res: Response, next: NextFunction) {
    try {
      const teacher = await teacherService.getTeacherById(req.tenant!.schoolId, req.params.id);
      res.json({
        success: true,
        data: teacher,
      });
    } catch (err) {
      next(err);
    }
  }

  async createTeacher(req: Request, res: Response, next: NextFunction) {
    try {
      const teacher = await teacherService.createTeacher(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({
        success: true,
        data: teacher,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateTeacher(req: Request, res: Response, next: NextFunction) {
    try {
      const teacher = await teacherService.updateTeacher(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({
        success: true,
        data: teacher,
      });
    } catch (err) {
      next(err);
    }
  }

  async getTeacherHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const history = await teacherService.getTeacherHistory(req.tenant!.schoolId, id);
      res.json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }

  async addQualification(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const history = await teacherService.addQualification(req.tenant!.schoolId, id, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateQualification(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, qualId } = req.params;
      const history = await teacherService.updateQualification(
        req.tenant!.schoolId,
        id,
        qualId,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }

  async deleteQualification(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, qualId } = req.params;
      const history = await teacherService.deleteQualification(
        req.tenant!.schoolId,
        id,
        qualId,
        req.user?.id || "SYSTEM"
      );
      res.json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }

  async addSalaryRevision(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const history = await teacherService.addSalaryRevision(req.tenant!.schoolId, id, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({
        success: true,
        data: history,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const teacherController = new TeacherController();
