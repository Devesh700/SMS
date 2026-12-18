import { z } from "zod";

export const uploadImportSchema = z.object({
  body: z.object({
    module: z.enum(["student", "teacher", "book", "enquiry"]),
    rawCsv: z.string().min(1, "CSV data cannot be empty"),
  }),
});

export const mapColumnsSchema = z.object({
  body: z.object({
    jobId: z.string().min(1, "Job ID is required"),
    mapping: z.record(z.string(), z.string()),
  }),
});

export const executeImportSchema = z.object({
  body: z.object({
    jobId: z.string().min(1, "Job ID is required"),
  }),
});

