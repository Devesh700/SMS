import { z } from "zod";

export const createTeacherSchema = z.object({
  body: z.object({
    employeeId: z.string().optional().nullable(),
    firstName: z.string().min(1, "First name is required"),
    middleName: z.string().optional().nullable(),
    lastName: z.string().min(1, "Last name is required"),
    phone: z.string().optional().nullable(),
    email: z.string().email().optional().or(z.literal("")).nullable(),
    dob: z.string().optional().nullable(),
    gender: z.string().optional().nullable(),
    bloodGroup: z.string().optional().nullable(),
    department: z.string().optional().nullable(),
    designation: z.string().optional().nullable(),
    employmentType: z.string().optional().nullable(),
    status: z.string().optional().nullable(),
    qualification: z.string().optional().nullable(),
    experienceYears: z.coerce.number().min(0).optional().nullable(),
    joinDate: z.string().optional().nullable(),
    panNumber: z.string().optional().nullable(),
    aadhaarNumber: z.string().optional().nullable(),
    bankName: z.string().optional().nullable(),
    bankAccountNo: z.string().optional().nullable(),
    ifscCode: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    state: z.string().optional().nullable(),
    postalCode: z.string().optional().nullable(),
    emergencyContactName: z.string().optional().nullable(),
    emergencyContactPhone: z.string().optional().nullable(),
    emergencyContactRelation: z.string().optional().nullable(),
    createAccount: z.boolean().optional().default(false),
    customFields: z.record(z.any()).optional(),
  }),
});

export const updateTeacherSchema = z.object({
  body: z
    .object({
      firstName: z.string().min(1).optional(),
      middleName: z.string().optional().nullable(),
      lastName: z.string().min(1).optional(),
      phone: z.string().optional().nullable(),
      email: z.string().email("Invalid email").optional().or(z.literal("")).nullable(),
      dob: z.string().optional().nullable(),
      gender: z.string().optional().nullable(),
      bloodGroup: z.string().optional().nullable(),
      department: z.string().optional().nullable(),
      designation: z.string().optional().nullable(),
      employmentType: z.string().optional().nullable(),
      status: z.string().optional().nullable(),
      qualification: z.string().optional().nullable(),
      experienceYears: z.coerce.number().min(0).optional().nullable(),
      joinDate: z.string().optional().nullable(),
      panNumber: z.string().optional().nullable(),
      aadhaarNumber: z.string().optional().nullable(),
      bankName: z.string().optional().nullable(),
      bankAccountNo: z.string().optional().nullable(),
      ifscCode: z.string().optional().nullable(),
      address: z.string().optional().nullable(),
      city: z.string().optional().nullable(),
      state: z.string().optional().nullable(),
      postalCode: z.string().optional().nullable(),
      emergencyContactName: z.string().optional().nullable(),
      emergencyContactPhone: z.string().optional().nullable(),
      emergencyContactRelation: z.string().optional().nullable(),
      customFields: z.record(z.any()).optional(),
      employeeId: z.any().optional(),
    })
    .refine((data) => data.employeeId === undefined, {
      message: "Employee ID is immutable once assigned and cannot be modified",
      path: ["employeeId"],
    }),
});

export const createQualificationSchema = z.object({
  body: z.object({
    degree: z.string().min(1, "Degree is required"),
    institution: z.string().optional().nullable(),
    yearObtained: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  }),
});

export const updateQualificationSchema = z.object({
  body: z.object({
    degree: z.string().min(1).optional(),
    institution: z.string().optional().nullable(),
    yearObtained: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  }),
});

export const createSalaryRevisionSchema = z.object({
  body: z.object({
    effectiveFrom: z.string().min(1, "Effective date is required"),
    basic: z.coerce.number().nonnegative("Basic salary must be non-negative"),
    allowances: z.record(z.coerce.number()).optional().default({}),
    deductions: z.record(z.coerce.number()).optional().default({}),
    notes: z.string().optional().nullable(),
  }),
});

export const queryTeacherSchema = z.object({
  query: z.object({
    search: z.string().optional(),
    page: z.string().transform(Number).optional(),
    limit: z.string().transform(Number).optional(),
  }),
});
