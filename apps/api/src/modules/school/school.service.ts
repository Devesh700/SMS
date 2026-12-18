import bcrypt from "bcrypt";
import { schoolRepository } from "./school.repository";
import { authRepository } from "../auth/auth.repository";
import { auditService } from "../audit/audit.service";
import { ConflictError, NotFoundError, ValidationError } from "../../middleware/errors";
import { Role as PrismaRole } from "@prisma/client";

export class SchoolService {
  async registerSchool(data: {
    name: string;
    code: string;
    timezone?: string;
    academicYearStart?: number;
    gstin?: string | null;
    gstRegistered?: boolean;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
    board?: string | null;
    affiliationNo?: string | null;
    udiseCode?: string | null;
    principalName?: string | null;
    adminEmail: string;
    adminPassword: string;
  }) {
    const existingSchool = await schoolRepository.findByCode(data.code);
    if (existingSchool) {
      throw new ConflictError("School code is already registered");
    }

    const school = await schoolRepository.createSchool({
      name: data.name,
      code: data.code,
      timezone: data.timezone,
      academicYearStart: data.academicYearStart,
      gstin: data.gstin,
      gstRegistered: data.gstRegistered,
      address: data.address,
      city: data.city,
      state: data.state,
      postalCode: data.postalCode,
      phone: data.phone,
      email: data.email,
      website: data.website,
      board: data.board,
      affiliationNo: data.affiliationNo,
      udiseCode: data.udiseCode,
      principalName: data.principalName,
    });

    const passwordHash = await bcrypt.hash(data.adminPassword, 10);
    const adminUser = await authRepository.createUser({
      schoolId: school.id,
      email: data.adminEmail,
      passwordHash,
      role: PrismaRole.SCHOOL_ADMIN,
    });

    await auditService.recordAudit({
      schoolId: school.id,
      actorId: adminUser.id,
      action: "CREATE",
      entity: "School",
      entityId: school.id,
      after: { name: school.name, code: school.code },
    });

    return {
      school,
      admin: {
        id: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
      },
    };
  }

  async getSchoolProfile(schoolId: string) {
    const school = await schoolRepository.findById(schoolId);
    if (!school) {
      throw new NotFoundError("School not found");
    }
    return school;
  }

  async updateSchoolProfile(
    schoolId: string,
    data: {
      name?: string;
      timezone?: string;
      academicYearStart?: number;
      gstin?: string | null;
      gstRegistered?: boolean;
      address?: string | null;
      city?: string | null;
      state?: string | null;
      postalCode?: string | null;
      phone?: string | null;
      email?: string | null;
      website?: string | null;
      board?: string | null;
      affiliationNo?: string | null;
      udiseCode?: string | null;
      principalName?: string | null;
      code?: string;
    },
    actorId: string = "SYSTEM"
  ) {
    if (data.code !== undefined) {
      throw new ValidationError("School code is immutable and cannot be changed");
    }
    const school = await schoolRepository.findById(schoolId);
    if (!school) {
      throw new NotFoundError("School not found");
    }

    const { code: _ignored, ...safeData } = data;
    if (safeData.email === "") safeData.email = null;

    const updated = await schoolRepository.updateSchool(schoolId, safeData);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "School",
      entityId: schoolId,
      before: { name: school.name, board: school.board, gstin: school.gstin },
      after: safeData,
    });

    return updated;
  }
  async listSchools() {
    return schoolRepository.findAll();
  }
}

export const schoolService = new SchoolService();
