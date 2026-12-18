import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { authRepository } from "./auth.repository";
import { NotFoundError, UnauthorizedError, ConflictError } from "../../middleware/errors";
import { Role } from "@school-erp/shared-types";
import { Role as PrismaRole } from "@prisma/client";

import { env } from "../../lib/env";

export class AuthService {
  private accessSecret = env.JWT_ACCESS_SECRET;
  private refreshSecret = env.JWT_REFRESH_SECRET;

  async login(schoolCode: string, email: string, pass: string) {
    const school = await authRepository.findSchoolByCode(schoolCode);
    if (!school) {
      throw new NotFoundError("School with provided code not found");
    }

    const user = await authRepository.findUserByEmailAndSchool(school.id, email);
    if (!user || !user.isActive) {
      throw new UnauthorizedError("Invalid credentials or account deactivated");
    }

    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError("Invalid credentials");
    }

    const payload = {
      userId: user.id,
      schoolId: user.schoolId,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, this.accessSecret, { expiresIn: "15m" });
    const refreshToken = jwt.sign(payload, this.refreshSecret, { expiresIn: "7d" });

    await authRepository.updateRefreshToken(user.id, refreshToken);

    return {
      user: {
        id: user.id,
        schoolId: user.schoolId,
        email: user.email,
        role: user.role as Role,
        school: user.school,
      },
      accessToken,
      refreshToken,
    };
  }

  async refreshToken(token: string) {
    let payload: any;
    try {
      payload = jwt.verify(token, this.refreshSecret);
    } catch {
      throw new UnauthorizedError("Invalid or expired refresh token");
    }

    const user = await authRepository.findUserById(payload.userId);
    if (!user || user.refreshToken !== token || !user.isActive) {
      // Possible token theft / reuse! Invalidate token
      if (user) {
        await authRepository.updateRefreshToken(user.id, null);
      }
      throw new UnauthorizedError("Security alert: token revoked due to invalid session state");
    }

    const newPayload = {
      userId: user.id,
      schoolId: user.schoolId,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(newPayload, this.accessSecret, { expiresIn: "15m" });
    const newRefreshToken = jwt.sign(newPayload, this.refreshSecret, { expiresIn: "7d" });

    await authRepository.updateRefreshToken(user.id, newRefreshToken);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(userId: string) {
    await authRepository.updateRefreshToken(userId, null);
  }

  async getCurrentUser(userId: string) {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    return {
      id: user.id,
      schoolId: user.schoolId,
      email: user.email,
      role: user.role as Role,
      school: user.school,
    };
  }

  async createUser(schoolId: string, email: string, pass: string, role: Role) {
    const existing = await authRepository.findUserByEmailAndSchool(schoolId, email);
    if (existing) {
      throw new ConflictError("User with this email already exists in this school");
    }

    const passwordHash = await bcrypt.hash(pass, 10);
    const user = await authRepository.createUser({
      schoolId,
      email,
      passwordHash,
      role: role as PrismaRole,
    });

    return {
      id: user.id,
      schoolId: user.schoolId,
      email: user.email,
      role: user.role as Role,
      createdAt: user.createdAt,
    };
  }
}

export const authService = new AuthService();
