import { attendanceRepository } from "./attendance.repository";
import { auditService } from "../audit/audit.service";
import { AttendanceStatus, AttendanceFilterDTO, BulkAttendanceDTO, AttendanceSummaryDTO } from "@school-erp/shared-types";
import { NotFoundError, ValidationError } from "../../middleware/errors";
import { prisma } from "../../lib/prisma";

export class AttendanceService {
  private normalizeDate(dateStr: string): Date {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) {
      throw new ValidationError("Invalid attendance date format");
    }
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }

  async markSingleAttendance(
    schoolId: string,
    studentId: string | undefined,
    teacherId: string | undefined,
    dateStr: string,
    status: AttendanceStatus,
    markedBy: string
  ) {
    const date = this.normalizeDate(dateStr);
    if (studentId) {
      const student = await prisma.student.findFirst({ where: { id: studentId, schoolId }, select: { id: true } });
      if (!student) {
        throw new NotFoundError("Student not found in this school");
      }
      const res = await attendanceRepository.upsertStudentAttendance(schoolId, studentId, date, status, markedBy);
      await auditService.recordAudit({
        schoolId,
        actorId: markedBy,
        action: "UPDATE",
        entity: "StudentAttendance",
        entityId: studentId,
        after: { date: dateStr, status },
      });
      return res;
    }
    throw new ValidationError("Student ID is required for marking attendance");
  }

  async bulkMarkStudentAttendance(schoolId: string, dto: BulkAttendanceDTO, markedBy: string) {
    const date = this.normalizeDate(dto.date);
    const uniqueStudentIds = Array.from(new Set(dto.records.map((r) => r.studentId)));
    const foundStudents = await prisma.student.findMany({
      where: { id: { in: uniqueStudentIds }, schoolId },
      select: { id: true },
    });
    if (foundStudents.length !== uniqueStudentIds.length) {
      throw new NotFoundError("One or more students were not found in this school");
    }

    const res = await attendanceRepository.bulkUpsertStudentAttendance(schoolId, date, dto.records, markedBy);
    await auditService.recordAudit({
      schoolId,
      actorId: markedBy,
      action: "CREATE",
      entity: "StudentAttendanceBatch",
      after: { date: dto.date, count: dto.records.length, classId: dto.classId },
    });
    return res;
  }

  async getMyClassSections(schoolId: string, userId: string, role: string) {
    let teacher = null;
    if (role === "TEACHER") {
      teacher = await prisma.teacher.findFirst({
        where: { schoolId, userId },
      });
    }

    const sections = await prisma.classSection.findMany({
      where: { schoolId },
      include: {
        academicYear: true,
        classTeacher: true,
      },
      orderBy: [{ className: "asc" }, { section: "asc" }],
    });

    return {
      isTeacher: role === "TEACHER",
      teacherId: teacher?.id || null,
      teacherName: teacher ? `${teacher.firstName} ${teacher.lastName}` : null,
      assignedSectionIds: teacher
        ? sections.filter((s: any) => s.classTeacherId === teacher.id).map((s: any) => s.id)
        : [],
      sections,
    };
  }

  async bulkMarkTeacherAttendance(
    schoolId: string,
    dateStr: string,
    records: Array<{ teacherId: string; status: AttendanceStatus; leaveType?: string }>,
    markedBy: string
  ) {
    const date = this.normalizeDate(dateStr);
    const uniqueTeacherIds = Array.from(new Set(records.map((r) => r.teacherId)));
    const foundTeachers = await prisma.teacher.findMany({
      where: { id: { in: uniqueTeacherIds }, schoolId },
      select: { id: true },
    });
    if (foundTeachers.length !== uniqueTeacherIds.length) {
      throw new NotFoundError("One or more staff members were not found in this school");
    }

    const res = await attendanceRepository.bulkUpsertTeacherAttendance(schoolId, date, records, markedBy);
    await auditService.recordAudit({
      schoolId,
      actorId: markedBy,
      action: "CREATE",
      entity: "TeacherAttendanceBatch",
      after: { date: dateStr, count: records.length },
    });
    return res;
  }

  async getAttendanceRecords(schoolId: string, filter?: AttendanceFilterDTO) {
    return attendanceRepository.findMany(schoolId, filter);
  }

  async getAttendanceSummary(schoolId: string, filter?: AttendanceFilterDTO): Promise<AttendanceSummaryDTO> {
    const records = await attendanceRepository.findMany(schoolId, filter);

    const total = records.length;
    let present = 0;
    let absent = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;

    records.forEach((r) => {
      switch (r.status) {
        case AttendanceStatus.PRESENT:
          present++;
          break;
        case AttendanceStatus.ABSENT:
          absent++;
          break;
        case AttendanceStatus.LATE:
          late++;
          break;
        case AttendanceStatus.HALF_DAY:
          halfDay++;
          break;
        case AttendanceStatus.LEAVE:
          leave++;
          break;
      }
    });

    const attendedCount = present + late + halfDay * 0.5;
    const attendancePercentage = total > 0 ? Math.round((attendedCount / total) * 1000) / 10 : 0;

    return {
      total,
      present,
      absent,
      late,
      halfDay,
      leave,
      attendancePercentage,
    };
  }
}

export const attendanceService = new AttendanceService();
