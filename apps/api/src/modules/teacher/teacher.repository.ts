import { prisma } from "../../lib/prisma";
import { TeacherFilterDTO } from "@school-erp/shared-types";
import { Prisma } from "@prisma/client";

const USER_SAFE_SELECT = {
  id: true,
  schoolId: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
};

export class TeacherRepository {
  async findById(schoolId: string, id: string) {
    return prisma.teacher.findFirst({
      where: { id, schoolId },
      include: {
        user: { select: USER_SAFE_SELECT },
        representedClasses: true,
      },
    });
  }

  async count(schoolId: string, filter?: TeacherFilterDTO) {
    const where: Prisma.TeacherWhereInput = {
      schoolId,
      ...(filter?.search
        ? {
            OR: [
              { firstName: { contains: filter.search, mode: "insensitive" } },
              { lastName: { contains: filter.search, mode: "insensitive" } },
              { employeeId: { contains: filter.search, mode: "insensitive" } },
              { department: { contains: filter.search, mode: "insensitive" } },
              { qualification: { contains: filter.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    return prisma.teacher.count({ where });
  }

  async findMany(schoolId: string, filter?: TeacherFilterDTO) {
    const page = filter?.page || 1;
    const limit = filter?.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.TeacherWhereInput = {
      schoolId,
      ...(filter?.search
        ? {
            OR: [
              { firstName: { contains: filter.search, mode: "insensitive" } },
              { lastName: { contains: filter.search, mode: "insensitive" } },
              { employeeId: { contains: filter.search, mode: "insensitive" } },
              { department: { contains: filter.search, mode: "insensitive" } },
              { qualification: { contains: filter.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    return prisma.teacher.findMany({
      where,
      skip,
      take: limit,
      include: {
        user: { select: USER_SAFE_SELECT },
        representedClasses: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(
    schoolId: string,
    data: any
  ) {
    return prisma.teacher.create({
      data: {
        schoolId,
        ...data,
        customFields: data.customFields || Prisma.JsonNull,
      },
      include: {
        user: { select: USER_SAFE_SELECT },
        representedClasses: true,
      },
    });
  }

  async update(
    schoolId: string,
    id: string,
    data: any
  ) {
    return prisma.teacher.updateMany({
      where: { id, schoolId },
      data: {
        ...data,
        customFields: data.customFields ? data.customFields : undefined,
      },
    });
  }

  async delete(schoolId: string, id: string) {
    return prisma.teacher.deleteMany({
      where: { id, schoolId },
    });
  }

  // --- Teacher Longitudinal History Methods ---
  async getQualifications(schoolId: string, teacherId: string) {
    return prisma.teacherQualificationHistory.findMany({
      where: { schoolId, teacherId },
      orderBy: { addedOn: "desc" },
    });
  }

  async addQualification(
    schoolId: string,
    data: {
      teacherId: string;
      degree: string;
      institution?: string;
      yearObtained?: number;
    }
  ) {
    return prisma.teacherQualificationHistory.create({
      data: {
        schoolId,
        teacherId: data.teacherId,
        degree: data.degree,
        institution: data.institution,
        yearObtained: data.yearObtained,
      },
    });
  }

  async findQualificationById(schoolId: string, teacherId: string, qualId: string) {
    return prisma.teacherQualificationHistory.findFirst({
      where: { id: qualId, teacherId, schoolId },
    });
  }

  async updateQualification(
    schoolId: string,
    qualId: string,
    data: { degree?: string; institution?: string | null; yearObtained?: number | null }
  ) {
    return prisma.teacherQualificationHistory.updateMany({
      where: { id: qualId, schoolId },
      data,
    });
  }

  async deleteQualification(schoolId: string, teacherId: string, qualId: string) {
    return prisma.teacherQualificationHistory.deleteMany({
      where: { id: qualId, teacherId, schoolId },
    });
  }

  async getSalaryHistory(schoolId: string, teacherId: string) {
    return prisma.teacherSalaryHistory.findMany({
      where: { schoolId, teacherId },
      orderBy: { effectiveFrom: "desc" },
    });
  }

  async addSalaryRevision(
    schoolId: string,
    data: {
      teacherId: string;
      effectiveFrom: Date;
      basic: number;
      allowances?: Record<string, number>;
      deductions?: Record<string, number>;
      netSalary: number;
      notes?: string;
    }
  ) {
    return prisma.teacherSalaryHistory.create({
      data: {
        schoolId,
        teacherId: data.teacherId,
        effectiveFrom: data.effectiveFrom,
        basic: data.basic,
        allowances: data.allowances || {},
        deductions: data.deductions || {},
        netSalary: data.netSalary,
        notes: data.notes,
      },
    });
  }

  async getAssignments(schoolId: string, teacherId: string) {
    return prisma.teacherAssignmentHistory.findMany({
      where: { schoolId, teacherId },
      include: { academicYear: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async addAssignment(
    schoolId: string,
    data: {
      teacherId: string;
      academicYearId: string;
      className: string;
      section: string;
      subjectName: string;
    }
  ) {
    return prisma.teacherAssignmentHistory.create({
      data: {
        schoolId,
        teacherId: data.teacherId,
        academicYearId: data.academicYearId,
        className: data.className,
        section: data.section,
        subjectName: data.subjectName,
      },
    });
  }
}

export const teacherRepository = new TeacherRepository();
