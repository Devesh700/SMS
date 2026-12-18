import { feesService } from "./fees.service";
import { feeAutomationService } from "./fee-automation.service";
import { examinationService } from "../examination/examination.service";
import { prisma } from "../../lib/prisma";

describe("Fee Automation, GST Receipts, and Academic Summaries", () => {
  let schoolId: string;
  let academicYearId: string;
  let classSectionId: string;
  let studentId: string;

  beforeAll(async () => {
    // Setup test school
    const school = await prisma.school.create({
      data: {
        name: "Automation Test School",
        code: `ATS-${Date.now()}`,
        gstRegistered: true,
        gstin: "22AAAAA0000A1Z5",
      },
    });
    schoolId = school.id;

    const ay = await prisma.academicYear.create({
      data: {
        schoolId,
        label: "2026-2027",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2027-03-31"),
        isCurrent: true,
      },
    });
    academicYearId = ay.id;

    const cs = await prisma.classSection.create({
      data: {
        schoolId,
        className: "Grade 10",
        section: "A",
        academicYearId,
      },
    });
    classSectionId = cs.id;

    const student = await prisma.student.create({
      data: {
        schoolId,
        admissionNo: `ADM-AUTO-${Date.now()}`,
        firstName: "Test",
        lastName: "Student",
        classSectionId,
        joiningAcademicYearId: academicYearId,
        joiningClassSectionId: classSectionId,
      },
    });
    studentId = student.id;
  });

  afterAll(async () => {
    await prisma.school.delete({ where: { id: schoolId } });
  });

  it("should create fee structure with items and auto-post charges minus discount", async () => {
    // 1. Create fee structure with sub-items
    const fs = await feesService.createFeeStructure(schoolId, {
      feeHead: "Composite Tuition",
      amount: 5000,
      classSectionId,
      academicYearId,
      items: [
        { feeHead: "Tuition Fee", amount: 4000, term: "Term 1", taxable: false },
        { feeHead: "Lab & Tech Fee", amount: 1000, term: "Term 1", taxable: true, gstRate: 18 },
      ],
    });

    expect(fs).toBeDefined();

    // 2. Create custom student discount: 10% off Tuition Fee
    await feesService.createStudentDiscount(schoolId, {
      studentId,
      academicYearId,
      feeHead: "Tuition Fee",
      discountType: "PERCENTAGE",
      value: 10,
      reason: "Merit Scholarship",
    });

    // 3. Auto post fees
    await feeAutomationService.autoPostStudentFees(schoolId, studentId, academicYearId, classSectionId);

    // 4. Verify ledgers
    const ledgers = await prisma.studentFeeLedger.findMany({ where: { schoolId, studentId } });
    const charges = ledgers.filter((l) => l.type === "CHARGE");
    const discounts = ledgers.filter((l) => l.type === "DISCOUNT");

    expect(charges.length).toBeGreaterThanOrEqual(2);
    expect(discounts.some((d) => d.feeHead === "Tuition Fee" && Number(d.amount) === 400)).toBe(true);

    // 5. Verify StudentFeeSummary
    const summary = await prisma.studentFeeSummary.findUnique({
      where: { schoolId_studentId_academicYearId: { schoolId, studentId, academicYearId } },
    });

    expect(summary).toBeDefined();
    expect(Number(summary?.totalDiscount)).toBe(400);
  });

  it("should issue GST-compliant receipt with CGST and SGST splits for registered school", async () => {
    const receipt = await feesService.generateGSTReceipt(schoolId, {
      studentId,
      academicYearId,
      mode: "ONLINE",
      lineItems: [
        { feeHead: "Tuition Fee", amount: 3600, taxable: false, gstRate: 0 },
        { feeHead: "Lab & Tech Fee", amount: 1000, taxable: true, gstRate: 18 },
      ],
    });

    expect(receipt.invoiceNumber).toMatch(/^INV-\d{4}-\d{5}$/);
    expect(Number(receipt.subtotal)).toBe(4600);
    expect(Number(receipt.totalTax)).toBe(180); // 18% of 1000 = 180
    expect(Number(receipt.grandTotal)).toBe(4780);

    const items = receipt.lineItems as any[];
    expect(items[1].cgst).toBe(90);
    expect(items[1].sgst).toBe(90);
  });

  it("should generate immutable snapshot ReportCard", async () => {
    const subject = await prisma.subject.create({
      data: { schoolId, name: "Mathematics", code: "MATH10" },
    });

    const exam = await examinationService.createExam(schoolId, {
      name: "Mid-Term Exam",
      academicYearId,
      term: "Term 1",
      examType: "MID_TERM",
      weightage: 30,
    });

    await examinationService.enterMarks(schoolId, {
      examId: exam.id,
      studentId,
      subjectId: subject.id,
      marksObtained: 95,
      maxMarks: 100,
    });

    const reportCard = await examinationService.generateReportCard(schoolId, {
      studentId,
      academicYearId,
      term: "Term 1",
      generatedBy: "Principal Admin",
      remarks: "Excellent performance",
    });

    expect(reportCard).toBeDefined();
    expect(Number(reportCard.totalMarks)).toBe(95);
    expect(Number(reportCard.percentage)).toBe(95);
    expect(reportCard.overallGrade).toBe("A+");
    expect(reportCard.subjectResults).toBeDefined();
  });
});
