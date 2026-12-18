import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";
import { FeeMode, FeeStatus } from "@school-erp/shared-types";

export class FeesRepository {
  // Fee Heads
  async findFeeHeads(schoolId: string) {
    return prisma.feeHead.findMany({
      where: { schoolId },
      orderBy: { createdAt: "asc" },
    });
  }

  async findFeeHeadById(schoolId: string, id: string) {
    return prisma.feeHead.findFirst({
      where: { id, schoolId },
    });
  }

  async createFeeHead(schoolId: string, data: any) {
    return prisma.feeHead.create({
      data: {
        schoolId,
        ...data,
        gstRate: data.gstRate !== undefined ? new Prisma.Decimal(data.gstRate) : undefined,
        lateFinePerDay: data.lateFinePerDay !== undefined ? new Prisma.Decimal(data.lateFinePerDay) : undefined,
      },
    });
  }

  async updateFeeHead(id: string, data: any) {
    const updateData: any = { ...data };
    if (data.gstRate !== undefined) updateData.gstRate = new Prisma.Decimal(data.gstRate);
    if (data.lateFinePerDay !== undefined) updateData.lateFinePerDay = new Prisma.Decimal(data.lateFinePerDay);
    return prisma.feeHead.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteFeeHead(schoolId: string, id: string) {
    return prisma.feeHead.deleteMany({
      where: { id, schoolId },
    });
  }

  async findFeeStructureById(schoolId: string, id: string) {
    return prisma.feeStructure.findFirst({
      where: { id, schoolId },
      include: { academicYear: true, classSection: true },
    });
  }

  async updateFeeStructure(
    id: string,
    data: { feeHead?: string; amount?: number; academicYearId?: string; classId?: string | null; classSectionId?: string | null }
  ) {
    return prisma.feeStructure.update({
      where: { id },
      data: {
        ...(data.feeHead !== undefined ? { feeHead: data.feeHead } : {}),
        ...(data.amount !== undefined ? { amount: new Prisma.Decimal(data.amount) } : {}),
        ...(data.academicYearId !== undefined ? { academicYearId: data.academicYearId } : {}),
        ...(data.classId !== undefined ? { classId: data.classId } : {}),
        ...(data.classSectionId !== undefined ? { classSectionId: data.classSectionId } : {}),
      },
      include: {
        academicYear: true,
        classSection: true,
      },
    });
  }

  async deleteFeeStructure(schoolId: string, id: string) {
    return prisma.feeStructure.deleteMany({
      where: { id, schoolId },
    });
  }

  // Fee Structure
  async findFeeStructures(schoolId: string, academicYearId?: string, classId?: string, classSectionId?: string) {
    const where: Prisma.FeeStructureWhereInput = {
      schoolId,
      ...(academicYearId ? { academicYearId } : {}),
      ...(classId ? { classId } : {}),
      ...(classSectionId ? { classSectionId } : {}),
    };

    return prisma.feeStructure.findMany({
      where,
      include: {
        academicYear: true,
        classSection: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createFeeStructure(
    schoolId: string,
    data: { feeHead: string; amount: number; academicYearId: string; classId?: string; classSectionId?: string }
  ) {
    return prisma.feeStructure.create({
      data: {
        schoolId,
        feeHead: data.feeHead,
        amount: new Prisma.Decimal(data.amount),
        academicYearId: data.academicYearId,
        classId: data.classId,
        classSectionId: data.classSectionId,
      },
      include: {
        academicYear: true,
        classSection: true,
      },
    });
  }

  // Fee Transactions
  async countTransactions(schoolId: string) {
    return prisma.feeTransaction.count({
      where: { schoolId },
    });
  }

  async findTransactionByReceiptNo(schoolId: string, receiptNo: string) {
    return prisma.feeTransaction.findUnique({
      where: {
        schoolId_receiptNo: {
          schoolId,
          receiptNo,
        },
      },
    });
  }

  async findStudentTransactions(schoolId: string, studentId: string) {
    return prisma.feeTransaction.findMany({
      where: { schoolId, studentId },
      orderBy: { paidAt: "desc" },
    });
  }

  async createFeeTransaction(
    schoolId: string,
    data: {
      studentId: string;
      amount: number;
      mode: FeeMode | string;
      receiptNo: string;
      status: FeeStatus | string;
    }
  ) {
    return prisma.feeTransaction.create({
      data: {
        schoolId,
        studentId: data.studentId,
        amount: new Prisma.Decimal(data.amount),
        mode: data.mode,
        receiptNo: data.receiptNo,
        status: data.status,
      },
      include: {
        student: true,
      },
    });
  }
}

export const feesRepository = new FeesRepository();
