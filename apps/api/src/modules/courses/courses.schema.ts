import { z } from "zod";

export const assignTeacherSubjectSchema = z.object({
  body: z.object({
    academicYearId: z.string().optional(),
    classId: z.string().min(1, "Class Section ID is required"),
    subjectId: z.string().min(1, "Subject ID is required"),
    teacherId: z.string().optional().nullable(),
  }),
});

export const updateTeacherSubjectSchema = z.object({
  body: z.object({
    academicYearId: z.string().optional(),
    classId: z.string().min(1).optional(),
    subjectId: z.string().min(1).optional(),
    teacherId: z.string().optional().nullable(),
  }),
});
