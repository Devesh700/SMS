import { prisma } from "../../lib/prisma";
import { DashboardOverviewDTO } from "@school-erp/shared-types";

export class DashboardService {
  async getOverview(schoolId: string): Promise<DashboardOverviewDTO> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const endOfToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 1));

    // Parallel aggregations for ultra-fast response
    const [
      totalStudents,
      newStudentsThisMonth,
      activeTeachers,
      todayAttendances,
      feeLedgerPayments,
      monthlyExpenses,
      pendingEnquiries,
      activeBookIssues,
    ] = await Promise.all([
      // Total active students
      prisma.student.count({
        where: { schoolId, status: "ACTIVE" },
      }),
      // Students enrolled this month
      prisma.student.count({
        where: { schoolId, createdAt: { gte: startOfMonth } },
      }),
      // Active teachers
      prisma.teacher.count({
        where: { schoolId },
      }),
      // Today's student attendance
      prisma.attendance.findMany({
        where: {
          schoolId,
          studentId: { not: null },
          date: {
            gte: startOfToday,
            lt: endOfToday,
          },
        },
        select: { status: true },
      }),
      // Fee collections this month (from StudentFeeLedger PAYMENT entries)
      prisma.studentFeeLedger.aggregate({
        where: {
          schoolId,
          type: "PAYMENT",
          entryDate: { gte: startOfMonth },
        },
        _sum: { amount: true },
      }),
      // Approved expenses this month
      prisma.expense.aggregate({
        where: {
          schoolId,
          status: "APPROVED",
          incurredAt: { gte: startOfMonth },
        },
        _sum: { amount: true },
      }),
      // Pending admission enquiry leads
      prisma.enquiry.count({
        where: { schoolId, status: "NEW" },
      }),
      // Active library book loans
      prisma.bookIssue.count({
        where: { schoolId, returnedAt: null },
      }),
    ]);

    // Calculate attendance percentage
    const totalMarked = todayAttendances.length;
    let presentCount = 0;
    let absentCount = 0;

    for (const att of todayAttendances) {
      if (att.status === "PRESENT" || att.status === "LATE") {
        presentCount++;
      } else if (att.status === "HALF_DAY") {
        presentCount += 0.5;
      } else {
        absentCount++;
      }
    }

    const attendancePct = totalMarked > 0 ? Math.round((presentCount / totalMarked) * 1000) / 10 : 0;

    return {
      totalStudents,
      newStudentsThisMonth,
      activeTeachers,
      todayAttendance: {
        totalMarked,
        presentCount: Math.round(presentCount),
        absentCount: Math.round(absentCount),
        percentage: attendancePct,
        isMarkedToday: totalMarked > 0,
      },
      monthFeeCollected: Number(feeLedgerPayments._sum.amount || 0),
      monthExpenses: Number(monthlyExpenses._sum.amount || 0),
      pendingEnquiries,
      activeBookIssues,
    };
  }
}

export const dashboardService = new DashboardService();
