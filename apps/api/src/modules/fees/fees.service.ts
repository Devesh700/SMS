import { feesRepository } from "./fees.repository";
import { studentRepository } from "../student/student.repository";
import { feeAutomationService } from "./fee-automation.service";
import { auditService } from "../audit/audit.service";
import {
  CollectFeeDTO,
  CreateFeeStructureDTO,
  FeeStatus,
  FeeMode,
  FeeLedgerType,
  CreateStudentFeeDiscountDTO,
  CreateReceiptDTO,
} from "@school-erp/shared-types";
import { NotFoundError, ConflictError, ValidationError } from "../../middleware/errors";
import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";

export class FeesService {
  async getFeeHeads(schoolId: string) {
    return feesRepository.findFeeHeads(schoolId);
  }

  async createFeeHead(schoolId: string, dto: any, actorId: string = "SYSTEM") {
    const existing = await prisma.feeHead.findUnique({
      where: {
        schoolId_code: {
          schoolId,
          code: dto.code,
        },
      },
    });
    if (existing) {
      throw new ConflictError(`Fee head with code '${dto.code}' already exists`);
    }
    const created = await feesRepository.createFeeHead(schoolId, dto);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "FeeHead",
      entityId: created.id,
      after: { name: created.name, code: created.code },
    });
    return created;
  }

  async updateFeeHead(schoolId: string, id: string, dto: any, actorId: string = "SYSTEM") {
    if (dto.code !== undefined) {
      throw new ValidationError("Fee head code is immutable and cannot be changed");
    }
    const existing = await feesRepository.findFeeHeadById(schoolId, id);
    if (!existing) throw new NotFoundError("Fee head not found");

    const { code: _code, ...safeDto } = dto;
    const updated = await feesRepository.updateFeeHead(id, safeDto);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "FeeHead",
      entityId: id,
      before: { name: existing.name, isActive: existing.isActive },
      after: safeDto,
    });
    return updated;
  }

  async deleteFeeHead(schoolId: string, id: string, actorId: string = "SYSTEM") {
    const existing = await feesRepository.findFeeHeadById(schoolId, id);
    if (!existing) throw new NotFoundError("Fee head not found");
    const res = await feesRepository.deleteFeeHead(schoolId, id);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "DELETE",
      entity: "FeeHead",
      entityId: id,
      before: { name: existing.name, code: existing.code },
    });
    return res;
  }

  async getFeeStructures(schoolId: string, academicYearId?: string, classId?: string, classSectionId?: string) {
    return feesRepository.findFeeStructures(schoolId, academicYearId, classId, classSectionId);
  }

  private async verifyStructureRefs(schoolId: string, academicYearId?: string, classSectionId?: string | null) {
    if (academicYearId) {
      const ay = await prisma.academicYear.findFirst({
        where: { id: academicYearId, schoolId },
        select: { id: true },
      });
      if (!ay) throw new NotFoundError("Academic year not found in this school");
    }
    if (classSectionId) {
      const cs = await prisma.classSection.findFirst({
        where: { id: classSectionId, schoolId },
        select: { id: true },
      });
      if (!cs) throw new NotFoundError("Class section not found in this school");
    }
  }

  async createFeeStructure(schoolId: string, dto: CreateFeeStructureDTO, actorId: string = "SYSTEM") {
    await this.verifyStructureRefs(schoolId, dto.academicYearId, dto.classSectionId);
    const structure = await feesRepository.createFeeStructure(schoolId, dto);

    // If sub-items provided, create FeeStructureItem rows
    if (dto.items && dto.items.length > 0) {
      for (const item of dto.items) {
        await prisma.feeStructureItem.create({
          data: {
            schoolId,
            feeStructureId: structure.id,
            feeHead: item.feeHead,
            amount: new Prisma.Decimal(item.amount),
            term: item.term,
            dueDate: item.dueDate ? new Date(item.dueDate) : null,
            taxable: item.taxable ?? false,
            gstRate: item.gstRate ? new Prisma.Decimal(item.gstRate) : null,
          },
        });
      }
    }

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "FeeStructure",
      entityId: structure.id,
      after: { feeHead: dto.feeHead, amount: dto.amount, classId: dto.classId },
    });

    return structure;
  }

  async updateFeeStructure(
    schoolId: string,
    id: string,
    dto: { feeHead?: string; amount?: number; academicYearId?: string; classId?: string | null; classSectionId?: string | null },
    actorId: string = "SYSTEM"
  ) {
    const existing = await feesRepository.findFeeStructureById(schoolId, id);
    if (!existing) throw new NotFoundError("Fee structure not found");

    await this.verifyStructureRefs(schoolId, dto.academicYearId, dto.classSectionId);

    const updated = await feesRepository.updateFeeStructure(id, dto);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "FeeStructure",
      entityId: id,
      before: { feeHead: existing.feeHead, amount: Number(existing.amount), classId: existing.classId },
      after: dto,
    });
    return updated;
  }

  async deleteFeeStructure(schoolId: string, id: string, actorId: string = "SYSTEM") {
    const existing = await feesRepository.findFeeStructureById(schoolId, id);
    if (!existing) throw new NotFoundError("Fee structure not found");

    const res = await feesRepository.deleteFeeStructure(schoolId, id);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "DELETE",
      entity: "FeeStructure",
      entityId: id,
      before: { feeHead: existing.feeHead, amount: Number(existing.amount) },
    });
    return res;
  }

  async getStudentDiscounts(schoolId: string, studentId: string) {
    const student = await studentRepository.findById(schoolId, studentId);
    if (!student) throw new NotFoundError("Student not found");
    return prisma.studentFeeDiscount.findMany({
      where: { schoolId, studentId },
      orderBy: { createdAt: "desc" },
    });
  }

  async createStudentDiscount(schoolId: string, dto: CreateStudentFeeDiscountDTO, actorId: string = "SYSTEM") {
    const student = await studentRepository.findById(schoolId, dto.studentId);
    if (!student) throw new NotFoundError("Student not found");

    let academicYearId = dto.academicYearId;
    if (!academicYearId) {
      const currentYear =
        (await prisma.academicYear.findFirst({ where: { schoolId, isCurrent: true } })) ||
        (await prisma.academicYear.findFirst({ where: { schoolId }, orderBy: { createdAt: "desc" } }));
      if (!currentYear) throw new ValidationError("Please configure an Academic Year first");
      academicYearId = currentYear.id;
    }

    const discount = await prisma.studentFeeDiscount.create({
      data: {
        schoolId,
        studentId: dto.studentId,
        academicYearId,
        feeHead: dto.feeHead,
        discountType: dto.discountType,
        value: new Prisma.Decimal(dto.value),
        reason: dto.reason,
        approvedBy: dto.approvedBy || actorId,
      },
    });

    // Post a ledger DISCOUNT entry immediately when charges are already posted (or for standalone FIXED waivers)
    const existingCharges = await prisma.studentFeeLedger.findMany({
      where: { schoolId, studentId: dto.studentId, academicYearId, type: FeeLedgerType.CHARGE },
    });

    if (existingCharges.length > 0 || dto.discountType === "FLAT") {
      let discountAmount = Number(dto.value);
      if (dto.discountType === "PERCENTAGE") {
        const matchingHeadCharges = existingCharges.filter(
          (c) => c.feeHead.toLowerCase() === dto.feeHead.toLowerCase()
        );
        const baseAmount = (matchingHeadCharges.length > 0 ? matchingHeadCharges : existingCharges).reduce(
          (sum, c) => sum + Number(c.amount),
          0
        );
        discountAmount = Math.round(((baseAmount * Number(dto.value)) / 100) * 100) / 100;
      }

      if (discountAmount > 0) {
        await studentRepository.createFeeLedgerEntry(schoolId, {
          studentId: dto.studentId,
          academicYearId,
          term: "Annual",
          feeHead: dto.feeHead,
          amount: discountAmount,
          type: FeeLedgerType.DISCOUNT,
          notes: dto.reason || `${dto.discountType} discount (${dto.value})`,
        });
      }
    }

    await feeAutomationService.recalculateStudentFeeSummary(schoolId, dto.studentId, academicYearId);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "StudentFeeDiscount",
      entityId: discount.id,
      after: { studentId: dto.studentId, feeHead: dto.feeHead, discountType: dto.discountType, value: dto.value },
    });

    return discount;
  }

  async getStudentReceipts(schoolId: string, studentId: string) {
    const student = await studentRepository.findById(schoolId, studentId);
    if (!student) throw new NotFoundError("Student not found");
    return prisma.receipt.findMany({
      where: { schoolId, studentId },
      orderBy: { issuedAt: "desc" },
    });
  }

  async cancelReceipt(schoolId: string, receiptId: string, cancelledReason: string, actorId: string = "SYSTEM") {
    const receipt = await prisma.receipt.findFirst({ where: { id: receiptId, schoolId } });
    if (!receipt) throw new NotFoundError("Receipt not found");
    if (receipt.status === "CANCELLED") {
      throw new ValidationError("Receipt is already cancelled");
    }

    const updated = await prisma.receipt.update({
      where: { id: receiptId },
      data: {
        status: "CANCELLED",
        cancelledReason,
      },
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Receipt",
      entityId: receiptId,
      before: { invoiceNumber: receipt.invoiceNumber, status: receipt.status },
      after: { status: "CANCELLED", cancelledReason },
    });

    return updated;
  }

  async getStudentDuesSummary(schoolId: string, studentId: string) {
    const student = await studentRepository.findById(schoolId, studentId);
    if (!student) {
      throw new NotFoundError("Student not found");
    }

    const structures = await feesRepository.findFeeStructures(schoolId, undefined, student.classId || undefined);
    const transactions = await feesRepository.findStudentTransactions(schoolId, studentId);
    const ledgers = await studentRepository.getFeeLedgers(schoolId, studentId);

    // Try live summary first if available
    let summary = await prisma.studentFeeSummary.findFirst({
      where: { schoolId, studentId },
    });

    let totalStructureAmount = 0;
    let totalPaidAmount = 0;
    let discountsWaivers = 0;

    if (ledgers && ledgers.length > 0) {
      ledgers.forEach((entry) => {
        const amt = Number(entry.amount);
        if (entry.type === "CHARGE") {
          totalStructureAmount += amt;
        } else if (entry.type === "PAYMENT") {
          totalPaidAmount += amt;
        } else if (entry.type === "DISCOUNT" || entry.type === "WAIVER") {
          discountsWaivers += amt;
        }
      });
    } else {
      totalStructureAmount = structures.reduce((sum, s) => sum + Number(s.amount), 0);
      totalPaidAmount = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
    }

    const balanceDue = Math.max(0, totalStructureAmount - (totalPaidAmount + discountsWaivers));

    let status = FeeStatus.PENDING;
    if (balanceDue === 0 && totalStructureAmount > 0) {
      status = FeeStatus.PAID;
    } else if (totalPaidAmount > 0 || discountsWaivers > 0) {
      status = FeeStatus.PARTIAL;
    }

    return {
      student,
      totalStructureAmount,
      totalPaidAmount,
      discountsWaivers,
      balanceDue,
      status,
      structures,
      transactions,
      ledgers,
      summary,
    };
  }

  async collectFee(schoolId: string, dto: CollectFeeDTO, actorId: string = "SYSTEM") {
    const student = await studentRepository.findById(schoolId, dto.studentId);
    if (!student) {
      throw new NotFoundError("Student not found");
    }

    let currentYear = await prisma.academicYear.findFirst({
      where: { schoolId, isCurrent: true },
    });
    if (!currentYear) {
      currentYear = await prisma.academicYear.findFirst({ where: { schoolId } });
    }

    // Auto generate receipt number
    const count = await feesRepository.countTransactions(schoolId);
    const receiptNo = `REC-${(count + 1).toString().padStart(5, "0")}`;

    const existingReceipt = await feesRepository.findTransactionByReceiptNo(schoolId, receiptNo);
    if (existingReceipt) {
      throw new ConflictError(`Receipt number '${receiptNo}' collision detected`);
    }

    const transaction = await feesRepository.createFeeTransaction(schoolId, {
      studentId: dto.studentId,
      amount: dto.amount,
      mode: dto.mode as FeeMode,
      receiptNo,
      status: FeeStatus.PAID,
    });

    let ledgerEntryId: string | null = null;
    // Create corresponding append-only FeeLedger PAYMENT entry
    if (currentYear) {
      const ledgerEntry = await studentRepository.createFeeLedgerEntry(schoolId, {
        studentId: dto.studentId,
        academicYearId: currentYear.id,
        term: "Annual",
        feeHead: dto.feeHead || "Fee Collection Payment",
        amount: dto.amount,
        type: FeeLedgerType.PAYMENT,
        receiptNo,
        notes: `Payment collected via ${dto.mode}`,
      });
      ledgerEntryId = ledgerEntry.id;
    }

    // Resolve taxability from FeeHead catalog if matching feeHead exists
    const feeHeadName = dto.feeHead || "Tuition Fee";
    const matchedHead = await prisma.feeHead.findFirst({
      where: { schoolId, name: feeHeadName },
    });

    // Generate GST-compliant Receipt snapshot
    const receipt = await this.generateGSTReceipt(schoolId, {
      studentId: dto.studentId,
      academicYearId: currentYear?.id,
      mode: dto.mode,
      lineItems: [
        {
          feeHead: feeHeadName,
          amount: dto.amount,
          taxable: matchedHead?.taxable ?? false,
          gstRate: matchedHead?.gstRate ? Number(matchedHead.gstRate) : 0,
        },
      ],
      ledgerEntryId,
    });

    if (currentYear) {
      await feeAutomationService.recalculateStudentFeeSummary(
        schoolId,
        dto.studentId,
        currentYear.id
      );
    }

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "FeePayment",
      entityId: transaction.id,
      after: { studentId: dto.studentId, amount: dto.amount, mode: dto.mode, receiptNo },
    });

    const duesSummary = await this.getStudentDuesSummary(schoolId, dto.studentId);

    return {
      transaction,
      receiptNo,
      receipt,
      balanceDue: duesSummary.balanceDue,
      duesStatus: duesSummary.status,
    };
  }

  async generateGSTReceipt(
    schoolId: string,
    params: {
      studentId: string;
      academicYearId?: string;
      mode: string;
      lineItems: Array<{ feeHead: string; amount: number; taxable?: boolean; gstRate?: number }>;
      ledgerEntryId?: string | null;
    }
  ) {
    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    const isGstRegistered = school?.gstRegistered ?? false;

    // Generate sequential invoice number: INV-YYYY-XXXXX
    const yearStr = new Date().getFullYear();
    const countReceipts = await prisma.receipt.count({ where: { schoolId } });
    const invoiceNumber = `INV-${yearStr}-${(countReceipts + 1).toString().padStart(5, "0")}`;

    let subtotal = 0;
    let totalTax = 0;

    const computedLineItems = params.lineItems.map((item) => {
      const itemAmt = Number(item.amount);
      subtotal += itemAmt;

      let cgst = 0;
      let sgst = 0;
      let igst = 0;
      let itemTax = 0;

      if (isGstRegistered && item.taxable && item.gstRate) {
        const rate = Number(item.gstRate);
        itemTax = (itemAmt * rate) / 100;
        cgst = itemTax / 2;
        sgst = itemTax / 2;
      }

      totalTax += itemTax;

      return {
        feeHead: item.feeHead,
        amount: itemAmt,
        taxable: isGstRegistered ? (item.taxable ?? false) : false,
        gstRate: isGstRegistered ? (item.gstRate ?? 0) : 0,
        cgst,
        sgst,
        igst,
        total: itemAmt + itemTax,
      };
    });

    const grandTotal = subtotal + totalTax;

    return prisma.receipt.create({
      data: {
        schoolId,
        invoiceNumber,
        studentId: params.studentId,
        academicYearId: params.academicYearId,
        lineItems: computedLineItems as any,
        subtotal: new Prisma.Decimal(subtotal),
        totalTax: new Prisma.Decimal(totalTax),
        grandTotal: new Prisma.Decimal(grandTotal),
        mode: params.mode,
        status: "ISSUED",
        feeLedgerIds: params.ledgerEntryId ? [params.ledgerEntryId] : [],
      },
    });
  }
}

export const feesService = new FeesService();
