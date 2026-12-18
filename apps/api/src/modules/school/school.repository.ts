import { prisma } from "../../lib/prisma";

export class SchoolRepository {
  async findById(id: string) {
    return prisma.school.findUnique({
      where: { id },
    });
  }

  async findByCode(code: string) {
    return prisma.school.findUnique({
      where: { code },
    });
  }

  async createSchool(data: {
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
  }) {
    return prisma.school.create({
      data: {
        name: data.name,
        code: data.code,
        timezone: data.timezone || "Asia/Kolkata",
        academicYearStart: data.academicYearStart || 4,
        gstin: data.gstin ?? null,
        gstRegistered: data.gstRegistered ?? false,
        address: data.address ?? null,
        city: data.city ?? null,
        state: data.state ?? null,
        postalCode: data.postalCode ?? null,
        phone: data.phone ?? null,
        email: data.email || null,
        website: data.website ?? null,
        board: data.board ?? null,
        affiliationNo: data.affiliationNo ?? null,
        udiseCode: data.udiseCode ?? null,
        principalName: data.principalName ?? null,
      },
    });
  }

  async updateSchool(
    id: string,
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
    }
  ) {
    return prisma.school.update({
      where: { id },
      data,
    });
  }
  async findAll() {
    return prisma.school.findMany({
      orderBy: { createdAt: "desc" },
    });
  }
}

export const schoolRepository = new SchoolRepository();
