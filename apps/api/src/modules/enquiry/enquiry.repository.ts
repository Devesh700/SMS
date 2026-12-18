import { prisma } from "../../lib/prisma";

export class EnquiryRepository {
  async findById(schoolId: string, id: string) {
    return prisma.enquiry.findFirst({
      where: { id, schoolId },
    });
  }

  async createEnquiry(
    schoolId: string,
    data: {
      name: string;
      parentName?: string | null;
      phone: string;
      email?: string | null;
      gradeApplying?: string | null;
      source?: string | null;
      notes?: string | null;
      followUpAt?: Date | null;
    }
  ) {
    return prisma.enquiry.create({
      data: {
        schoolId,
        name: data.name,
        parentName: data.parentName || null,
        phone: data.phone,
        email: data.email || null,
        gradeApplying: data.gradeApplying || null,
        source: data.source || "WALK_IN",
        notes: data.notes || null,
        status: "NEW",
        followUpAt: data.followUpAt || null,
      },
    });
  }

  async getEnquiries(schoolId: string, status?: string) {
    return prisma.enquiry.findMany({
      where: {
        schoolId,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateEnquiry(
    id: string,
    data: {
      name?: string;
      parentName?: string | null;
      phone?: string;
      email?: string | null;
      gradeApplying?: string | null;
      source?: string | null;
      notes?: string | null;
      followUpAt?: Date | null;
      status?: string;
      convertedStudentId?: string | null;
    }
  ) {
    return prisma.enquiry.update({
      where: { id },
      data,
    });
  }

  async updateEnquiryStatus(schoolId: string, id: string, status: string, convertedStudentId?: string) {
    return prisma.enquiry.updateMany({
      where: { id, schoolId },
      data: {
        status,
        ...(convertedStudentId ? { convertedStudentId } : {}),
      },
    });
  }
}

export const enquiryRepository = new EnquiryRepository();
