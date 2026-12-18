import { payrollRepository } from "./payroll.repository";
import { teacherRepository } from "../teacher/teacher.repository";
import { auditService } from "../audit/audit.service";
import { CreatePayrollDTO, PayrollStatus } from "@school-erp/shared-types";
import { NotFoundError, ConflictError, ValidationError } from "../../middleware/errors";
import { prisma } from "../../lib/prisma";

export class PayrollService {
  async getPayrolls(schoolId: string, filter?: { month?: number; year?: number; teacherId?: string }) {
    return payrollRepository.findMany(schoolId, filter);
  }

  async getPayrollById(schoolId: string, id: string) {
    const payroll = await payrollRepository.findById(schoolId, id);
    if (!payroll) {
      throw new NotFoundError("Payroll record not found");
    }
    return payroll;
  }

  async createPayroll(schoolId: string, dto: CreatePayrollDTO, actorId: string = "SYSTEM") {
    const teacher = await teacherRepository.findById(schoolId, dto.teacherId);
    if (!teacher) {
      throw new NotFoundError("Teacher record not found");
    }

    const existing = await payrollRepository.findUniquePayroll(schoolId, dto.teacherId, dto.month, dto.year);
    if (existing) {
      throw new ConflictError(
        `Payroll record already exists for ${teacher.firstName} ${teacher.lastName} for ${dto.month}/${dto.year}`
      );
    }

    const attendanceStats = await this.computeAttendanceForTeacher(schoolId, dto.teacherId, dto.month, dto.year);

    const allowances = { ...(dto.allowances || {}) };
    const deductions = { ...(dto.deductions || {}) };

    const totalAllowances = Object.values(allowances).reduce((sum, val) => sum + (Number(val) || 0), 0);
    const grossPay = dto.basic + totalAllowances;
    const perDayRate = grossPay / attendanceStats.totalWorkingDays;
    const unpaidLeaveDeduction = Math.round(attendanceStats.unpaidAbsentDays * perDayRate);

    if (unpaidLeaveDeduction > 0) {
      deductions["Loss of Pay (Unpaid Leave)"] = unpaidLeaveDeduction;
    }

    const taxDeduction = Number(deductions["Tax"] || deductions["TDS"] || 0);
    const pfDeduction = Number(deductions["PF"] || deductions["Provident Fund"] || 0);
    const totalDeductions = Object.values(deductions).reduce((sum, val) => sum + (Number(val) || 0), 0);
    const netPay = Math.max(0, grossPay - totalDeductions);

    const count = await prisma.payroll.count({ where: { schoolId } });
    const { voucherNumber, gstInvoiceNumber } = this.generateVoucherAndGst(dto.year, count + 1);

    const created = await payrollRepository.create(schoolId, {
      teacherId: dto.teacherId,
      month: dto.month,
      year: dto.year,
      voucherNumber,
      totalWorkingDays: attendanceStats.totalWorkingDays,
      presentDays: attendanceStats.presentDays,
      paidLeaveDays: attendanceStats.paidLeaveDays,
      unpaidAbsentDays: attendanceStats.unpaidAbsentDays,
      basic: dto.basic,
      allowances,
      grossPay,
      deductions,
      unpaidLeaveDeduction,
      taxDeduction,
      pfDeduction,
      netPay,
      gstInvoiceNumber,
      gstAmount: 0,
      invoiceDate: new Date(),
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Payroll",
      entityId: created.id,
      after: { teacherId: dto.teacherId, month: dto.month, year: dto.year, voucherNumber, netPay },
    });

    return created;
  }

