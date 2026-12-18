import { teacherRepository } from "./teacher.repository";
import { authRepository } from "../auth/auth.repository";
import { auditService } from "../audit/audit.service";
import { CreateTeacherDTO, UpdateTeacherDTO, TeacherFilterDTO, CreateTeacherQualificationDTO, CreateTeacherSalaryRevisionDTO } from "@school-erp/shared-types";
import { NotFoundError, ConflictError, ValidationError } from "../../middleware/errors";
import bcrypt from "bcrypt";
import { Role as PrismaRole } from "@prisma/client";
import { prisma } from "../../lib/prisma";

export class TeacherService {
  async getTeachers(schoolId: string, filter?: TeacherFilterDTO) {
    const total = await teacherRepository.count(schoolId, filter);
    const teachers = await teacherRepository.findMany(schoolId, filter);

    const page = filter?.page || 1;
    const limit = filter?.limit || 10;
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      teachers,
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getTeacherById(schoolId: string, id: string) {
    const teacher = await teacherRepository.findById(schoolId, id);
    if (!teacher) {
      throw new NotFoundError("Teacher not found");
    }
    return teacher;
  }

  async createTeacher(schoolId: string, dto: CreateTeacherDTO, actorId: string = "SYSTEM") {
    let userId: string | undefined = undefined;

    if (dto.createAccount && dto.email) {
      const existingUser = await authRepository.findUserByEmailAndSchool(schoolId, dto.email);
      if (existingUser) {
        throw new ConflictError("A user with this email already exists in this school");
      }

      const passwordHash = await bcrypt.hash("Teacher@123", 10);
      const user = await authRepository.createUser({
        schoolId,
        email: dto.email,
        passwordHash,
        role: PrismaRole.TEACHER,
      });

      userId = user.id;
    }

    let employeeId = dto.employeeId?.trim();
    if (!employeeId) {
      const count = await teacherRepository.count(schoolId);
      employeeId = `EMP-${new Date().getFullYear()}-${(count + 1).toString().padStart(4, "0")}`;
    }

    const teacher = await teacherRepository.create(schoolId, {
      userId,
      employeeId,
      firstName: dto.firstName,
      middleName: dto.middleName,
      lastName: dto.lastName,
      phone: dto.phone,
      email: dto.email || undefined,
      dob: dto.dob ? new Date(dto.dob) : undefined,
      gender: dto.gender,
      bloodGroup: dto.bloodGroup,
      department: dto.department,
      designation: dto.designation,
      employmentType: dto.employmentType || "FULL_TIME",
      status: dto.status || "ACTIVE",
      qualification: dto.qualification,
      experienceYears: dto.experienceYears,
      joinDate: dto.joinDate ? new Date(dto.joinDate) : undefined,
      panNumber: dto.panNumber,
      aadhaarNumber: dto.aadhaarNumber,
      bankName: dto.bankName,
      bankAccountNo: dto.bankAccountNo,
      ifscCode: dto.ifscCode,
      address: dto.address,
      city: dto.city,
      state: dto.state,
      postalCode: dto.postalCode,
      emergencyContactName: dto.emergencyContactName,
      emergencyContactPhone: dto.emergencyContactPhone,
      emergencyContactRelation: dto.emergencyContactRelation,
      customFields: dto.customFields,
    });

    if (dto.qualification) {
      await teacherRepository.addQualification(schoolId, {
        teacherId: teacher.id,
        degree: dto.qualification,
      });
    }

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Teacher",
      entityId: teacher.id,
      after: { employeeId: teacher.employeeId, firstName: teacher.firstName, lastName: teacher.lastName },
    });

