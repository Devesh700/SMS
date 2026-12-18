import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";
import { FeeLedgerType } from "@school-erp/shared-types";

export class FeeAutomationService {
  /**
   * Idempotent automated fee poster for a student enrolled in a class section for an academic year.
   */
  async autoPostStudentFees(
    schoolId: string,
    studentId: string,
    academicYearId: string,
    classSectionId?: string
  ) {
    // 1. Fetch relevant FeeStructures
    const whereCondition: Prisma.FeeStructureWhereInput = {
      schoolId,
      academicYearId,
      ...(classSectionId
        ? { OR: [{ classSectionId }, { classSectionId: null }] }
        : {}),
    };

    const feeStructures = await prisma.feeStructure.findMany({
      where: whereCondition,
      include: { items: true },
    });

    for (const fs of feeStructures) {
      // If feeStructure has items, process each item. Otherwise use top-level feeHead/amount.
      const headsToCharge =
        fs.items.length > 0
          ? fs.items.map((i) => ({ feeHead: i.feeHead, amount: Number(i.amount), term: i.term }))
          : [{ feeHead: fs.feeHead, amount: Number(fs.amount), term: "Annual" }];

      for (const item of headsToCharge) {
        // Check idempotency: charge already posted?
        const existingCharge = await prisma.studentFeeLedger.findFirst({
          where: {
            schoolId,
            studentId,
            academicYearId,
            feeHead: item.feeHead,
            type: FeeLedgerType.CHARGE,
          },
        });

        if (!existingCharge) {
          await prisma.studentFeeLedger.create({
            data: {
              schoolId,
              studentId,
              academicYearId,
              term: item.term || "Annual",
              feeHead: item.feeHead,
              amount: new Prisma.Decimal(item.amount),
              type: FeeLedgerType.CHARGE,
              notes: `Auto-posted charge for ${item.feeHead}`,
            },
          });
        }

        // Check customizable per-student discount
        const discountRule = await prisma.studentFeeDiscount.findFirst({
          where: {
            schoolId,
            studentId,
            academicYearId,
            feeHead: item.feeHead,
          },
        });

        if (discountRule) {
          const existingDiscount = await prisma.studentFeeLedger.findFirst({
            where: {
              schoolId,
              studentId,
              academicYearId,
              feeHead: item.feeHead,
              type: FeeLedgerType.DISCOUNT,
            },
          });

          if (!existingDiscount) {
            let discountAmt = Number(discountRule.value);
            if (discountRule.discountType === "PERCENTAGE") {
              discountAmt = (item.amount * Number(discountRule.value)) / 100;
            }

            await prisma.studentFeeLedger.create({
              data: {
                schoolId,
                studentId,
                academicYearId,
                term: item.term || "Annual",
                feeHead: item.feeHead,
                amount: new Prisma.Decimal(discountAmt),
                type: FeeLedgerType.DISCOUNT,
                notes: `Auto-posted discount: ${discountRule.reason || discountRule.discountType}`,
              },
            });
          }
        }
      }
    }

    // Refresh summary
    await this.recalculateStudentFeeSummary(schoolId, studentId, academicYearId);
  }

  /**
   * Recalculates and upserts StudentFeeSummary materialized record.
   */
  async recalculateStudentFeeSummary(schoolId: string, studentId: string, academicYearId: string) {
    const ledgers = await prisma.studentFeeLedger.findMany({
      where: { schoolId, studentId, academicYearId },
    });

    let totalCharged = 0;
    let totalPaid = 0;
    let totalDiscount = 0;

    for (const entry of ledgers) {
      const amt = Number(entry.amount);
      if (entry.type === FeeLedgerType.CHARGE) {
        totalCharged += amt;
      } else if (entry.type === FeeLedgerType.PAYMENT) {
        totalPaid += amt;
      } else if (entry.type === FeeLedgerType.DISCOUNT || entry.type === FeeLedgerType.WAIVER) {
        totalDiscount += amt;
      }
    }

    const balanceDue = Math.max(0, totalCharged - (totalPaid + totalDiscount));

    return prisma.studentFeeSummary.upsert({
      where: {
        schoolId_studentId_academicYearId: {
          schoolId,
          studentId,
          academicYearId,
        },
      },
      create: {
        schoolId,
        studentId,
        academicYearId,
        totalCharged: new Prisma.Decimal(totalCharged),
        totalPaid: new Prisma.Decimal(totalPaid),
        totalDiscount: new Prisma.Decimal(totalDiscount),
        balanceDue: new Prisma.Decimal(balanceDue),
      },
      update: {
        totalCharged: new Prisma.Decimal(totalCharged),
        totalPaid: new Prisma.Decimal(totalPaid),
        totalDiscount: new Prisma.Decimal(totalDiscount),
        balanceDue: new Prisma.Decimal(balanceDue),
      },
    });
  }
}

export const feeAutomationService = new FeeAutomationService();
