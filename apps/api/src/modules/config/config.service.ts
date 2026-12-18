import { configRepository } from "./config.repository";
import { auditService } from "../audit/audit.service";
import { NotFoundError } from "../../middleware/errors";
import { prisma } from "../../lib/prisma";

export class ConfigService {
  async getAcademicYears(schoolId: string) {
    return configRepository.findAcademicYears(schoolId);
  }

  async createAcademicYear(
    schoolId: string,
    data: { label: string; startDate: string; endDate: string; isCurrent?: boolean },
    actorId: string = "SYSTEM"
  ) {
    const created = await configRepository.createAcademicYear(schoolId, {
      label: data.label,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      isCurrent: data.isCurrent,
    });
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "AcademicYear",
      entityId: created.id,
      after: { label: created.label, isCurrent: created.isCurrent },
    });
    return created;
  }

  async updateAcademicYear(
    schoolId: string,
    id: string,
    data: { label?: string; startDate?: string; endDate?: string; isCurrent?: boolean },
    actorId: string = "SYSTEM"
  ) {
    const existing = await configRepository.findAcademicYearById(schoolId, id);
    if (!existing) throw new NotFoundError("Academic year not found");

    const updated = await configRepository.updateAcademicYear(schoolId, id, {
      ...(data.label !== undefined ? { label: data.label } : {}),
      ...(data.startDate !== undefined ? { startDate: new Date(data.startDate) } : {}),
      ...(data.endDate !== undefined ? { endDate: new Date(data.endDate) } : {}),
      ...(data.isCurrent !== undefined ? { isCurrent: data.isCurrent } : {}),
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "AcademicYear",
      entityId: id,
      before: { label: existing.label, isCurrent: existing.isCurrent },
      after: { label: updated.label, isCurrent: updated.isCurrent },
    });
    return updated;
  }

  async getClassSections(schoolId: string, academicYearId?: string) {
    return configRepository.findClassSections(schoolId, academicYearId);
  }

  async createClassSection(
    schoolId: string,
    data: { className: string; section: string; academicYearId: string; classTeacherId?: string | null },
    actorId: string = "SYSTEM"
  ) {
    const year = await configRepository.findAcademicYearById(schoolId, data.academicYearId);
    if (!year) throw new NotFoundError("Academic year not found");

    if (data.classTeacherId) {
      const teacher = await prisma.teacher.findFirst({ where: { id: data.classTeacherId, schoolId } });
      if (!teacher) throw new NotFoundError("Class teacher not found");
    }

    const created = await configRepository.createClassSection(schoolId, data);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "ClassSection",
      entityId: created.id,
      after: { className: created.className, section: created.section, classTeacherId: created.classTeacherId },
    });
    return created;
  }

  async updateClassSection(
    schoolId: string,
    id: string,
    data: { className?: string; section?: string; academicYearId?: string; classTeacherId?: string | null },
    actorId: string = "SYSTEM"
  ) {
    const existing = await configRepository.findClassSectionById(schoolId, id);
    if (!existing) throw new NotFoundError("Class section not found");

    if (data.academicYearId) {
      const year = await configRepository.findAcademicYearById(schoolId, data.academicYearId);
      if (!year) throw new NotFoundError("Academic year not found");
    }

    if (data.classTeacherId) {
      const teacher = await prisma.teacher.findFirst({ where: { id: data.classTeacherId, schoolId } });
      if (!teacher) throw new NotFoundError("Class teacher not found");
    }

    const updated = await configRepository.updateClassSection(schoolId, id, data);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "ClassSection",
      entityId: id,
      before: { className: existing.className, section: existing.section, classTeacherId: existing.classTeacherId },
      after: { className: updated.className, section: updated.section, classTeacherId: updated.classTeacherId },
    });
    return updated;
  }

  async getSubjects(schoolId: string) {
    return configRepository.findSubjects(schoolId);
  }

  async createSubject(
    schoolId: string,
    data: { name: string; code?: string | null; type?: string; description?: string | null },
    actorId: string = "SYSTEM"
  ) {
    const created = await configRepository.createSubject(schoolId, data);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Subject",
      entityId: created.id,
      after: { name: created.name, code: created.code },
    });
    return created;
  }

  async updateSubject(
    schoolId: string,
    id: string,
    data: { name?: string; code?: string | null; type?: string; description?: string | null },
    actorId: string = "SYSTEM"
  ) {
    const existing = await configRepository.findSubjectById(schoolId, id);
    if (!existing) throw new NotFoundError("Subject not found");

    const updated = await configRepository.updateSubject(schoolId, id, data);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Subject",
      entityId: id,
      before: { name: existing.name, code: existing.code },
      after: { name: updated.name, code: updated.code },
    });
    return updated;
  }
}

export const configService = new ConfigService();
