import { z } from "zod";
import { Role } from "@school-erp/shared-types";

export const loginSchema = z.object({
  body: z.object({
    schoolCode: z.string().min(1, "School code is required"),
    email: z.string().email("Invalid email format"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  }),
});

export const registerSuperAdminSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    schoolName: z.string().min(2),
    schoolCode: z.string().min(2),
  }),
});

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    role: z.nativeEnum(Role),
  }),
});
