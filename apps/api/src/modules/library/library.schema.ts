import { z } from "zod";

export const createBookSchema = z.object({
  body: z.object({
    title: z.string().min(1, "Title is required"),
    author: z.string().optional().nullable(),
    isbn: z.string().optional().nullable(),
    category: z.string().optional().nullable(),
    publisher: z.string().optional().nullable(),
    shelfLocation: z.string().optional().nullable(),
    totalCopies: z.coerce.number().int().min(1, "Total copies must be at least 1"),
  }),
});

export const updateBookSchema = z.object({
  body: z.object({
    title: z.string().min(1).optional(),
    author: z.string().optional().nullable(),
    isbn: z.string().optional().nullable(),
    category: z.string().optional().nullable(),
    publisher: z.string().optional().nullable(),
    shelfLocation: z.string().optional().nullable(),
    totalCopies: z.coerce.number().int().min(1, "Total copies must be at least 1").optional(),
  }),
});

export const issueBookSchema = z.object({
  body: z.object({
    bookId: z.string().min(1, "Book ID is required"),
    studentId: z.string().min(1, "Student ID is required"),
    dueAt: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  }),
});

export const returnBookSchema = z.object({
  body: z.object({
    issueId: z.string().min(1, "Issue ID is required"),
  }),
});
