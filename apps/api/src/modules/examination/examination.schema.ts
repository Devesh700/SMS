import { z } from "zod";

export const createExamSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Exam name is required"),
    academicYearId: z.string().min(1, "Academic year is required"),
    term: z.string().optional().nullable(),
    examType: z.string().optional().default("OTHER"),
    weightage: z.coerce.number().min(0).max(100).optional().nullable(),
  }),
});

export const updateExamSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    academicYearId: z.string().min(1).optional(),
    term: z.string().optional().nullable(),
    examType: z.string().optional(),
    weightage: z.coerce.number().min(0).max(100).optional().nullable(),
  }),
});

export const enterMarksSchema = z.object({
  body: z
    .object({
      examId: z.string().min(1, "Exam ID is required"),
      studentId: z.string().min(1, "Student ID is required"),
      subjectId: z.string().min(1, "Subject ID is required"),
      marksObtained: z.coerce.number().min(0),
      maxMarks: z.coerce.number().positive("Max marks must be positive"),
    })
    .refine((d) => d.marksObtained <= d.maxMarks, {
      message: "Marks obtained cannot exceed maximum marks",
      path: ["marksObtained"],
    }),
});

export const updateMarksSchema = z.object({
  body: z
    .object({
      marksObtained: z.coerce.number().min(0),
      maxMarks: z.coerce.number().positive("Max marks must be positive"),
    })
    .refine((d) => d.marksObtained <= d.maxMarks, {
      message: "Marks obtained cannot exceed maximum marks",
      path: ["marksObtained"],
    }),
});

export const queryExamResultsSchema = z.object({
  query: z.object({
    examId: z.string().optional(),
    studentId: z.string().optional(),
    subjectId: z.string().optional(),
  }),
});
