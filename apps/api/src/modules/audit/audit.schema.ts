import { z } from "zod";

export const queryAuditLogSchema = z.object({
  query: z.object({
    entity: z.string().optional(),
    actorId: z.string().optional(),
    action: z.enum(["CREATE", "UPDATE", "DELETE"]).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
});
