import { prisma } from "../../lib/prisma";
import { Role } from "@prisma/client";

export class AuthRepository {
  async findSchoolByCode(code: string) {
    return prisma.school.findUnique({
      where: { code },
    });
  }

  async findUserByEmailAndSchool(schoolId: string, email: string) {
    return prisma.user.findUnique({
      where: {
        schoolId_email: {
          schoolId,
          email,
        },
      },
      include: {
        school: true,
      },
    });
  }

  async findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: {
        school: true,
      },
    });
  }

  async updateRefreshToken(userId: string, refreshToken: string | null) {
    return prisma.user.update({
      where: { id: userId },
      data: { refreshToken },
    });
  }

  async createUser(data: { schoolId: string; email: string; passwordHash: string; role: Role }) {
    return prisma.user.create({
      data: {
        schoolId: data.schoolId,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
      },
      include: {
        school: true,
      },
    });
  }
}

export const authRepository = new AuthRepository();
