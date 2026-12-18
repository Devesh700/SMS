import { prisma } from "../../lib/prisma";
import { StudentStatus, StudentFilterDTO, FeeLedgerType } from "@school-erp/shared-types";
import { Prisma } from "@prisma/client";

export class StudentRepository {
  async findById(schoolId: string, id: string) {
    return prisma.student.findFirst({
      where: { id, schoolId },
      include: { classSection: true },
    });
  }

  async findByAdmissionNo(schoolId: string, admissionNo: string) {
    return prisma.student.findUnique({
      where: {
        schoolId_admissionNo: {
          schoolId,
          admissionNo,
        },
      },
    });
  }

  private buildFilterWhere(schoolId: string, filter?: StudentFilterDTO): Prisma.StudentWhereInput {
    const andClauses: Prisma.StudentWhereInput[] = [];

    if (filter?.classSectionId) {
      andClauses.push({ classSectionId: filter.classSectionId });
    } else if (filter?.classId) {
      andClauses.push({
        OR: [{ classId: filter.classId }, { classSectionId: filter.classId }],
      });
    }

    if (filter?.sectionId && !filter?.classSectionId) {
      andClauses.push({
        OR: [
          { sectionId: filter.sectionId },
          { classSection: { section: filter.sectionId } },
        ],
      });
    }

    if (filter?.search) {
      andClauses.push({
        OR: [
          { firstName: { contains: filter.search, mode: "insensitive" } },
          { lastName: { contains: filter.search, mode: "insensitive" } },
          { admissionNo: { contains: filter.search, mode: "insensitive" } },
          { guardianName: { contains: filter.search, mode: "insensitive" } },
          { phone: { contains: filter.search, mode: "insensitive" } },
          { guardianPhone: { contains: filter.search, mode: "insensitive" } },
        ],
      });
    }

    return {
      schoolId,
      ...(filter?.status ? { status: filter.status } : {}),
      ...(andClauses.length > 0 ? { AND: andClauses } : {}),
    };
  }

  async count(schoolId: string, filter?: StudentFilterDTO) {
    return prisma.student.count({ where: this.buildFilterWhere(schoolId, filter) });
  }

  async findMany(schoolId: string, filter?: StudentFilterDTO) {
    const page = filter?.page || 1;
    const limit = filter?.limit || 10;
    const skip = (page - 1) * limit;

    return prisma.student.findMany({
      where: this.buildFilterWhere(schoolId, filter),
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: { classSection: true },
    });
  }

  async create(
    schoolId: string,
    data: {
      admissionNo: string;
      firstName: string;
      middleName?: string;
      lastName: string;
      dob?: Date;
      gender?: string;
      bloodGroup?: string;
      nationality?: string;
      religion?: string;
      category?: string;
      aadhaarNumber?: string;
      rollNumber?: string;
      phone?: string;
      email?: string;
      address?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      classId?: string;
      sectionId?: string;
      classSectionId?: string;
      joiningAcademicYearId?: string;
      joiningClassSectionId?: string;
      guardianName?: string;
      guardianPhone?: string;
      guardianRelation?: string;
      guardianEmail?: string;
      fatherName?: string;
      fatherPhone?: string;
      fatherOccupation?: string;
      motherName?: string;
      motherPhone?: string;
      motherOccupation?: string;
      emergencyContactName?: string;
      emergencyContactPhone?: string;
      emergencyContactRelation?: string;
      medicalConditions?: string;
      allergies?: string;
      enrollmentToken?: string;
      customFields?: any;
    }
  ) {
    return prisma.student.create({
      data: {
        schoolId,
        admissionNo: data.admissionNo,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        dob: data.dob,
        gender: data.gender,
        bloodGroup: data.bloodGroup,
        nationality: data.nationality,
        religion: data.religion,
        category: data.category,
        aadhaarNumber: data.aadhaarNumber,
        rollNumber: data.rollNumber,
        phone: data.phone,
        email: data.email,
        address: data.address,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        classId: data.classId,
        sectionId: data.sectionId,
        classSectionId: data.classSectionId,
        joiningAcademicYearId: data.joiningAcademicYearId,
        joiningClassSectionId: data.joiningClassSectionId,
        guardianName: data.guardianName,
        guardianPhone: data.guardianPhone,
        guardianRelation: data.guardianRelation,
        guardianEmail: data.guardianEmail,
        fatherName: data.fatherName,
        fatherPhone: data.fatherPhone,
        fatherOccupation: data.fatherOccupation,
        motherName: data.motherName,
        motherPhone: data.motherPhone,
        motherOccupation: data.motherOccupation,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        emergencyContactRelation: data.emergencyContactRelation,
        medicalConditions: data.medicalConditions,
        allergies: data.allergies,
        enrollmentToken: data.enrollmentToken,
        customFields: data.customFields || Prisma.JsonNull,
      },
      include: { classSection: true },
    });
  }

  async findByToken(token: string) {
    return prisma.student.findUnique({
      where: { enrollmentToken: token },
      include: {
        school: true,
        classSection: true,
      },
    });
  }

  async update(
    schoolId: string,
    id: string,
    data: any
  ) {
    return prisma.student.updateMany({
      where: { id, schoolId },
      data: {
        ...data,
        customFields: data.customFields ? data.customFields : undefined,
      },
    });
  }

  async delete(schoolId: string, id: string) {
    return prisma.student.deleteMany({
      where: { id, schoolId },
    });
  }

  // --- History & Longitudinal Methods ---
  async getEnrollmentHistory(schoolId: string, studentId: string) {
    return prisma.studentEnrollmentHistory.findMany({
      where: { schoolId, studentId },
      include: { academicYear: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createEnrollmentHistory(
    schoolId: string,
    data: {
      studentId: string;
      academicYearId: string;
      className: string;
      section: string;
      status?: StudentStatus;
    }
  ) {
    return prisma.studentEnrollmentHistory.create({
      data: {
        schoolId,
        studentId: data.studentId,
        academicYearId: data.academicYearId,
        className: data.className,
        section: data.section,
        status: data.status || StudentStatus.ACTIVE,
      },
    });
  }

  async getFeeLedgers(schoolId: string, studentId: string, academicYearId?: string) {
    return prisma.studentFeeLedger.findMany({
      where: {
        schoolId,
        studentId,
        ...(academicYearId ? { academicYearId } : {}),
      },
      include: { academicYear: true },
      orderBy: { entryDate: "desc" },
    });
  }

  async createFeeLedgerEntry(
    schoolId: string,
    data: {
      studentId: string;
      academicYearId: string;
      term?: string;
      feeHead: string;
      amount: number;
      type: FeeLedgerType;
      receiptNo?: string;
      notes?: string;
    }
  ) {
    return prisma.studentFeeLedger.create({
      data: {
        schoolId,
        studentId: data.studentId,
        academicYearId: data.academicYearId,
        term: data.term || "Annual",
        feeHead: data.feeHead,
        amount: data.amount,
        type: data.type,
        receiptNo: data.receiptNo,
        notes: data.notes,
      },
    });
  }

  async getExamHistory(schoolId: string, studentId: string) {
    return prisma.examResult.findMany({
      where: { schoolId, studentId },
      include: {
        exam: {
          include: { academicYear: true },
        },
        subject: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }
}

export const studentRepository = new StudentRepository();
