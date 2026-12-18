import { Request, Response, NextFunction } from "express";
import { payrollService } from "./payroll.service";

export class PayrollController {
  async getPayrolls(req: Request, res: Response, next: NextFunction) {
    try {
      const records = await payrollService.getPayrolls(req.tenant!.schoolId, req.query as any);
      res.json({ success: true, data: records });
    } catch (err) {
      next(err);
    }
  }

  async getPayrollById(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await payrollService.getPayrollById(req.tenant!.schoolId, req.params.id);
      res.json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  }

  async createPayroll(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await payrollService.createPayroll(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  }

  async runBatch(req: Request, res: Response, next: NextFunction) {
    try {
      const { month, year } = req.body;
      const result = await payrollService.runBatchPayroll(req.tenant!.schoolId, month, year, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await payrollService.updatePayrollStatus(
        req.tenant!.schoolId,
        req.params.id,
        req.body.status,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  }
}

export const payrollController = new PayrollController();
