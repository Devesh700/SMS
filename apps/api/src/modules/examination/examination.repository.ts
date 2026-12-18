import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";

export class ExaminationRepository {
  async findExams(schoolId: string, academicYearId?: string) {
    return prisma.exam.findMany({
      where: {
        schoolId,
        ...(academicYearId ? { academicYearId } : {}),
      },
      include: {
        academicYear: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async findExamById(schoolId: string, id: string) {
    return prisma.exam.findFirst({
      where: { id, schoolId },
      include: {
        academicYear: true,
      },
    });
  }

  async createExam(
    schoolId: string,
    data: { name: string; academicYearId: string; term?: string | null; examType?: string; weightage?: number | null }
  ) {
    return prisma.exam.create({
      data: {
        schoolId,
        name: data.name,
        academicYearId: data.academicYearId,
        term: data.term ?? null,
        examType: data.examType || "OTHER",
        weightage: data.weightage !== undefined && data.weightage !== null ? new Prisma.Decimal(data.weightage) : null,
      },
      include: {
        academicYear: true,
      },
    });
  }

  async updateExam(
    id: string,
    data: { name?: string; academicYearId?: string; term?: string | null; examType?: string; weightage?: number | null }
  ) {
    return prisma.exam.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.academicYearId !== undefined ? { academicYearId: data.academicYearId } : {}),
        ...(data.term !== undefined ? { term: data.term } : {}),
        ...(data.examType !== undefined ? { examType: data.examType } : {}),
        ...(data.weightage !== undefined
          ? { weightage: data.weightage !== null ? new Prisma.Decimal(data.weightage) : null }
          : {}),
      },
      include: {
        academicYear: true,
      },
    });
  }

  async findExamResultById(schoolId: string, id: string) {
    return prisma.examResult.findFirst({
      where: { id, schoolId },
      include: { exam: true, student: true, subject: true },
    });
  }

  async updateExamResultById(id: string, data: { marksObtained: number; maxMarks: number; grade: string }) {
    return prisma.examResult.update({
      where: { id },
      data: {
        marksObtained: new Prisma.Decimal(data.marksObtained),
        maxMarks: new Prisma.Decimal(data.maxMarks),
        grade: data.grade,
      },
      include: { exam: true, student: true, subject: true },
    });
  }

  async enterExamResult(
    schoolId: string,
    data: {
      examId: string;
      studentId: string;
      subjectId: string;
      marksObtained: number;
      maxMarks: number;
      grade?: string;
    }
  ) {
    // Check if result already exists for student + exam + subject
    const existing = await prisma.examResult.findFirst({
      where: {
        schoolId,
        examId: data.examId,
        studentId: data.studentId,
        subjectId: data.subjectId,
      },
    });

    if (existing) {
      return prisma.examResult.update({
        where: { id: existing.id },
        data: {
          marksObtained: new Prisma.Decimal(data.marksObtained),
          maxMarks: new Prisma.Decimal(data.maxMarks),
          grade: data.grade,
        },
        include: {
          exam: true,
          student: true,
          subject: true,
        },
      });
    }

    return prisma.examResult.create({
      data: {
        schoolId,
        examId: data.examId,
        studentId: data.studentId,
        subjectId: data.subjectId,
        marksObtained: new Prisma.Decimal(data.marksObtained),
        maxMarks: new Prisma.Decimal(data.maxMarks),
        grade: data.grade,
      },
      include: {
        exam: true,
        student: true,
        subject: true,
      },
    });
  }

  async findExamResults(schoolId: string, filter?: { examId?: string; studentId?: string; subjectId?: string }) {
    const where: Prisma.ExamResultWhereInput = {
      schoolId,
      ...(filter?.examId ? { examId: filter.examId } : {}),
      ...(filter?.studentId ? { studentId: filter.studentId } : {}),
      ...(filter?.subjectId ? { subjectId: filter.subjectId } : {}),
    };

    return prisma.examResult.findMany({
      where,
      include: {
        exam: true,
        student: true,
        subject: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }
}

export const examinationRepository = new ExaminationRepository();
