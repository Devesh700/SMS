import { Request, Response, NextFunction } from "express";
import { configService } from "./config.service";

export class ConfigController {
  async getAcademicYears(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.getAcademicYears(req.tenant!.schoolId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createAcademicYear(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.createAcademicYear(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updateAcademicYear(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.updateAcademicYear(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getClassSections(req: Request, res: Response, next: NextFunction) {
    try {
      const academicYearId = req.query.academicYearId as string | undefined;
      const data = await configService.getClassSections(req.tenant!.schoolId, academicYearId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createClassSection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.createClassSection(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updateClassSection(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.updateClassSection(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getSubjects(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.getSubjects(req.tenant!.schoolId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async createSubject(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.createSubject(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async updateSubject(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await configService.updateSubject(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}

export const configController = new ConfigController();
