import { attendanceService } from "./attendance.service";
import { attendanceRepository } from "./attendance.repository";
import { AttendanceStatus } from "@school-erp/shared-types";
import { prisma } from "../../lib/prisma";

jest.mock("./attendance.repository");
jest.mock("../audit/audit.service", () => ({
  auditService: { recordAudit: jest.fn().mockResolvedValue(null) },
}));
jest.mock("../../lib/prisma", () => ({
  prisma: {
    student: { findFirst: jest.fn(), findMany: jest.fn() },
    teacher: { findMany: jest.fn() },
  },
}));

describe("AttendanceService", () => {
  const schoolA = "school-a-id";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should calculate attendance percentage correctly", async () => {
    (attendanceRepository.findMany as jest.Mock).mockResolvedValue([
      { id: "att-1", status: AttendanceStatus.PRESENT },
      { id: "att-2", status: AttendanceStatus.PRESENT },
      { id: "att-3", status: AttendanceStatus.ABSENT },
      { id: "att-4", status: AttendanceStatus.LATE },
    ]);

    const summary = await attendanceService.getAttendanceSummary(schoolA);

    // 2 PRESENT + 1 LATE = 3 attended out of 4 total = 75%
    expect(summary.total).toBe(4);
    expect(summary.present).toBe(2);
    expect(summary.absent).toBe(1);
    expect(summary.late).toBe(1);
    expect(summary.attendancePercentage).toBe(75);
  });

  it("should normalize YYYY-MM-DD dates in UTC without negative offset shift", async () => {
    (prisma.student.findFirst as jest.Mock).mockResolvedValue({ id: "stud-1" });
    (attendanceRepository.upsertStudentAttendance as jest.Mock).mockResolvedValue({ id: "att-1" });

    await attendanceService.markSingleAttendance(
      schoolA,
      "stud-1",
      undefined,
      "2026-04-01",
      AttendanceStatus.PRESENT,
      "admin-1"
    );

    expect(attendanceRepository.upsertStudentAttendance).toHaveBeenCalledWith(
      schoolA,
      "stud-1",
      new Date("2026-04-01T00:00:00.000Z"),
      AttendanceStatus.PRESENT,
      "admin-1"
    );
  });

  it("should reject cross-tenant students in bulkMarkStudentAttendance", async () => {
    (prisma.student.findMany as jest.Mock).mockResolvedValue([{ id: "stud-1" }]);

    await expect(
      attendanceService.bulkMarkStudentAttendance(
        schoolA,
        {
          date: "2026-04-01",
          records: [
            { studentId: "stud-1", status: AttendanceStatus.PRESENT },
            { studentId: "foreign-stud-2", status: AttendanceStatus.PRESENT },
          ],
        },
        "admin-1"
      )
    ).rejects.toThrow(/not found/i);
  });
});
