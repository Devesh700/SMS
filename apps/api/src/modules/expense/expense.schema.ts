import { z } from "zod";
import { ExpenseStatus } from "@school-erp/shared-types";

export const createExpenseSchema = z.object({
  body: z.object({
    category: z.string().min(1, "Category is required"),
    vendor: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    invoiceNumber: z.string().optional().nullable(),
    paymentMode: z.string().optional().nullable(),
    amount: z.coerce.number().positive("Amount must be positive"),
    incurredAt: z.string().min(1, "Incurred date is required"),
  }),
});

export const updateExpenseSchema = z.object({
  body: z.object({
    category: z.string().min(1).optional(),
    vendor: z.string().optional().nullable(),
    description: z.string().optional().nullable(),
    invoiceNumber: z.string().optional().nullable(),
    paymentMode: z.string().optional().nullable(),
    amount: z.coerce.number().positive("Amount must be positive").optional(),
    incurredAt: z.string().min(1).optional(),
  }),
});

export const updateExpenseStatusSchema = z.object({
  body: z.object({
    status: z.nativeEnum(ExpenseStatus),
  }),
});

export const queryExpenseSchema = z.object({
  query: z.object({
    category: z.string().optional(),
    status: z.nativeEnum(ExpenseStatus).optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }),
});
