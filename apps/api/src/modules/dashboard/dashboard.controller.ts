import { Request, Response, NextFunction } from "express";
import { dashboardService } from "./dashboard.service";

export class DashboardController {
  async getOverview(req: Request, res: Response, next: NextFunction) {
    try {
      const schoolId = req.tenant!.schoolId;
      const data = await dashboardService.getOverview(schoolId);
      res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const dashboardController = new DashboardController();
