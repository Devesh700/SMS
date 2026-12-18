import { z } from "zod";

const optionalDateStr = z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional().nullable();

export const createEnquirySchema = z.object({
  body: z.object({
    name: z.string().min(1, "Applicant name is required"),
    parentName: z.string().optional().nullable(),
    phone: z.string().min(1, "Phone number is required"),
    email: z.string().email("Invalid email").optional().or(z.literal("")).nullable(),
    gradeApplying: z.string().optional().nullable(),
    source: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    followUpAt: optionalDateStr,
  }),
});

export const updateEnquirySchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    parentName: z.string().optional().nullable(),
    phone: z.string().min(1).optional(),
    email: z.string().email("Invalid email").optional().or(z.literal("")).nullable(),
    gradeApplying: z.string().optional().nullable(),
    source: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    followUpAt: optionalDateStr,
    status: z.enum(["NEW", "CONTACTED", "VISITED", "ADMITTED", "LOST"]).optional(),
    convertedStudentId: z.string().optional().nullable(),
  }),
});

export const updateEnquiryStatusSchema = z.object({
  body: z.object({
    status: z.enum(["NEW", "CONTACTED", "VISITED", "ADMITTED", "LOST"]),
    convertedStudentId: z.string().optional().nullable(),
  }),
});
