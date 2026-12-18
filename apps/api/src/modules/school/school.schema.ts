import { z } from "zod";

const optionalStr = z.string().optional().nullable();

export const registerSchoolSchema = z.object({
  body: z.object({
    name: z.string().min(2, "School name must be at least 2 characters"),
    code: z.string().min(2, "School code must be at least 2 characters"),
    timezone: z.string().optional().default("Asia/Kolkata"),
    academicYearStart: z.coerce.number().int().min(1).max(12).optional().default(4),
    gstin: optionalStr,
    gstRegistered: z.boolean().optional().default(false),
    address: optionalStr,
    city: optionalStr,
    state: optionalStr,
    postalCode: optionalStr,
    phone: optionalStr,
    email: z.string().email("Invalid school email").optional().or(z.literal("")).nullable(),
    website: optionalStr,
    board: optionalStr,
    affiliationNo: optionalStr,
    udiseCode: optionalStr,
    principalName: optionalStr,
    adminEmail: z.string().email("Invalid admin email"),
    adminPassword: z.string().min(6, "Password must be at least 6 characters"),
  }),
});

export const updateSchoolSchema = z.object({
  body: z
    .object({
      name: z.string().min(2).optional(),
      timezone: z.string().optional(),
      academicYearStart: z.coerce.number().int().min(1).max(12).optional(),
      gstin: optionalStr,
      gstRegistered: z.boolean().optional(),
      address: optionalStr,
      city: optionalStr,
      state: optionalStr,
      postalCode: optionalStr,
      phone: optionalStr,
      email: z.string().email("Invalid school email").optional().or(z.literal("")).nullable(),
      website: optionalStr,
      board: optionalStr,
      affiliationNo: optionalStr,
      udiseCode: optionalStr,
      principalName: optionalStr,
      code: z.any().optional(),
    })
    .refine((data) => data.code === undefined, {
      message: "School code is immutable and cannot be changed",
      path: ["code"],
    }),
});
