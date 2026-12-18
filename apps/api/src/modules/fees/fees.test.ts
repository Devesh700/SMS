import { feesService } from "./fees.service";
import { feesRepository } from "./fees.repository";
import { studentRepository } from "../student/student.repository";
import { FeeMode, FeeStatus } from "@school-erp/shared-types";

jest.mock("./fees.repository");
jest.mock("../student/student.repository");
jest.mock("../audit/audit.service", () => ({
  auditService: { recordAudit: jest.fn().mockResolvedValue(null) },
}));
jest.mock("../../lib/prisma", () => ({
  prisma: {
    studentFeeSummary: { findFirst: jest.fn().mockResolvedValue(null) },
    receipt: { findFirst: jest.fn().mockResolvedValue(null) },
  },
}));

describe("FeesService", () => {
  const schoolA = "school-a-id";
  const student1 = "student-1-id";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should calculate balance due correctly as total structures minus total payments", async () => {
    (studentRepository.findById as jest.Mock).mockResolvedValue({ id: student1, classId: "class-1" });
    (feesRepository.findFeeStructures as jest.Mock).mockResolvedValue([
      { id: "fs-1", feeHead: "Tuition Fee", amount: 1000 },
      { id: "fs-2", feeHead: "Exam Fee", amount: 200 },
    ]);
    (feesRepository.findStudentTransactions as jest.Mock).mockResolvedValue([
      { id: "ft-1", amount: 500, status: FeeStatus.PAID },
    ]);
    (studentRepository.getFeeLedgers as jest.Mock).mockResolvedValue([]);

    const summary = await feesService.getStudentDuesSummary(schoolA, student1);

    expect(summary.totalStructureAmount).toBe(1200);
    expect(summary.totalPaidAmount).toBe(500);
    expect(summary.balanceDue).toBe(700);
    expect(summary.status).toBe(FeeStatus.PARTIAL);
  });

  it("should reject edits to immutable FeeHead code", async () => {
    (feesRepository.findFeeHeadById as jest.Mock).mockResolvedValue({
      id: "fh-1",
      schoolId: schoolA,
      name: "Tuition Fee",
      code: "TUI",
    });

    await expect(
      feesService.updateFeeHead(schoolA, "fh-1", { name: "Annual Tuition", code: "NEW-CODE" } as any)
    ).rejects.toThrow(/immutable/i);
  });
});
