import { enquiryRepository } from "./enquiry.repository";
import { auditService } from "../audit/audit.service";
import { NotFoundError } from "../../middleware/errors";

export class EnquiryService {
  async addEnquiry(
    schoolId: string,
    data: {
      name: string;
      parentName?: string | null;
      phone: string;
      email?: string | null;
      gradeApplying?: string | null;
      source?: string | null;
      notes?: string | null;
      followUpAt?: string | null;
    },
    actorId: string = "SYSTEM"
  ) {
    const followUpAt = data.followUpAt ? new Date(data.followUpAt) : undefined;
    const created = await enquiryRepository.createEnquiry(schoolId, { ...data, followUpAt });
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Enquiry",
      entityId: created.id,
      after: { name: created.name, phone: created.phone, source: created.source },
    });
    return created;
  }

  async listEnquiries(schoolId: string, status?: string) {
    return enquiryRepository.getEnquiries(schoolId, status);
  }

  async updateEnquiry(
    schoolId: string,
    id: string,
    data: {
      name?: string;
      parentName?: string | null;
      phone?: string;
      email?: string | null;
      gradeApplying?: string | null;
      source?: string | null;
      notes?: string | null;
      followUpAt?: string | null;
      status?: string;
      convertedStudentId?: string | null;
    },
    actorId: string = "SYSTEM"
  ) {
    const existing = await enquiryRepository.findById(schoolId, id);
    if (!existing) throw new NotFoundError("Enquiry not found");

    const updatePayload: any = {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.parentName !== undefined ? { parentName: data.parentName || null } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.email !== undefined ? { email: data.email || null } : {}),
      ...(data.gradeApplying !== undefined ? { gradeApplying: data.gradeApplying || null } : {}),
      ...(data.source !== undefined ? { source: data.source || null } : {}),
      ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
      ...(data.followUpAt !== undefined ? { followUpAt: data.followUpAt ? new Date(data.followUpAt) : null } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.convertedStudentId !== undefined ? { convertedStudentId: data.convertedStudentId || null } : {}),
    };

    const updated = await enquiryRepository.updateEnquiry(id, updatePayload);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Enquiry",
      entityId: id,
      before: { name: existing.name, status: existing.status },
      after: updatePayload,
    });
    return updated;
  }

  async updateStatus(
    schoolId: string,
    id: string,
    status: string,
    convertedStudentId?: string,
    actorId: string = "SYSTEM"
  ) {
    const res = await enquiryRepository.updateEnquiryStatus(schoolId, id, status, convertedStudentId);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Enquiry",
      entityId: id,
      after: { status, convertedStudentId },
    });
    return res;
  }
}

export const enquiryService = new EnquiryService();