  async updatePayrollStatus(schoolId: string, id: string, status: PayrollStatus, actorId: string = "SYSTEM") {
    const existing = await payrollRepository.findById(schoolId, id);
    if (!existing) throw new NotFoundError("Payroll record not found");

    if (existing.status === PayrollStatus.PAID && status !== PayrollStatus.PAID) {
      throw new ValidationError("Cannot change status of a payroll voucher that is already PAID");
    }

    const updated = await payrollRepository.updateStatus(id, status);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Payroll",
      entityId: id,
      before: { status: existing.status, voucherNumber: existing.voucherNumber },
      after: { status },
    });

    return updated;
  }

  private async computeAttendanceForTeacher(schoolId: string, teacherId: string, month: number, year: number) {
    const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59));

    const records = await prisma.attendance.findMany({
      where: {
        schoolId,
        teacherId,
        date: { gte: startOfMonth, lte: endOfMonth },
      },
    });

    const totalWorkingDays = 26;
    let presentDays = 0;
    let paidLeaveDays = 0;
    let unpaidAbsentDays = 0;

    if (records.length === 0) {
      presentDays = 26;
    } else {
      for (const r of records) {
        if (r.status === "PRESENT" || r.status === "LATE") {
          presentDays += 1;
        } else if (r.status === "HALF_DAY") {
          presentDays += 0.5;
          unpaidAbsentDays += 0.5;
        } else if (r.status === "LEAVE") {
          if (r.leaveType === "UNPAID_LEAVE") {
            unpaidAbsentDays += 1;
          } else {
            paidLeaveDays += 1;
          }
        } else if (r.status === "ABSENT") {
          unpaidAbsentDays += 1;
        }
      }
      const accounted = presentDays + paidLeaveDays + unpaidAbsentDays;
      if (accounted < totalWorkingDays) {
        presentDays += (totalWorkingDays - accounted);
      }
    }

    return {
      totalWorkingDays,
      presentDays: Math.min(totalWorkingDays, presentDays),
      paidLeaveDays,
      unpaidAbsentDays,
    };
  }

  private generateVoucherAndGst(year: number, seqIndex: number) {
    return {
      voucherNumber: `PAY-${year}-${String(seqIndex).padStart(5, "0")}`,
      gstInvoiceNumber: `SLR-INV-${year}-${String(seqIndex).padStart(5, "0")}`,
    };
  }

  async runBatchPayroll(schoolId: string, month: number, year: number, actorId: string = "SYSTEM") {
    const teachers = await teacherRepository.findMany(schoolId, { page: 1, limit: 1000 });
    const results = [];

    // Target date for historical salary structure lookup
    const targetDate = new Date(year, month - 1, 28);
    const existingCount = await prisma.payroll.count({ where: { schoolId } });

    for (let i = 0; i < teachers.length; i++) {
      const t = teachers[i];
      const existing = await payrollRepository.findUniquePayroll(schoolId, t.id, month, year);
      if (!existing) {
        // Query effective-dated salary history
        const salaryHistory = await teacherRepository.getSalaryHistory(schoolId, t.id);
        const activeRevision = salaryHistory.find((s) => new Date(s.effectiveFrom) <= targetDate) || salaryHistory[0];

        const basic = activeRevision ? Number(activeRevision.basic) : 35000;
        const allowances = { ...((activeRevision?.allowances as Record<string, number>) || { HRA: 5000, Transport: 2000 }) };
        const deductions = { ...((activeRevision?.deductions as Record<string, number>) || { Tax: 1500, PF: 1800 }) };

        const attendanceStats = await this.computeAttendanceForTeacher(schoolId, t.id, month, year);
        const totalAllowances = Object.values(allowances).reduce((sum, val) => sum + (Number(val) || 0), 0);
        const grossPay = basic + totalAllowances;
        const perDayRate = grossPay / attendanceStats.totalWorkingDays;
        const unpaidLeaveDeduction = Math.round(attendanceStats.unpaidAbsentDays * perDayRate);

        if (unpaidLeaveDeduction > 0) {
          deductions["Loss of Pay (Unpaid Leave)"] = unpaidLeaveDeduction;
        }

        const taxDeduction = Number(deductions["Tax"] || deductions["TDS"] || 0);
        const pfDeduction = Number(deductions["PF"] || deductions["Provident Fund"] || 0);
        const totalDeductions = Object.values(deductions).reduce((sum, val) => sum + (Number(val) || 0), 0);
        const netPay = Math.max(0, grossPay - totalDeductions);

        const { voucherNumber, gstInvoiceNumber } = this.generateVoucherAndGst(year, existingCount + results.length + 1);

        const record = await payrollRepository.create(schoolId, {
          teacherId: t.id,
          month,
          year,
          voucherNumber,
          totalWorkingDays: attendanceStats.totalWorkingDays,
          presentDays: attendanceStats.presentDays,
          paidLeaveDays: attendanceStats.paidLeaveDays,
          unpaidAbsentDays: attendanceStats.unpaidAbsentDays,
          basic,
          allowances,
          grossPay,
          deductions,
          unpaidLeaveDeduction,
          taxDeduction,
          pfDeduction,
          netPay,
          gstInvoiceNumber,
          gstAmount: 0,
          invoiceDate: new Date(),
        });
        results.push(record);
      }
    }

    if (results.length > 0) {
      await auditService.recordAudit({
        schoolId,
        actorId,
        action: "CREATE",
        entity: "PayrollBatch",
        after: { month, year, processedCount: results.length },
      });
    }

    return {
      processedCount: results.length,
      records: results,
    };
  }
}

export const payrollService = new PayrollService();
