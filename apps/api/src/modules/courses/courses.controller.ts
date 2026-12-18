import { Request, Response, NextFunction } from "express";
import { coursesService } from "./courses.service";

export class CoursesController {
  async getCatalog(req: Request, res: Response, next: NextFunction) {
    try {
      const catalog = await coursesService.getCourseCatalog(req.tenant!.schoolId);
      res.json({ success: true, data: catalog });
    } catch (err) {
      next(err);
    }
  }

  async createMapping(req: Request, res: Response, next: NextFunction) {
    try {
      const mapping = await coursesService.createMapping(
        req.tenant!.schoolId,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.status(201).json({ success: true, data: mapping });
    } catch (err) {
      next(err);
    }
  }

  async updateMapping(req: Request, res: Response, next: NextFunction) {
    try {
      const mapping = await coursesService.updateMapping(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: mapping });
    } catch (err) {
      next(err);
    }
  }

  async deleteMapping(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await coursesService.deleteMapping(
        req.tenant!.schoolId,
        req.params.id,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}

export const coursesController = new CoursesController();
