import { prisma } from "../../lib/prisma";
import { AttendanceStatus, AttendanceFilterDTO, MarkStudentAttendanceDTO } from "@school-erp/shared-types";
import { Prisma } from "@prisma/client";

export class AttendanceRepository {
  async upsertStudentAttendance(
    schoolId: string,
    studentId: string,
    date: Date,
    status: AttendanceStatus,
    markedBy: string
  ) {
    return prisma.attendance.upsert({
      where: {
        schoolId_studentId_date: {
          schoolId,
          studentId,
          date,
        },
      },
      update: {
        status,
        markedBy,
      },
      create: {
        schoolId,
        studentId,
        date,
        status,
        markedBy,
      },
      include: {
        student: true,
      },
    });
  }

  async bulkUpsertStudentAttendance(
    schoolId: string,
    date: Date,
    records: MarkStudentAttendanceDTO[],
    markedBy: string
  ) {
    return prisma.$transaction(
      records.map((rec) =>
        prisma.attendance.upsert({
          where: {
            schoolId_studentId_date: {
              schoolId,
              studentId: rec.studentId,
              date,
            },
          },
          update: {
            status: rec.status,
            markedBy,
          },
          create: {
            schoolId,
            studentId: rec.studentId,
            date,
            status: rec.status,
            markedBy,
          },
        })
      )
    );
  }

  async bulkUpsertTeacherAttendance(
    schoolId: string,
    date: Date,
    records: Array<{ teacherId: string; status: AttendanceStatus; leaveType?: string }>,
    markedBy: string
  ) {
    const results = [];
    for (const rec of records) {
      const existing = await prisma.attendance.findFirst({
        where: {
          schoolId,
          teacherId: rec.teacherId,
          date,
        },
      });
      if (existing) {
        const updated = await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            status: rec.status,
            leaveType: rec.leaveType,
            markedBy,
          },
        });
        results.push(updated);
      } else {
        const created = await prisma.attendance.create({
          data: {
            schoolId,
            teacherId: rec.teacherId,
            date,
            status: rec.status,
            leaveType: rec.leaveType,
            markedBy,
          },
        });
        results.push(created);
      }
    }
    return results;
  }

  async findMany(schoolId: string, filter?: AttendanceFilterDTO) {
    let dateFilter: any = undefined;
    if (filter?.date) {
      const d = new Date(filter.date);
      dateFilter = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    } else if (filter?.startDate && filter?.endDate) {
      const s = new Date(filter.startDate);
      const e = new Date(filter.endDate);
      dateFilter = {
        gte: new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate())),
        lte: new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate(), 23, 59, 59, 999)),
      };
    }

    const where: Prisma.AttendanceWhereInput = {
      schoolId,
      ...(dateFilter ? { date: dateFilter } : {}),
      ...(filter?.studentId ? { studentId: filter.studentId } : {}),
      ...(filter?.teacherId ? { teacherId: filter.teacherId } : {}),
      ...(filter?.classId || filter?.sectionId
        ? {
            student: {
              ...(filter.classId
                ? { OR: [{ classId: filter.classId }, { classSectionId: filter.classId }] }
                : {}),
              ...(filter.sectionId && !filter.classId ? { sectionId: filter.sectionId } : {}),
            },
          }
        : {}),
    };

    return prisma.attendance.findMany({
      where,
      include: {
        student: true,
        teacher: true,
      },
      orderBy: { date: "desc" },
    });
  }
}

export const attendanceRepository = new AttendanceRepository();
