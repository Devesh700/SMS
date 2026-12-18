import { auditService } from "./audit.service";
import { auditRepository } from "./audit.repository";

describe("AuditService", () => {
  const schoolId = "school-1";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should record mutation audit log entry", async () => {
    const mockLog = {
      id: "audit-1",
      schoolId,
      actorId: "user-admin",
      action: "CREATE",
      entity: "Student",
      entityId: "student-100",
      before: null,
      after: { name: "Alice" },
      createdAt: new Date(),
    };

    jest.spyOn(auditRepository, "logAction").mockResolvedValue(mockLog as any);

    const result = await auditService.recordAudit({
      schoolId,
      actorId: "user-admin",
      action: "CREATE",
      entity: "Student",
      entityId: "student-100",
      after: { name: "Alice" },
    });

    expect(result?.action).toBe("CREATE");
    expect(result?.entity).toBe("Student");
  });
});
