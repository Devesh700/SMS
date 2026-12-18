import { Request, Response, NextFunction } from "express";
import { schoolService } from "./school.service";

export class SchoolController {
  async registerSchool(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await schoolService.registerSchool(req.body);
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const school = await schoolService.getSchoolProfile(req.tenant!.schoolId);
      res.json({
        success: true,
        data: school,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const school = await schoolService.updateSchoolProfile(
        req.tenant!.schoolId,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({
        success: true,
        data: school,
      });
    } catch (err) {
      next(err);
    }
  }

  async updateSchoolById(req: Request, res: Response, next: NextFunction) {
    try {
      const school = await schoolService.updateSchoolProfile(
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({
        success: true,
        data: school,
      });
    } catch (err) {
      next(err);
    }
  }
  async listSchools(req: Request, res: Response, next: NextFunction) {
    try {
      const schools = await schoolService.listSchools();
      res.json({
        success: true,
        data: schools,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const schoolController = new SchoolController();
