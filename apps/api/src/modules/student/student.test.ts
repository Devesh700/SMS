import { studentService } from "./student.service";
import { studentRepository } from "./student.repository";
import { feeAutomationService } from "../fees/fee-automation.service";
import { StudentStatus } from "@school-erp/shared-types";

jest.mock("./student.repository");
jest.mock("../fees/fee-automation.service");
jest.mock("../audit/audit.service", () => ({
  auditService: { recordAudit: jest.fn().mockResolvedValue(null) },
}));
jest.mock("../../lib/prisma", () => ({
  prisma: {
    classSection: { findFirst: jest.fn().mockResolvedValue(null) },
    academicYear: { findFirst: jest.fn().mockResolvedValue(null) },
  },
}));

describe("StudentService", () => {
  const schoolA = "school-a-id";
  const schoolB = "school-b-id";

  beforeEach(() => {
    jest.clearAllMocks();
    (feeAutomationService.autoPostStudentFees as jest.Mock).mockResolvedValue(undefined);
  });

  it("should auto-generate admission number if not provided", async () => {
    (studentRepository.count as jest.Mock).mockResolvedValue(5);
    (studentRepository.findByAdmissionNo as jest.Mock).mockResolvedValue(null);
    (studentRepository.create as jest.Mock).mockImplementation((schoolId, data) =>
      Promise.resolve({ id: "stud-1", schoolId, ...data, status: StudentStatus.ACTIVE })
    );

    const result = await studentService.createStudent(schoolA, {
      firstName: "John",
      lastName: "Doe",
    });

    const currentYear = new Date().getFullYear();
    expect(studentRepository.create).toHaveBeenCalledWith(
      schoolA,
      expect.objectContaining({ admissionNo: `ADM-${currentYear}-0006` })
    );
    expect(result.admissionNo).toBe(`ADM-${currentYear}-0006`);
  });

  it("should enforce tenant isolation in getStudentById", async () => {
    (studentRepository.findById as jest.Mock).mockResolvedValue(null);

    await expect(studentService.getStudentById(schoolB, "stud-1")).rejects.toThrow("Student not found");
    expect(studentRepository.findById).toHaveBeenCalledWith(schoolB, "stud-1");
  });

  it("should reject edits to immutable admissionNo or enrollmentToken", async () => {
    (studentRepository.findById as jest.Mock).mockResolvedValue({
      id: "stud-1",
      schoolId: schoolA,
      admissionNo: "ADM-2026-0001",
      enrollmentToken: "ENR-2026-ABC123",
    });

    await expect(
      studentService.updateStudent(schoolA, "stud-1", { admissionNo: "ADM-NEW" } as any)
    ).rejects.toThrow(/immutable/i);

    await expect(
      studentService.updateStudent(schoolA, "stud-1", { enrollmentToken: "ENR-NEW" } as any)
    ).rejects.toThrow(/immutable/i);
  });
});
