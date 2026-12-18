import { z } from "zod";
import { StudentStatus, FeeLedgerType } from "@school-erp/shared-types";

export const createStudentSchema = z.object({
  body: z.object({
    firstName: z.string().min(1, "First name is required"),
    middleName: z.string().optional().nullable(),
    lastName: z.string().min(1, "Last name is required"),
    admissionNo: z.string().optional(),
    dob: z.string().optional().nullable(),
    gender: z.string().optional().nullable(),
    bloodGroup: z.string().optional().nullable(),
    nationality: z.string().optional().nullable(),
    religion: z.string().optional().nullable(),
    category: z.string().optional().nullable(),
    aadhaarNumber: z.string().optional().nullable(),
    rollNumber: z.string().optional().nullable(),
    phone: z.string().optional().nullable(),
    email: z.string().email().optional().or(z.literal("")).nullable(),
    address: z.string().optional().nullable(),
    city: z.string().optional().nullable(),
    state: z.string().optional().nullable(),
    postalCode: z.string().optional().nullable(),
    classId: z.string().optional().nullable(),
    sectionId: z.string().optional().nullable(),
    classSectionId: z.string().optional().nullable(),
    joiningAcademicYearId: z.string().optional().nullable(),
    joiningClassSectionId: z.string().optional().nullable(),
    guardianName: z.string().optional().nullable(),
    guardianPhone: z.string().optional().nullable(),
    guardianRelation: z.string().optional().nullable(),
    guardianEmail: z.string().email().optional().or(z.literal("")).nullable(),
    fatherName: z.string().optional().nullable(),
    fatherPhone: z.string().optional().nullable(),
    fatherOccupation: z.string().optional().nullable(),
    motherName: z.string().optional().nullable(),
    motherPhone: z.string().optional().nullable(),
    motherOccupation: z.string().optional().nullable(),
    emergencyContactName: z.string().optional().nullable(),
    emergencyContactPhone: z.string().optional().nullable(),
    emergencyContactRelation: z.string().optional().nullable(),
    medicalConditions: z.string().optional().nullable(),
    allergies: z.string().optional().nullable(),
    customFields: z.record(z.any()).optional(),
  }),
});

export const updateStudentSchema = z.object({
  body: z
    .object({
      firstName: z.string().min(1).optional(),
      middleName: z.string().optional().nullable(),
      lastName: z.string().min(1).optional(),
      dob: z.string().optional().nullable(),
      gender: z.string().optional().nullable(),
      bloodGroup: z.string().optional().nullable(),
      nationality: z.string().optional().nullable(),
      religion: z.string().optional().nullable(),
      category: z.string().optional().nullable(),
      aadhaarNumber: z.string().optional().nullable(),
      rollNumber: z.string().optional().nullable(),
      phone: z.string().optional().nullable(),
      email: z.string().email("Invalid email").optional().or(z.literal("")).nullable(),
      address: z.string().optional().nullable(),
      city: z.string().optional().nullable(),
      state: z.string().optional().nullable(),
      postalCode: z.string().optional().nullable(),
      classId: z.string().optional().nullable(),
      sectionId: z.string().optional().nullable(),
      classSectionId: z.string().optional().nullable(),
      guardianName: z.string().optional().nullable(),
      guardianPhone: z.string().optional().nullable(),
      guardianRelation: z.string().optional().nullable(),
      guardianEmail: z.string().email("Invalid guardian email").optional().or(z.literal("")).nullable(),
      fatherName: z.string().optional().nullable(),
      fatherPhone: z.string().optional().nullable(),
      fatherOccupation: z.string().optional().nullable(),
      motherName: z.string().optional().nullable(),
      motherPhone: z.string().optional().nullable(),
      motherOccupation: z.string().optional().nullable(),
      emergencyContactName: z.string().optional().nullable(),
      emergencyContactPhone: z.string().optional().nullable(),
      emergencyContactRelation: z.string().optional().nullable(),
      medicalConditions: z.string().optional().nullable(),
      allergies: z.string().optional().nullable(),
      status: z.nativeEnum(StudentStatus).optional(),
      customFields: z.record(z.any()).optional(),
      admissionNo: z.any().optional(),
      enrollmentToken: z.any().optional(),
    })
    .refine((data) => data.admissionNo === undefined, {
      message: "Admission number is immutable and cannot be modified",
      path: ["admissionNo"],
    })
    .refine((data) => data.enrollmentToken === undefined, {
      message: "Enrollment token is immutable and cannot be modified",
      path: ["enrollmentToken"],
    }),
});

export const updateStudentStatusSchema = z.object({
  body: z.object({
    status: z.nativeEnum(StudentStatus),
  }),
});

export const createFeeLedgerEntrySchema = z.object({
  body: z.object({
    academicYearId: z.string().optional(),
    term: z.string().optional(),
    feeHead: z.string().min(1, "Fee head is required"),
    amount: z.coerce.number().positive("Amount must be positive"),
    type: z.nativeEnum(FeeLedgerType),
    receiptNo: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export const queryStudentSchema = z.object({
  query: z.object({
    search: z.string().optional(),
    classId: z.string().optional(),
    sectionId: z.string().optional(),
    classSectionId: z.string().optional(),
    status: z.nativeEnum(StudentStatus).optional(),
    page: z.string().transform(Number).optional(),
    limit: z.string().transform(Number).optional(),
  }),
});
