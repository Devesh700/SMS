import { z } from "zod";
import { AttendanceStatus } from "@school-erp/shared-types";

export const markAttendanceSchema = z.object({
  body: z.object({
    studentId: z.string().optional(),
    teacherId: z.string().optional(),
    date: z.string().min(1, "Date is required"),
    status: z.nativeEnum(AttendanceStatus),
  }),
});

export const bulkAttendanceSchema = z.object({
  body: z.object({
    date: z.string().min(1, "Date is required"),
    classId: z.string().optional(),
    sectionId: z.string().optional(),
    records: z.array(
      z.object({
        studentId: z.string().min(1),
        status: z.nativeEnum(AttendanceStatus),
      })
    ).min(1, "At least one attendance record is required"),
  }),
});

export const bulkTeacherAttendanceSchema = z.object({
  body: z.object({
    date: z.string().min(1, "Date is required"),
    records: z
      .array(
        z.object({
          teacherId: z.string().min(1, "Teacher ID is required"),
          status: z.nativeEnum(AttendanceStatus),
          leaveType: z.string().optional().nullable(),
        })
      )
      .min(1, "At least one teacher attendance record is required"),
  }),
});

export const queryAttendanceSchema = z.object({
  query: z.object({
    date: z.string().optional(),
    classId: z.string().optional(),
    sectionId: z.string().optional(),
    studentId: z.string().optional(),
    teacherId: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }),
});
