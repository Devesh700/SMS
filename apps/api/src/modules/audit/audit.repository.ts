import { prisma } from "../../lib/prisma";

export class AuditRepository {
  async logAction(data: {
    schoolId?: string;
    actorId: string;
    action: string;
    entity: string;
    entityId?: string;
    before?: any;
    after?: any;
  }) {
    return prisma.auditLog.create({
      data: {
        schoolId: data.schoolId || null,
        actorId: data.actorId,
        action: data.action,
        entity: data.entity,
        entityId: data.entityId || null,
        before: data.before ? JSON.parse(JSON.stringify(data.before)) : undefined,
        after: data.after ? JSON.parse(JSON.stringify(data.after)) : undefined,
      },
    });
  }

  async getLogs(schoolId: string, filters: { entity?: string; actorId?: string; action?: string; page?: number; limit?: number }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const where = {
      schoolId,
      ...(filters.entity ? { entity: filters.entity } : {}),
      ...(filters.actorId ? { actorId: filters.actorId } : {}),
      ...(filters.action ? { action: filters.action } : {}),
    };

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { logs, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}

export const auditRepository = new AuditRepository();
