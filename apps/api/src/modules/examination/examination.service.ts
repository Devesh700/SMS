import { examinationRepository } from "./examination.repository";
import { studentRepository } from "../student/student.repository";
import { auditService } from "../audit/audit.service";
import { CreateExamDTO, EnterMarksDTO } from "@school-erp/shared-types";
import { NotFoundError } from "../../middleware/errors";
import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";

export class ExaminationService {
  public calculateGrade(percentage: number): string {
    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B";
    if (percentage >= 60) return "C";
    return "F";
  }

  async getExams(schoolId: string, academicYearId?: string) {
    return examinationRepository.findExams(schoolId, academicYearId);
  }

  async createExam(schoolId: string, dto: CreateExamDTO, actorId: string = "SYSTEM") {
    const academicYear = await prisma.academicYear.findFirst({
      where: { id: dto.academicYearId, schoolId },
      select: { id: true },
    });
    if (!academicYear) {
      throw new NotFoundError("Academic year not found in this school");
    }

    const created = await examinationRepository.createExam(schoolId, dto);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Exam",
      entityId: created.id,
      after: { name: created.name, term: created.term, examType: created.examType },
    });
    return created;
  }

  async updateExam(
    schoolId: string,
    id: string,
    dto: { name?: string; academicYearId?: string; term?: string | null; examType?: string; weightage?: number | null },
    actorId: string = "SYSTEM"
  ) {
    const existing = await examinationRepository.findExamById(schoolId, id);
    if (!existing) throw new NotFoundError("Exam not found");

    if (dto.academicYearId) {
      const academicYear = await prisma.academicYear.findFirst({
        where: { id: dto.academicYearId, schoolId },
        select: { id: true },
      });
      if (!academicYear) {
        throw new NotFoundError("Academic year not found in this school");
      }
    }

    const updated = await examinationRepository.updateExam(id, dto);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Exam",
      entityId: id,
      before: { name: existing.name, term: existing.term, examType: existing.examType },
      after: dto,
    });
    return updated;
  }

  async enterMarks(schoolId: string, dto: EnterMarksDTO, actorId: string = "SYSTEM") {
    const [exam, student, subject] = await Promise.all([
      examinationRepository.findExamById(schoolId, dto.examId),
      prisma.student.findFirst({ where: { id: dto.studentId, schoolId }, select: { id: true } }),
      prisma.subject.findFirst({ where: { id: dto.subjectId, schoolId }, select: { id: true } }),
    ]);
    if (!exam) throw new NotFoundError("Exam not found in this school");
    if (!student) throw new NotFoundError("Student not found in this school");
    if (!subject) throw new NotFoundError("Subject not found in this school");

    const percentage = (dto.marksObtained / dto.maxMarks) * 100;
    const grade = this.calculateGrade(percentage);

    const result = await examinationRepository.enterExamResult(schoolId, {
      examId: dto.examId,
      studentId: dto.studentId,
      subjectId: dto.subjectId,
      marksObtained: dto.marksObtained,
      maxMarks: dto.maxMarks,
      grade,
    });

    // Recalculate materialized academic summary
    if (result.exam) {
      await this.recalculateStudentAcademicSummary(
        schoolId,
        dto.studentId,
        result.exam.academicYearId,
        dto.examId,
        result.exam.term || "Annual"
      );
    }

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "ExamResult",
      entityId: result.id,
      after: { examId: dto.examId, studentId: dto.studentId, subjectId: dto.subjectId, marksObtained: dto.marksObtained, maxMarks: dto.maxMarks },
    });

    return result;
  }

  async updateMarks(
    schoolId: string,
    id: string,
    dto: { marksObtained: number; maxMarks: number },
    actorId: string = "SYSTEM"
  ) {
    const existing = await examinationRepository.findExamResultById(schoolId, id);
    if (!existing) throw new NotFoundError("Exam result record not found");

    const percentage = (dto.marksObtained / dto.maxMarks) * 100;
    const grade = this.calculateGrade(percentage);

    const updated = await examinationRepository.updateExamResultById(id, {
      marksObtained: dto.marksObtained,
      maxMarks: dto.maxMarks,
      grade,
    });

    if (updated.exam) {
      await this.recalculateStudentAcademicSummary(
        schoolId,
        updated.studentId,
        updated.exam.academicYearId,
        updated.examId,
        updated.exam.term || "Annual"
      );
    }

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "ExamResult",
      entityId: id,
      before: { marksObtained: Number(existing.marksObtained), maxMarks: Number(existing.maxMarks) },
      after: dto,
    });

    return updated;
  }

  async getResults(schoolId: string, filter?: { examId?: string; studentId?: string; subjectId?: string }) {
    return examinationRepository.findExamResults(schoolId, filter);
  }

  async recalculateStudentAcademicSummary(
    schoolId: string,
    studentId: string,
    academicYearId: string,
    examId?: string,
    term?: string
  ) {
    const results = await examinationRepository.findExamResults(schoolId, {
      studentId,
      ...(examId ? { examId } : {}),
    });

    const totalMarksObtained = results.reduce((sum, r) => sum + Number(r.marksObtained), 0);
    const totalMaxMarks = results.reduce((sum, r) => sum + Number(r.maxMarks), 0);
    const percentage = totalMaxMarks > 0 ? Math.round((totalMarksObtained / totalMaxMarks) * 1000) / 10 : 0;
    const grade = this.calculateGrade(percentage);

    return prisma.studentAcademicSummary.upsert({
      where: {
        schoolId_studentId_academicYearId_examId_term: {
          schoolId,
          studentId,
          academicYearId,
          examId: examId || "",
          term: term || "Annual",
        },
      },
      create: {
        schoolId,
        studentId,
        academicYearId,
        examId: examId || "",
        term: term || "Annual",
        totalMarksObtained: new Prisma.Decimal(totalMarksObtained),
        totalMaxMarks: new Prisma.Decimal(totalMaxMarks),
        percentage: new Prisma.Decimal(percentage),
        grade,
      },
      update: {
        totalMarksObtained: new Prisma.Decimal(totalMarksObtained),
        totalMaxMarks: new Prisma.Decimal(totalMaxMarks),
        percentage: new Prisma.Decimal(percentage),
        grade,
      },
    });
  }

  async generateReportCard(
    schoolId: string,
    params: {
      studentId: string;
      academicYearId: string;
      term: string;
      remarks?: string;
      generatedBy: string;
    }
  ) {
    const student = await studentRepository.findById(schoolId, params.studentId);
    if (!student) throw new NotFoundError("Student not found");

    const results = await examinationRepository.findExamResults(schoolId, {
      studentId: params.studentId,
    });

    const subjectResults = results.map((r) => ({
      subjectName: r.subject.name,
      code: r.subject.code,
      marksObtained: Number(r.marksObtained),
      maxMarks: Number(r.maxMarks),
      grade: r.grade,
    }));

    const totalMarks = subjectResults.reduce((sum, s) => sum + s.marksObtained, 0);
    const maxMarksTotal = subjectResults.reduce((sum, s) => sum + s.maxMarks, 0);
    const percentage = maxMarksTotal > 0 ? Math.round((totalMarks / maxMarksTotal) * 1000) / 10 : 0;
    const overallGrade = this.calculateGrade(percentage);

    const classSectionId = student.classSectionId || "UNASSIGNED";

    return prisma.reportCard.upsert({
      where: {
        schoolId_studentId_academicYearId_term: {
          schoolId,
          studentId: params.studentId,
          academicYearId: params.academicYearId,
          term: params.term,
        },
      },
      create: {
        schoolId,
        studentId: params.studentId,
        academicYearId: params.academicYearId,
        term: params.term,
        classSectionId,
        subjectResults: subjectResults as any,
        totalMarks: new Prisma.Decimal(totalMarks),
        percentage: new Prisma.Decimal(percentage),
        overallGrade,
        remarks: params.remarks,
        generatedBy: params.generatedBy,
      },
      update: {
        classSectionId,
        subjectResults: subjectResults as any,
        totalMarks: new Prisma.Decimal(totalMarks),
        percentage: new Prisma.Decimal(percentage),
        overallGrade,
        remarks: params.remarks,
        generatedBy: params.generatedBy,
        generatedAt: new Date(),
      },
    });
  }

  async getStudentReportCard(schoolId: string, examId: string, studentId: string) {
    const student = await studentRepository.findById(schoolId, studentId);
    if (!student) {
      throw new NotFoundError("Student not found");
    }

    const exam = await examinationRepository.findExamById(schoolId, examId);
    if (!exam) {
      throw new NotFoundError("Exam not found");
    }

    const results = await examinationRepository.findExamResults(schoolId, { examId, studentId });

    const totalMarksObtained = results.reduce((sum, r) => sum + Number(r.marksObtained), 0);
    const totalMaxMarks = results.reduce((sum, r) => sum + Number(r.maxMarks), 0);
    const percentage = totalMaxMarks > 0 ? Math.round((totalMarksObtained / totalMaxMarks) * 1000) / 10 : 0;
    const overallGrade = this.calculateGrade(percentage);

    return {
      student,
      exam,
      results,
      totalMarksObtained,
      totalMaxMarks,
      percentage,
      overallGrade,
    };
  }
}

export const examinationService = new ExaminationService();
