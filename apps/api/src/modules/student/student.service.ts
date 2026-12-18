import { studentRepository } from "./student.repository";
import { feeAutomationService } from "../fees/fee-automation.service";
import { auditService } from "../audit/audit.service";
import { CreateStudentDTO, UpdateStudentDTO, StudentFilterDTO, StudentStatus, FeeLedgerType, CreateFeeLedgerEntryDTO } from "@school-erp/shared-types";
import { NotFoundError, ConflictError, ValidationError } from "../../middleware/errors";
import { prisma } from "../../lib/prisma";

export class StudentService {
  async getStudents(schoolId: string, filter?: StudentFilterDTO) {
    const total = await studentRepository.count(schoolId, filter);
    const students = await studentRepository.findMany(schoolId, filter);

    const page = filter?.page || 1;
    const limit = filter?.limit || 10;
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      students,
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getStudentById(schoolId: string, id: string) {
    const student = await studentRepository.findById(schoolId, id);
    if (!student) {
      throw new NotFoundError("Student not found");
    }
    return student;
  }

  async createStudent(schoolId: string, dto: CreateStudentDTO, actorId: string = "SYSTEM") {
    let admissionNo = dto.admissionNo?.trim();

    if (!admissionNo) {
      const count = await studentRepository.count(schoolId);
      admissionNo = `ADM-${new Date().getFullYear()}-${(count + 1).toString().padStart(4, "0")}`;
    }

    const existing = await studentRepository.findByAdmissionNo(schoolId, admissionNo);
    if (existing) {
      throw new ConflictError(`Student with admission number '${admissionNo}' already exists in this school`);
    }

    const enrollmentToken = `ENR-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // Resolve classSection if classSectionId provided
    let resolvedClassId = dto.classId;
    let resolvedSectionId = dto.sectionId;
    if (dto.classSectionId && (!resolvedClassId || !resolvedSectionId)) {
      const cs = await prisma.classSection.findFirst({
        where: { id: dto.classSectionId, schoolId },
      });
      if (cs) {
        resolvedClassId = resolvedClassId || cs.className;
        resolvedSectionId = resolvedSectionId || cs.section;
      }
    }

    // 1. Resolve current academic year
    let currentYear = await prisma.academicYear.findFirst({
      where: { schoolId, isCurrent: true },
    });
    if (!currentYear) {
      currentYear = await prisma.academicYear.findFirst({
        where: { schoolId },
        orderBy: { createdAt: "desc" },
      });
    }

    const student = await studentRepository.create(schoolId, {
      admissionNo,
      firstName: dto.firstName,
      middleName: dto.middleName,
      lastName: dto.lastName,
      dob: dto.dob ? new Date(dto.dob) : undefined,
      gender: dto.gender,
      bloodGroup: dto.bloodGroup,
      nationality: dto.nationality,
      religion: dto.religion,
      category: dto.category,
      aadhaarNumber: dto.aadhaarNumber,
      rollNumber: dto.rollNumber,
      phone: dto.phone,
      email: dto.email || undefined,
      address: dto.address,
      city: dto.city,
      state: dto.state,
      postalCode: dto.postalCode,
      classId: resolvedClassId,
      sectionId: resolvedSectionId,
      classSectionId: dto.classSectionId || undefined,
      joiningAcademicYearId: dto.joiningAcademicYearId || currentYear?.id,
      joiningClassSectionId: dto.joiningClassSectionId || dto.classSectionId || undefined,
      guardianName: dto.guardianName,
      guardianPhone: dto.guardianPhone,
      guardianRelation: dto.guardianRelation,
      guardianEmail: dto.guardianEmail || undefined,
      fatherName: dto.fatherName,
      fatherPhone: dto.fatherPhone,
      fatherOccupation: dto.fatherOccupation,
      motherName: dto.motherName,
      motherPhone: dto.motherPhone,
      motherOccupation: dto.motherOccupation,
      emergencyContactName: dto.emergencyContactName,
      emergencyContactPhone: dto.emergencyContactPhone,
      emergencyContactRelation: dto.emergencyContactRelation,
      medicalConditions: dto.medicalConditions,
      allergies: dto.allergies,
      enrollmentToken,
      customFields: dto.customFields,
    });

    if (currentYear) {
      await studentRepository.createEnrollmentHistory(schoolId, {
        studentId: student.id,
        academicYearId: currentYear.id,
        className: resolvedClassId || "Unassigned",
        section: resolvedSectionId || "-",
        status: StudentStatus.ACTIVE,
      });

      // Auto-post fee charges for applicable class section fee structures
      await feeAutomationService.autoPostStudentFees(
        schoolId,
        student.id,
        currentYear.id,
        dto.classSectionId
      );
    }

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Student",
      entityId: student.id,
      after: { admissionNo: student.admissionNo, firstName: student.firstName, lastName: student.lastName },
    });

    return student;
  }

  async updateStudent(schoolId: string, id: string, dto: UpdateStudentDTO, actorId: string = "SYSTEM") {
    if ((dto as any).admissionNo !== undefined) {
      throw new ValidationError("Admission number is immutable and cannot be modified");
    }
    if ((dto as any).enrollmentToken !== undefined) {
      throw new ValidationError("Enrollment token is immutable and cannot be modified");
    }

    const student = await studentRepository.findById(schoolId, id);
    if (!student) {
      throw new NotFoundError("Student not found");
    }

    const { admissionNo: _adm, enrollmentToken: _tok, ...safeDto } = dto as any;

    let classId = safeDto.classId;
    let sectionId = safeDto.sectionId;
    if (safeDto.classSectionId !== undefined) {
      if (safeDto.classSectionId) {
        const cs = await prisma.classSection.findFirst({
          where: { id: safeDto.classSectionId, schoolId },
        });
        if (!cs) {
          throw new NotFoundError("Selected class section not found");
        }
        classId = cs.className;
        sectionId = cs.section;
      } else {
        classId = null;
        sectionId = null;
      }
    }

    const updateData: Record<string, any> = {
      ...(safeDto.firstName !== undefined ? { firstName: safeDto.firstName } : {}),
      ...(safeDto.middleName !== undefined ? { middleName: safeDto.middleName || null } : {}),
      ...(safeDto.lastName !== undefined ? { lastName: safeDto.lastName } : {}),
      ...(safeDto.dob !== undefined ? { dob: safeDto.dob ? new Date(safeDto.dob) : null } : {}),
      ...(safeDto.gender !== undefined ? { gender: safeDto.gender || null } : {}),
      ...(safeDto.bloodGroup !== undefined ? { bloodGroup: safeDto.bloodGroup || null } : {}),
      ...(safeDto.nationality !== undefined ? { nationality: safeDto.nationality || null } : {}),
      ...(safeDto.religion !== undefined ? { religion: safeDto.religion || null } : {}),
      ...(safeDto.category !== undefined ? { category: safeDto.category || null } : {}),
      ...(safeDto.aadhaarNumber !== undefined ? { aadhaarNumber: safeDto.aadhaarNumber || null } : {}),
      ...(safeDto.rollNumber !== undefined ? { rollNumber: safeDto.rollNumber || null } : {}),
      ...(safeDto.phone !== undefined ? { phone: safeDto.phone || null } : {}),
      ...(safeDto.email !== undefined ? { email: safeDto.email || null } : {}),
      ...(safeDto.address !== undefined ? { address: safeDto.address || null } : {}),
      ...(safeDto.city !== undefined ? { city: safeDto.city || null } : {}),
      ...(safeDto.state !== undefined ? { state: safeDto.state || null } : {}),
      ...(safeDto.postalCode !== undefined ? { postalCode: safeDto.postalCode || null } : {}),
      ...(safeDto.classSectionId !== undefined ? { classSectionId: safeDto.classSectionId || null } : {}),
      ...(classId !== undefined ? { classId } : {}),
      ...(sectionId !== undefined ? { sectionId } : {}),
      ...(safeDto.guardianName !== undefined ? { guardianName: safeDto.guardianName || null } : {}),
      ...(safeDto.guardianPhone !== undefined ? { guardianPhone: safeDto.guardianPhone || null } : {}),
      ...(safeDto.guardianRelation !== undefined ? { guardianRelation: safeDto.guardianRelation || null } : {}),
      ...(safeDto.guardianEmail !== undefined ? { guardianEmail: safeDto.guardianEmail || null } : {}),
      ...(safeDto.fatherName !== undefined ? { fatherName: safeDto.fatherName || null } : {}),
      ...(safeDto.fatherPhone !== undefined ? { fatherPhone: safeDto.fatherPhone || null } : {}),
      ...(safeDto.fatherOccupation !== undefined ? { fatherOccupation: safeDto.fatherOccupation || null } : {}),
      ...(safeDto.motherName !== undefined ? { motherName: safeDto.motherName || null } : {}),
      ...(safeDto.motherPhone !== undefined ? { motherPhone: safeDto.motherPhone || null } : {}),
      ...(safeDto.motherOccupation !== undefined ? { motherOccupation: safeDto.motherOccupation || null } : {}),
      ...(safeDto.emergencyContactName !== undefined ? { emergencyContactName: safeDto.emergencyContactName || null } : {}),
      ...(safeDto.emergencyContactPhone !== undefined ? { emergencyContactPhone: safeDto.emergencyContactPhone || null } : {}),
      ...(safeDto.emergencyContactRelation !== undefined ? { emergencyContactRelation: safeDto.emergencyContactRelation || null } : {}),
      ...(safeDto.medicalConditions !== undefined ? { medicalConditions: safeDto.medicalConditions || null } : {}),
      ...(safeDto.allergies !== undefined ? { allergies: safeDto.allergies || null } : {}),
      ...(safeDto.status !== undefined ? { status: safeDto.status as StudentStatus } : {}),
      ...(safeDto.customFields !== undefined ? { customFields: safeDto.customFields } : {}),
    };

    await studentRepository.update(schoolId, id, updateData);

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Student",
      entityId: id,
      before: { firstName: student.firstName, lastName: student.lastName, status: student.status, classSectionId: student.classSectionId },
      after: updateData,
    });

    return studentRepository.findById(schoolId, id);
  }

  async updateStudentStatus(schoolId: string, id: string, status: StudentStatus, actorId: string = "SYSTEM") {
    const student = await studentRepository.findById(schoolId, id);
    if (!student) {
      throw new NotFoundError("Student not found");
    }

    await studentRepository.update(schoolId, id, { status });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Student",
      entityId: id,
      before: { status: student.status },
      after: { status },
    });

    return studentRepository.findById(schoolId, id);
  }

  // --- Student Longitudinal History ---
  async getStudentHistory(schoolId: string, id: string, academicYearId?: string) {
    const student = await studentRepository.findById(schoolId, id);
    if (!student) {
      throw new NotFoundError("Student not found");
    }

    let currentYear = await prisma.academicYear.findFirst({
      where: { schoolId, isCurrent: true },
    });
    if (!currentYear) {
      currentYear = await prisma.academicYear.findFirst({ where: { schoolId } });
    }

    // Backfill opening enrollment if empty
    let enrollmentHistory = await studentRepository.getEnrollmentHistory(schoolId, id);
    if (enrollmentHistory.length === 0 && currentYear) {
      await studentRepository.createEnrollmentHistory(schoolId, {
        studentId: id,
        academicYearId: currentYear.id,
        className: student.classId || "Grade 10",
        section: student.sectionId || "A",
        status: student.status as any,
      });
      enrollmentHistory = await studentRepository.getEnrollmentHistory(schoolId, id);
    }

    let feeLedgers = await studentRepository.getFeeLedgers(schoolId, id, academicYearId);
    if (feeLedgers.length === 0 && currentYear) {
      const txs = await prisma.feeTransaction.findMany({ where: { schoolId, studentId: id } });
      for (const tx of txs) {
        await studentRepository.createFeeLedgerEntry(schoolId, {
          studentId: id,
          academicYearId: currentYear.id,
          term: "Annual",
          feeHead: "Fee Payment",
          amount: Number(tx.amount),
          type: FeeLedgerType.PAYMENT,
          receiptNo: tx.receiptNo,
          notes: `Payment via ${tx.mode}`,
        });
      }
      if (txs.length > 0) {
        feeLedgers = await studentRepository.getFeeLedgers(schoolId, id, academicYearId);
      }
    }

    const examHistory = await studentRepository.getExamHistory(schoolId, id);

    // Calculate derived balance from ledger (CHARGE - PAYMENT - DISCOUNT - WAIVER)
    let derivedBalance = 0;
    feeLedgers.forEach((entry) => {
      const amt = Number(entry.amount);
      if (entry.type === "CHARGE") {
        derivedBalance += amt;
      } else if (entry.type === "PAYMENT" || entry.type === "DISCOUNT" || entry.type === "WAIVER") {
        derivedBalance -= amt;
      }
    });

    return {
      student,
      enrollmentHistory,
      feeLedgers,
      examHistory,
      derivedBalance,
    };
  }

  async addFeeLedgerEntry(schoolId: string, id: string, dto: CreateFeeLedgerEntryDTO, actorId: string = "SYSTEM") {
    const student = await studentRepository.findById(schoolId, id);
    if (!student) throw new NotFoundError("Student not found");

    let resolvedYearId = dto.academicYearId;
    if (!resolvedYearId || resolvedYearId === "current") {
      const currentYear =
        (await prisma.academicYear.findFirst({ where: { schoolId, isCurrent: true } })) ||
        (await prisma.academicYear.findFirst({ where: { schoolId }, orderBy: { createdAt: "desc" } }));
      if (!currentYear) {
        throw new ValidationError("Please configure an Academic Year before posting fee ledger entries");
      }
      resolvedYearId = currentYear.id;
    } else {
      const year = await prisma.academicYear.findFirst({
        where: { id: resolvedYearId, schoolId },
        select: { id: true },
      });
      if (!year) {
        throw new NotFoundError("Academic year not found in this school");
      }
    }

    const created = await studentRepository.createFeeLedgerEntry(schoolId, {
      studentId: id,
      academicYearId: resolvedYearId,
      term: dto.term,
      feeHead: dto.feeHead,
      amount: dto.amount,
      type: dto.type,
      receiptNo: dto.receiptNo,
      notes: dto.notes,
    });

    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "StudentFeeLedger",
      entityId: created.id,
      after: { studentId: id, feeHead: dto.feeHead, amount: dto.amount, type: dto.type },
    });

    return this.getStudentHistory(schoolId, id, resolvedYearId);
  }

  async verifyEnrollmentToken(token: string) {
    const student = await studentRepository.findByToken(token);
    if (!student) {
      throw new NotFoundError("Valid student enrollment record not found for this token");
    }
    return {
      studentId: student.id,
      admissionNo: student.admissionNo,
      fullName: `${student.firstName} ${student.middleName ? student.middleName + " " : ""}${student.lastName}`,
      className: student.classSection ? `${student.classSection.className} - ${student.classSection.section}` : student.classId || "Unassigned",
      gender: student.gender,
      bloodGroup: student.bloodGroup,
      status: student.status,
      guardianName: student.guardianName,
      guardianPhone: student.guardianPhone,
      schoolName: student.school.name,
      verifiedAt: new Date().toISOString(),
      enrollmentToken: student.enrollmentToken,
    };
  }
}

export const studentService = new StudentService();
