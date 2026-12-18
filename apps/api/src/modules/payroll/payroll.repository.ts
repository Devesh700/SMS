import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";
import { PayrollStatus } from "@school-erp/shared-types";

export class PayrollRepository {
  async findById(schoolId: string, id: string) {
    return prisma.payroll.findFirst({
      where: { id, schoolId },
      include: {
        teacher: true,
      },
    });
  }

  async findUniquePayroll(schoolId: string, teacherId: string, month: number, year: number) {
    return prisma.payroll.findUnique({
      where: {
        schoolId_teacherId_month_year: {
          schoolId,
          teacherId,
          month,
          year,
        },
      },
      include: {
        teacher: true,
      },
    });
  }

  async findMany(schoolId: string, filter?: { month?: number; year?: number; teacherId?: string }) {
    const where: Prisma.PayrollWhereInput = {
      schoolId,
      ...(filter?.month ? { month: filter.month } : {}),
      ...(filter?.year ? { year: filter.year } : {}),
      ...(filter?.teacherId ? { teacherId: filter.teacherId } : {}),
    };

    return prisma.payroll.findMany({
      where,
      include: {
        teacher: true,
      },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    });
  }

  async create(
    schoolId: string,
    data: {
      teacherId: string;
      month: number;
      year: number;
      voucherNumber?: string;
      totalWorkingDays?: number;
      presentDays?: number;
      paidLeaveDays?: number;
      unpaidAbsentDays?: number;
      basic: number;
      allowances: Record<string, number>;
      grossPay?: number;
      deductions: Record<string, number>;
      unpaidLeaveDeduction?: number;
      taxDeduction?: number;
      pfDeduction?: number;
      netPay: number;
      gstInvoiceNumber?: string;
      gstAmount?: number;
      invoiceDate?: Date;
    }
  ) {
    return prisma.payroll.create({
      data: {
        schoolId,
        teacherId: data.teacherId,
        month: data.month,
        year: data.year,
        voucherNumber: data.voucherNumber,
        totalWorkingDays: data.totalWorkingDays ?? 26,
        presentDays: data.presentDays !== undefined ? new Prisma.Decimal(data.presentDays) : new Prisma.Decimal(26),
        paidLeaveDays: data.paidLeaveDays !== undefined ? new Prisma.Decimal(data.paidLeaveDays) : new Prisma.Decimal(0),
        unpaidAbsentDays: data.unpaidAbsentDays !== undefined ? new Prisma.Decimal(data.unpaidAbsentDays) : new Prisma.Decimal(0),
        basic: new Prisma.Decimal(data.basic),
        allowances: data.allowances,
        grossPay: data.grossPay !== undefined ? new Prisma.Decimal(data.grossPay) : new Prisma.Decimal(data.basic),
        deductions: data.deductions,
        unpaidLeaveDeduction: data.unpaidLeaveDeduction !== undefined ? new Prisma.Decimal(data.unpaidLeaveDeduction) : new Prisma.Decimal(0),
        taxDeduction: data.taxDeduction !== undefined ? new Prisma.Decimal(data.taxDeduction) : new Prisma.Decimal(0),
        pfDeduction: data.pfDeduction !== undefined ? new Prisma.Decimal(data.pfDeduction) : new Prisma.Decimal(0),
        netPay: new Prisma.Decimal(data.netPay),
        gstInvoiceNumber: data.gstInvoiceNumber,
        gstAmount: data.gstAmount !== undefined ? new Prisma.Decimal(data.gstAmount) : undefined,
        invoiceDate: data.invoiceDate || new Date(),
        status: PayrollStatus.PROCESSED,
      },
      include: {
        teacher: true,
      },
    });
  }

  async updateStatus(id: string, status: PayrollStatus) {
    return prisma.payroll.update({
      where: { id },
      data: { status },
      include: {
        teacher: true,
      },
    });
  }
}

export const payrollRepository = new PayrollRepository();
