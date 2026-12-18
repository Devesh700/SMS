import { teacherService } from "./teacher.service";
import { teacherRepository } from "./teacher.repository";

jest.mock("./teacher.repository");
jest.mock("../audit/audit.service", () => ({
  auditService: { recordAudit: jest.fn().mockResolvedValue(null) },
}));
jest.mock("../../lib/prisma", () => ({
  prisma: {
    classSubjectMapping: { findMany: jest.fn().mockResolvedValue([]) },
  },
}));

describe("TeacherService", () => {
  const schoolA = "school-a-id";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should create teacher profile without account if createAccount is false", async () => {
    (teacherRepository.count as jest.Mock).mockResolvedValue(0);
    (teacherRepository.create as jest.Mock).mockResolvedValue({
      id: "teach-1",
      schoolId: schoolA,
      firstName: "Jane",
      lastName: "Smith",
    });

    const result = await teacherService.createTeacher(schoolA, {
      firstName: "Jane",
      lastName: "Smith",
      qualification: "M.Sc. Mathematics",
    });

    expect(teacherRepository.create).toHaveBeenCalledWith(
      schoolA,
      expect.objectContaining({
        firstName: "Jane",
        lastName: "Smith",
        userId: undefined,
      })
    );
    expect(result.id).toBe("teach-1");
  });

  it("should reject edits to immutable employeeId", async () => {
    (teacherRepository.findById as jest.Mock).mockResolvedValue({
      id: "teach-1",
      schoolId: schoolA,
      employeeId: "EMP-2026-001",
    });

    await expect(
      teacherService.updateTeacher(schoolA, "teach-1", { employeeId: "EMP-NEW" } as any)
    ).rejects.toThrow(/immutable/i);
  });
});
