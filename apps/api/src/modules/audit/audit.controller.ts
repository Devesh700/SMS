import { Request, Response, NextFunction } from "express";
import { auditService } from "./audit.service";

export class AuditController {
  async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = {
        entity: req.query.entity as string | undefined,
        actorId: req.query.actorId as string | undefined,
        action: req.query.action as string | undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      };

      const logs = await auditService.getAuditLogs(req.tenant!.schoolId, filters);
      res.json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }
}

export const auditController = new AuditController();
