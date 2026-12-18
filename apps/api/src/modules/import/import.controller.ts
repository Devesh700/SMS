import { Request, Response, NextFunction } from "express";
import { importService } from "./import.service";

export class ImportController {
  async initJob(req: Request, res: Response, next: NextFunction) {
    try {
      const { module, rawCsv } = req.body;
      const result = await importService.initJob(req.tenant!.schoolId, req.user!.id, module, rawCsv);
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async setMapping(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobId, mapping } = req.body;
      const job = await importService.setMapping(req.tenant!.schoolId, jobId, mapping);
      res.json({ success: true, data: job });
    } catch (err) {
      next(err);
    }
  }

  async validateDryRun(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobId } = req.params;
      const report = await importService.validateDryRun(req.tenant!.schoolId, jobId);
      res.json({ success: true, data: report });
    } catch (err) {
      next(err);
    }
  }

  async executeImport(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobId } = req.body;
      const job = await importService.executeImport(req.tenant!.schoolId, jobId);
      res.json({ success: true, data: job });
    } catch (err) {
      next(err);
    }
  }

  async getJobs(req: Request, res: Response, next: NextFunction) {
    try {
      const jobs = await importService.listJobs(req.tenant!.schoolId);
      res.json({ success: true, data: jobs });
    } catch (err) {
      next(err);
    }
  }
}

export const importController = new ImportController();
