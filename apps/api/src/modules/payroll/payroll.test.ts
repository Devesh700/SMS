import { payrollService } from "./payroll.service";
import { payrollRepository } from "./payroll.repository";
import { teacherRepository } from "../teacher/teacher.repository";
import { PayrollStatus } from "@school-erp/shared-types";

jest.mock("./payroll.repository");
jest.mock("../teacher/teacher.repository");
jest.mock("../audit/audit.service", () => ({
  auditService: { recordAudit: jest.fn().mockResolvedValue(null) },
}));
jest.mock("../../lib/prisma", () => ({
  prisma: {
    attendance: { findMany: jest.fn().mockResolvedValue([]) },
    payroll: { count: jest.fn().mockResolvedValue(0) },
  },
}));

describe("PayrollService", () => {
  const schoolA = "school-a-id";
  const teacher1 = "teacher-1-id";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should calculate net pay correctly (basic + allowances - deductions)", async () => {
    (teacherRepository.findById as jest.Mock).mockResolvedValue({ id: teacher1, firstName: "Jane" });
    (payrollRepository.findUniquePayroll as jest.Mock).mockResolvedValue(null);
    (payrollRepository.create as jest.Mock).mockImplementation((schoolId, data) => Promise.resolve(data));

    const result = await payrollService.createPayroll(schoolA, {
      teacherId: teacher1,
      month: 9,
      year: 2026,
      basic: 3000,
      allowances: { HRA: 500, Transport: 200 },
      deductions: { Tax: 300 },
    });

    // 3000 + 500 + 200 - 300 = 3400
    expect(result.netPay).toBe(3400);
  });

  it("should block reverting a PAID payroll voucher back to DRAFT", async () => {
    (payrollRepository.findById as jest.Mock).mockResolvedValue({
      id: "pay-1",
      schoolId: schoolA,
      status: PayrollStatus.PAID,
      voucherNumber: "PAY-2026-00001",
    });

    await expect(
      payrollService.updatePayrollStatus(schoolA, "pay-1", PayrollStatus.DRAFT)
    ).rejects.toThrow(/already PAID/i);
  });
});
