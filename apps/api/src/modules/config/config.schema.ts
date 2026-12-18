import { z } from "zod";

export const createAcademicYearSchema = z.object({
  body: z.object({
    label: z.string().min(1, "Label is required (e.g. 2025-2026)"),
    startDate: z.string().datetime({ message: "Invalid ISO date string" }),
    endDate: z.string().datetime({ message: "Invalid ISO date string" }),
    isCurrent: z.boolean().optional().default(false),
  }),
});

export const updateAcademicYearSchema = z.object({
  body: z.object({
    label: z.string().min(1).optional(),
    startDate: z.string().datetime({ message: "Invalid ISO date string" }).optional(),
    endDate: z.string().datetime({ message: "Invalid ISO date string" }).optional(),
    isCurrent: z.boolean().optional(),
  }),
});

export const createClassSectionSchema = z.object({
  body: z.object({
    className: z.string().min(1, "Class name is required (e.g. Grade 10)"),
    section: z.string().min(1, "Section is required (e.g. A)"),
    academicYearId: z.string().min(1, "Academic year ID is required"),
    classTeacherId: z.string().optional().nullable(),
  }),
});

export const updateClassSectionSchema = z.object({
  body: z.object({
    className: z.string().min(1).optional(),
    section: z.string().min(1).optional(),
    academicYearId: z.string().min(1).optional(),
    classTeacherId: z.string().optional().nullable(),
  }),
});

export const createSubjectSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Subject name is required"),
    code: z.string().optional().nullable(),
    type: z.string().optional(),
    description: z.string().optional().nullable(),
  }),
});

export const updateSubjectSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    code: z.string().optional().nullable(),
    type: z.string().optional(),
    description: z.string().optional().nullable(),
  }),
});
