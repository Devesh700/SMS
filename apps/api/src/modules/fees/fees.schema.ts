import { z } from "zod";
import { FeeMode } from "@school-erp/shared-types";

export const createFeeHeadSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Fee head name is required"),
    code: z.string().min(1, "Fee head code is required"),
    category: z.string().optional().default("ACADEMIC"),
    frequency: z.string().optional().default("ANNUAL"),
    isRefundable: z.boolean().optional().default(false),
    taxable: z.boolean().optional().default(false),
    gstRate: z.coerce.number().min(0).optional().default(0),
    ledgerAccountCode: z.string().optional().nullable(),
    dueDateRule: z.string().optional().nullable(),
    lateFinePerDay: z.coerce.number().min(0).optional().default(0),
    description: z.string().optional().nullable(),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateFeeHeadSchema = z.object({
  body: z
    .object({
      name: z.string().min(1).optional(),
      category: z.string().optional(),
      frequency: z.string().optional(),
      isRefundable: z.boolean().optional(),
      taxable: z.boolean().optional(),
      gstRate: z.coerce.number().min(0).optional(),
      ledgerAccountCode: z.string().optional().nullable(),
      dueDateRule: z.string().optional().nullable(),
      lateFinePerDay: z.coerce.number().min(0).optional(),
      description: z.string().optional().nullable(),
      isActive: z.boolean().optional(),
      code: z.any().optional(),
    })
    .refine((d) => d.code === undefined, {
      message: "Fee head code is immutable and cannot be changed",
      path: ["code"],
    }),
});

export const createFeeStructureSchema = z.object({
  body: z.object({
    feeHead: z.string().min(1, "Fee head is required"),
    amount: z.coerce.number().positive("Amount must be positive"),
    classId: z.string().optional().nullable(),
    classSectionId: z.string().optional().nullable(),
    academicYearId: z.string().min(1, "Academic year is required"),
  }),
});

export const updateFeeStructureSchema = z.object({
  body: z.object({
    feeHead: z.string().min(1).optional(),
    amount: z.coerce.number().positive("Amount must be positive").optional(),
    classId: z.string().optional().nullable(),
    classSectionId: z.string().optional().nullable(),
    academicYearId: z.string().min(1).optional(),
  }),
});

export const createDiscountSchema = z.object({
  body: z.object({
    studentId: z.string().min(1, "Student ID is required"),
    academicYearId: z.string().optional(),
    feeHead: z.string().min(1, "Fee head is required"),
    discountType: z.enum(["PERCENTAGE", "FLAT"]),
    value: z.coerce.number().positive("Discount value must be positive"),
    reason: z.string().optional().nullable(),
  }),
});

export const cancelReceiptSchema = z.object({
  body: z.object({
    cancelledReason: z.string().min(1, "Cancellation reason is required"),
  }),
});

export const collectFeeSchema = z.object({
  body: z.object({
    studentId: z.string().min(1, "Student ID is required"),
    amount: z.coerce.number().positive("Amount must be positive"),
    mode: z.nativeEnum(FeeMode),
    feeHead: z.string().optional(),
    idempotencyKey: z.string().optional(),
  }),
});

export const queryFeesSchema = z.object({
  query: z.object({
    studentId: z.string().optional(),
    academicYearId: z.string().optional(),
    classId: z.string().optional(),
  }),
});
