import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DIRECT_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16, "JWT_ACCESS_SECRET must be at least 16 characters"),
  JWT_REFRESH_SECRET: z.string().min(16, "JWT_REFRESH_SECRET must be at least 16 characters"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).optional(),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  if (process.env.NODE_ENV === "production") {
    console.error("❌ Invalid environment variables:", _env.error.format());
    throw new Error("Invalid environment configuration");
  }
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 4000,
  DATABASE_URL: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/school_erp",
  DIRECT_URL: process.env.DIRECT_URL || process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/school_erp",
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "super-secret-access-token-key-change-in-prod",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "super-secret-refresh-token-key-change-in-prod",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "http://localhost:3000",
  COOKIE_SAME_SITE: process.env.COOKIE_SAME_SITE as "lax" | "strict" | "none" | undefined,
};
