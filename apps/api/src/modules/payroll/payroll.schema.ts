import { z } from "zod";
import { PayrollStatus } from "@school-erp/shared-types";

export const createPayrollSchema = z.object({
  body: z.object({
    teacherId: z.string().min(1, "Teacher ID is required"),
    month: z.coerce.number().int().min(1).max(12),
    year: z.coerce.number().int().min(2020),
    basic: z.coerce.number().positive("Basic pay must be positive"),
    allowances: z.record(z.coerce.number()).optional().default({}),
    deductions: z.record(z.coerce.number()).optional().default({}),
  }),
});

export const runPayrollBatchSchema = z.object({
  body: z.object({
    month: z.coerce.number().int().min(1).max(12),
    year: z.coerce.number().int().min(2020),
  }),
});

export const updatePayrollStatusSchema = z.object({
  body: z
    .object({
      status: z.nativeEnum(PayrollStatus),
      voucherNumber: z.any().optional(),
      gstInvoiceNumber: z.any().optional(),
    })
    .refine((d) => d.voucherNumber === undefined && d.gstInvoiceNumber === undefined, {
      message: "Payroll voucher and GST invoice numbers are immutable and cannot be modified",
      path: ["voucherNumber"],
    }),
});

export const queryPayrollSchema = z.object({
  query: z.object({
    month: z.string().transform(Number).optional(),
    year: z.string().transform(Number).optional(),
    teacherId: z.string().optional(),
  }),
});
