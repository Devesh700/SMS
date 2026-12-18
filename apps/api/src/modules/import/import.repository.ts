import { prisma } from "../../lib/prisma";

export class ImportRepository {
  async createJob(schoolId: string, createdBy: string, module: string, fileUrl: string) {
    return prisma.importJob.create({
      data: {
        schoolId,
        createdBy,
        module,
        fileUrl,
        status: "UPLOADED",
      },
    });
  }

  async getJobById(schoolId: string, id: string) {
    return prisma.importJob.findFirst({
      where: { id, schoolId },
    });
  }

  async updateMapping(schoolId: string, id: string, mapping: Record<string, string>) {
    return prisma.importJob.updateMany({
      where: { id, schoolId },
      data: {
        mapping,
        status: "MAPPING",
      },
    });
  }

  async updateJobProgress(
    schoolId: string,
    id: string,
    status: string,
    totalRows?: number,
    successRows?: number,
    failedRows?: number,
    errorReportUrl?: string | null
  ) {
    return prisma.importJob.updateMany({
      where: { id, schoolId },
      data: {
        status,
        ...(totalRows !== undefined ? { totalRows } : {}),
        ...(successRows !== undefined ? { successRows } : {}),
        ...(failedRows !== undefined ? { failedRows } : {}),
        ...(errorReportUrl !== undefined ? { errorReportUrl } : {}),
      },
    });
  }

  async getJobs(schoolId: string) {
    return prisma.importJob.findMany({
      where: { schoolId },
      orderBy: { createdAt: "desc" },
    });
  }
}

export const importRepository = new ImportRepository();
