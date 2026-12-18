import { prisma } from "../../lib/prisma";

export class ConfigRepository {
  // Academic Years
  async findAcademicYears(schoolId: string) {
    return prisma.academicYear.findMany({
      where: { schoolId },
      orderBy: { startDate: "desc" },
    });
  }

  async findAcademicYearById(schoolId: string, id: string) {
    return prisma.academicYear.findFirst({ where: { id, schoolId } });
  }

  async createAcademicYear(schoolId: string, data: { label: string; startDate: Date; endDate: Date; isCurrent?: boolean }) {
    if (data.isCurrent) {
      await prisma.academicYear.updateMany({
        where: { schoolId, isCurrent: true },
        data: { isCurrent: false },
      });
    }

    return prisma.academicYear.create({
      data: {
        schoolId,
        label: data.label,
        startDate: data.startDate,
        endDate: data.endDate,
        isCurrent: data.isCurrent || false,
      },
    });
  }

  async updateAcademicYear(
    schoolId: string,
    id: string,
    data: { label?: string; startDate?: Date; endDate?: Date; isCurrent?: boolean }
  ) {
    return prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicYear.updateMany({
          where: { schoolId, isCurrent: true, id: { not: id } },
          data: { isCurrent: false },
        });
      }

      return tx.academicYear.update({
        where: { id },
        data,
      });
    });
  }

  // Class & Sections
  async findClassSections(schoolId: string, academicYearId?: string) {
    return prisma.classSection.findMany({
      where: {
        schoolId,
        ...(academicYearId ? { academicYearId } : {}),
      },
      include: {
        academicYear: true,
        classTeacher: true,
      },
      orderBy: [{ className: "asc" }, { section: "asc" }],
    });
  }

  async findClassSectionById(schoolId: string, id: string) {
    return prisma.classSection.findFirst({
      where: { id, schoolId },
      include: { academicYear: true, classTeacher: true },
    });
  }

  async createClassSection(
    schoolId: string,
    data: { className: string; section: string; academicYearId: string; classTeacherId?: string | null }
  ) {
    return prisma.classSection.create({
      data: {
        schoolId,
        className: data.className,
        section: data.section,
        academicYearId: data.academicYearId,
        classTeacherId: data.classTeacherId || null,
      },
      include: {
        academicYear: true,
        classTeacher: true,
      },
    });
  }

  async updateClassSection(
    schoolId: string,
    id: string,
    data: { className?: string; section?: string; academicYearId?: string; classTeacherId?: string | null }
  ) {
    return prisma.classSection.update({
      where: { id },
      data,
      include: {
        academicYear: true,
        classTeacher: true,
      },
    });
  }

  // Subjects
  async findSubjects(schoolId: string) {
    return prisma.subject.findMany({
      where: { schoolId },
      orderBy: { name: "asc" },
    });
  }

  async findSubjectById(schoolId: string, id: string) {
    return prisma.subject.findFirst({ where: { id, schoolId } });
  }

  async createSubject(schoolId: string, data: { name: string; code?: string | null; type?: string; description?: string | null }) {
    return prisma.subject.create({
      data: {
        schoolId,
        name: data.name,
        code: data.code || null,
        type: data.type || "CORE",
        description: data.description || null,
      },
    });
  }

  async updateSubject(
    schoolId: string,
    id: string,
    data: { name?: string; code?: string | null; type?: string; description?: string | null }
  ) {
    return prisma.subject.update({
      where: { id },
      data,
    });
  }
}

export const configRepository = new ConfigRepository();
