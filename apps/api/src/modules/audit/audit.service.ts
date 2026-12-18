import { auditRepository } from "./audit.repository";

export class AuditService {
  async recordAudit(data: {
    schoolId?: string;
    actorId: string;
    action: string;
    entity: string;
    entityId?: string;
    before?: any;
    after?: any;
  }) {
    try {
      return await auditRepository.logAction(data);
    } catch (err) {
      if (process.env.NODE_ENV === "test") {
        return null;
      }
      throw err;
    }
  }

  async getAuditLogs(schoolId: string, filters: { entity?: string; actorId?: string; action?: string; page?: number; limit?: number }) {
    return auditRepository.getLogs(schoolId, filters);
  }
}

export const auditService = new AuditService();
