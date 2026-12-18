import { coursesRepository } from "./courses.repository";
import { auditService } from "../audit/audit.service";
import { ConflictError, NotFoundError, ValidationError } from "../../middleware/errors";
import { prisma } from "../../lib/prisma";

export class CoursesService {
  async getCourseCatalog(schoolId: string) {
    return coursesRepository.getMappings(schoolId);
  }

  async createMapping(
    schoolId: string,
    data: { academicYearId?: string; classId: string; subjectId: string; teacherId?: string | null },
    actorId: string = "SYSTEM"
  ) {
    const classSection = await prisma.classSection.findFirst({ where: { id: data.classId, schoolId } });
    if (!classSection) throw new NotFoundError("Class section not found");

    const subject = await prisma.subject.findFirst({ where: { id: data.subjectId, schoolId } });
    if (!subject) throw new NotFoundError("Subject not found");

    if (data.teacherId) {
      const teacher = await prisma.teacher.findFirst({ where: { id: data.teacherId, schoolId } });
      if (!teacher) throw new NotFoundError("Teacher not found");
    }

    let academicYearId = data.academicYearId || classSection.academicYearId;
    if (!academicYearId) {
      const yr = await prisma.academicYear.findFirst({ where: { schoolId, isCurrent: true } });
      if (!yr) throw new ValidationError("No academic year found");
      academicYearId = yr.id;
    }

    const existing = await coursesRepository.findUniqueMapping(schoolId, academicYearId, data.classId, data.subjectId);
    if (existing) {
      throw new ConflictError("This subject is already assigned to the selected class section for this academic year");
    }

    const created = await coursesRepository.createMapping(schoolId, {
      academicYearId,
      classId: data.classId,
      subjectId: data.subjectId,
      teacherId: data.teacherId || null,
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "ClassSubjectMapping",
      entityId: created.id,
      after: { classId: data.classId, subjectId: data.subjectId, teacherId: data.teacherId },
    });

    return created;
  }

  async updateMapping(
    schoolId: string,
    id: string,
    data: { academicYearId?: string; classId?: string; subjectId?: string; teacherId?: string | null },
    actorId: string = "SYSTEM"
  ) {
    const existing = await coursesRepository.findMappingById(schoolId, id);
    if (!existing) throw new NotFoundError("Course mapping not found");

    if (data.classId) {
      const cs = await prisma.classSection.findFirst({ where: { id: data.classId, schoolId } });
      if (!cs) throw new NotFoundError("Class section not found");
    }
    if (data.subjectId) {
      const sub = await prisma.subject.findFirst({ where: { id: data.subjectId, schoolId } });
      if (!sub) throw new NotFoundError("Subject not found");
    }
    if (data.teacherId) {
      const t = await prisma.teacher.findFirst({ where: { id: data.teacherId, schoolId } });
      if (!t) throw new NotFoundError("Teacher not found");
    }

    const updated = await coursesRepository.updateMapping(id, {
      ...(data.academicYearId !== undefined ? { academicYearId: data.academicYearId } : {}),
      ...(data.classId !== undefined ? { classId: data.classId } : {}),
      ...(data.subjectId !== undefined ? { subjectId: data.subjectId } : {}),
      ...(data.teacherId !== undefined ? { teacherId: data.teacherId || null } : {}),
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "ClassSubjectMapping",
      entityId: id,
      before: { classId: existing.classId, subjectId: existing.subjectId, teacherId: existing.teacherId },
      after: data,
    });

    return updated;
  }

  async deleteMapping(schoolId: string, id: string, actorId: string = "SYSTEM") {
    const existing = await coursesRepository.findMappingById(schoolId, id);
    if (!existing) throw new NotFoundError("Course mapping not found");

    await coursesRepository.deleteMapping(schoolId, id);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "DELETE",
      entity: "ClassSubjectMapping",
      entityId: id,
      before: { classId: existing.classId, subjectId: existing.subjectId },
    });

    return { deleted: true };
  }
}

export const coursesService = new CoursesService();