    return teacher;
  }

  async updateTeacher(schoolId: string, id: string, dto: UpdateTeacherDTO, actorId: string = "SYSTEM") {
    if ((dto as any).employeeId !== undefined) {
      throw new ValidationError("Employee ID is immutable once assigned and cannot be modified");
    }

    const teacher = await teacherRepository.findById(schoolId, id);
    if (!teacher) {
      throw new NotFoundError("Teacher not found");
    }

    const { employeeId: _emp, ...safeDto } = dto as any;

    const updateData: Record<string, any> = {
      ...(safeDto.firstName !== undefined ? { firstName: safeDto.firstName } : {}),
      ...(safeDto.middleName !== undefined ? { middleName: safeDto.middleName || null } : {}),
      ...(safeDto.lastName !== undefined ? { lastName: safeDto.lastName } : {}),
      ...(safeDto.phone !== undefined ? { phone: safeDto.phone || null } : {}),
      ...(safeDto.email !== undefined ? { email: safeDto.email || null } : {}),
      ...(safeDto.dob !== undefined ? { dob: safeDto.dob ? new Date(safeDto.dob) : null } : {}),
      ...(safeDto.gender !== undefined ? { gender: safeDto.gender || null } : {}),
      ...(safeDto.bloodGroup !== undefined ? { bloodGroup: safeDto.bloodGroup || null } : {}),
      ...(safeDto.department !== undefined ? { department: safeDto.department || null } : {}),
      ...(safeDto.designation !== undefined ? { designation: safeDto.designation || null } : {}),
      ...(safeDto.employmentType !== undefined ? { employmentType: safeDto.employmentType || "FULL_TIME" } : {}),
      ...(safeDto.status !== undefined ? { status: safeDto.status || "ACTIVE" } : {}),
      ...(safeDto.qualification !== undefined ? { qualification: safeDto.qualification || null } : {}),
      ...(safeDto.experienceYears !== undefined ? { experienceYears: safeDto.experienceYears } : {}),
      ...(safeDto.joinDate !== undefined ? { joinDate: safeDto.joinDate ? new Date(safeDto.joinDate) : null } : {}),
      ...(safeDto.panNumber !== undefined ? { panNumber: safeDto.panNumber || null } : {}),
      ...(safeDto.aadhaarNumber !== undefined ? { aadhaarNumber: safeDto.aadhaarNumber || null } : {}),
      ...(safeDto.bankName !== undefined ? { bankName: safeDto.bankName || null } : {}),
      ...(safeDto.bankAccountNo !== undefined ? { bankAccountNo: safeDto.bankAccountNo || null } : {}),
      ...(safeDto.ifscCode !== undefined ? { ifscCode: safeDto.ifscCode || null } : {}),
      ...(safeDto.address !== undefined ? { address: safeDto.address || null } : {}),
      ...(safeDto.city !== undefined ? { city: safeDto.city || null } : {}),
      ...(safeDto.state !== undefined ? { state: safeDto.state || null } : {}),
      ...(safeDto.postalCode !== undefined ? { postalCode: safeDto.postalCode || null } : {}),
      ...(safeDto.emergencyContactName !== undefined ? { emergencyContactName: safeDto.emergencyContactName || null } : {}),
      ...(safeDto.emergencyContactPhone !== undefined ? { emergencyContactPhone: safeDto.emergencyContactPhone || null } : {}),
      ...(safeDto.emergencyContactRelation !== undefined ? { emergencyContactRelation: safeDto.emergencyContactRelation || null } : {}),
      ...(safeDto.customFields !== undefined ? { customFields: safeDto.customFields } : {}),
    };

    await teacherRepository.update(schoolId, id, updateData);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Teacher",
      entityId: id,
      before: { firstName: teacher.firstName, lastName: teacher.lastName, status: teacher.status, department: teacher.department },
      after: updateData,
    });

    return teacherRepository.findById(schoolId, id);
  }

  // --- Teacher Longitudinal History ---
  async getTeacherHistory(schoolId: string, id: string) {
    const teacher = await teacherRepository.findById(schoolId, id);
    if (!teacher) throw new NotFoundError("Teacher not found");

    const qualifications = await teacherRepository.getQualifications(schoolId, id);
    const salaryHistory = await teacherRepository.getSalaryHistory(schoolId, id);
    const assignmentHistory = await teacherRepository.getAssignments(schoolId, id);

    // Also include active ClassSubjectMappings for this teacher
    const courseMappings = await prisma.classSubjectMapping.findMany({
      where: { schoolId, teacherId: id },
      include: { academicYear: true, classSection: true, subject: true },
    });

    const mappedAssignments = courseMappings.map((m) => ({
      id: m.id,
      schoolId: m.schoolId,
      teacherId: id,
      academicYearId: m.academicYearId,
      academicYear: m.academicYear,
      className: m.classSection.className,
      section: m.classSection.section,
      subjectName: m.subject.name,
      createdAt: m.createdAt,
    }));

    const assignments = [...mappedAssignments, ...assignmentHistory];

    return {
      teacher,
      qualifications,
      salaryHistory,
      assignments,
    };
  }

  async addQualification(schoolId: string, id: string, dto: CreateTeacherQualificationDTO, actorId: string = "SYSTEM") {
    const teacher = await teacherRepository.findById(schoolId, id);
    if (!teacher) throw new NotFoundError("Teacher not found");

    const created = await teacherRepository.addQualification(schoolId, {
      teacherId: id,
      degree: dto.degree,
      institution: dto.institution,
      yearObtained: dto.yearObtained,
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "TeacherQualification",
      entityId: created.id,
      after: { teacherId: id, degree: dto.degree },
    });

    return this.getTeacherHistory(schoolId, id);
  }

  async updateQualification(
    schoolId: string,
    id: string,
    qualId: string,
    dto: { degree?: string; institution?: string | null; yearObtained?: number | null },
    actorId: string = "SYSTEM"
  ) {
    const existing = await teacherRepository.findQualificationById(schoolId, id, qualId);
    if (!existing) throw new NotFoundError("Qualification record not found");

    await teacherRepository.updateQualification(schoolId, qualId, dto);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "TeacherQualification",
      entityId: qualId,
      before: { degree: existing.degree, institution: existing.institution },
      after: dto,
    });

    return this.getTeacherHistory(schoolId, id);
  }

  async deleteQualification(schoolId: string, id: string, qualId: string, actorId: string = "SYSTEM") {
    const existing = await teacherRepository.findQualificationById(schoolId, id, qualId);
    if (!existing) throw new NotFoundError("Qualification record not found");

    await teacherRepository.deleteQualification(schoolId, id, qualId);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "DELETE",
      entity: "TeacherQualification",
      entityId: qualId,
      before: { degree: existing.degree, institution: existing.institution },
    });

    return this.getTeacherHistory(schoolId, id);
  }

  async addSalaryRevision(schoolId: string, id: string, dto: CreateTeacherSalaryRevisionDTO, actorId: string = "SYSTEM") {
    const teacher = await teacherRepository.findById(schoolId, id);
    if (!teacher) throw new NotFoundError("Teacher not found");

    const basic = Number(dto.basic);
    const allowancesTotal = Object.values(dto.allowances || {}).reduce((a: number, b) => a + Number(b), 0);
    const deductionsTotal = Object.values(dto.deductions || {}).reduce((a: number, b) => a + Number(b), 0);
    const netSalary = basic + allowancesTotal - deductionsTotal;

    const created = await teacherRepository.addSalaryRevision(schoolId, {
      teacherId: id,
      effectiveFrom: new Date(dto.effectiveFrom),
      basic,
      allowances: dto.allowances,
      deductions: dto.deductions,
      netSalary,
      notes: dto.notes,
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "TeacherSalaryHistory",
      entityId: created.id,
      after: { teacherId: id, basic, netSalary, effectiveFrom: dto.effectiveFrom },
    });

    return this.getTeacherHistory(schoolId, id);
  }
}

export const teacherService = new TeacherService();
