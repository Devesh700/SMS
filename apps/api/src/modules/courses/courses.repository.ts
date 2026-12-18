import { prisma } from "../../lib/prisma";

export class CoursesRepository {
  async getMappings(schoolId: string) {
    return prisma.classSubjectMapping.findMany({
      where: { schoolId },
      include: {
        academicYear: true,
        classSection: true,
        subject: true,
        teacher: true,
      },
      orderBy: [{ createdAt: "desc" }],
    });
  }

  async findMappingById(schoolId: string, id: string) {
    return prisma.classSubjectMapping.findFirst({
      where: { id, schoolId },
      include: {
        academicYear: true,
        classSection: true,
        subject: true,
        teacher: true,
      },
    });
  }

  async findUniqueMapping(schoolId: string, academicYearId: string, classId: string, subjectId: string) {
    return prisma.classSubjectMapping.findUnique({
      where: {
        schoolId_academicYearId_classId_subjectId: {
          schoolId,
          academicYearId,
          classId,
          subjectId,
        },
      },
    });
  }

  async createMapping(
    schoolId: string,
    data: { academicYearId: string; classId: string; subjectId: string; teacherId?: string | null }
  ) {
    return prisma.classSubjectMapping.create({
      data: {
        schoolId,
        academicYearId: data.academicYearId,
        classId: data.classId,
        subjectId: data.subjectId,
        teacherId: data.teacherId || null,
      },
      include: {
        academicYear: true,
        classSection: true,
        subject: true,
        teacher: true,
      },
    });
  }

  async updateMapping(
    id: string,
    data: { academicYearId?: string; classId?: string; subjectId?: string; teacherId?: string | null }
  ) {
    return prisma.classSubjectMapping.update({
      where: { id },
      data,
      include: {
        academicYear: true,
        classSection: true,
        subject: true,
        teacher: true,
      },
    });
  }

  async deleteMapping(schoolId: string, id: string) {
    return prisma.classSubjectMapping.deleteMany({
      where: { id, schoolId },
    });
  }
}

export const coursesRepository = new CoursesRepository();
