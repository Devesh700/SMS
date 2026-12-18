import { importRepository } from "./import.repository";
import { importCleaner, RowValidationResult } from "./import.cleaner";
import { studentService } from "../student/student.service";
import { teacherService } from "../teacher/teacher.service";
import { libraryRepository } from "../library/library.repository";
import { enquiryRepository } from "../enquiry/enquiry.repository";
import { auditService } from "../audit/audit.service";
import { prisma } from "../../lib/prisma";

export class ImportService {
  async initJob(schoolId: string, createdBy: string, module: string, rawCsv: string) {
    const parsed = importCleaner.parseCsvResilient(rawCsv);
    const suggested = importCleaner.autoSuggestMapping(parsed.headers, module);

    const job = await importRepository.createJob(schoolId, createdBy, module, rawCsv);

    return {
      job,
      headers: parsed.headers,
      suggestedMapping: suggested.mapping,
      splitFullNameDetected: suggested.splitFullNameDetected,
      sampleRows: parsed.rows.slice(0, 5).map((r) => r.values),
      totalRows: parsed.rows.length,
    };
  }

  async setMapping(schoolId: string, jobId: string, mapping: Record<string, string>) {
    await importRepository.updateMapping(schoolId, jobId, mapping);
    return importRepository.getJobById(schoolId, jobId);
  }

  private async getExistingKeys(schoolId: string, module: string): Promise<Set<string>> {
    const existingKeys = new Set<string>();

    if (module === "student") {
      const students = await prisma.student.findMany({
        where: { schoolId },
        select: { admissionNo: true },
      });
      students.forEach((s) => s.admissionNo && existingKeys.add(s.admissionNo.toLowerCase()));
    } else if (module === "teacher") {
      const teachers = await prisma.teacher.findMany({
        where: { schoolId, user: { email: { not: undefined } } },
        select: { user: { select: { email: true } } },
      });
      teachers.forEach((t) => t.user?.email && existingKeys.add(t.user.email.toLowerCase()));
    } else if (module === "book") {
      const books = await prisma.book.findMany({
        where: { schoolId },
        select: { isbn: true },
      });
      books.forEach((b) => b.isbn && existingKeys.add(b.isbn.toLowerCase()));
    } else if (module === "enquiry") {
      const enquiries = await prisma.enquiry.findMany({
        where: { schoolId },
        select: { phone: true },
      });
      enquiries.forEach((e) => e.phone && existingKeys.add(e.phone.toLowerCase()));
    }

    return existingKeys;
  }

  async validateDryRun(schoolId: string, jobId: string) {
    const job = await importRepository.getJobById(schoolId, jobId);
    if (!job) throw new Error("Import job not found");

    const parsed = importCleaner.parseCsvResilient(job.fileUrl);
    const mapping = (job.mapping as Record<string, string>) || {};
    const existingDbKeys = await this.getExistingKeys(schoolId, job.module);
    const fileKeysSeen = new Map<string, number>();

    const rowResults: RowValidationResult[] = [];
    const allErrors: Array<{ row: number; column: string; message: string }> = [];
    const allWarnings: Array<{ row: number; column: string; message: string }> = [];

    parsed.rows.forEach((r) => {
      const res = importCleaner.cleanAndValidateRow(
        r.rowNumber,
        r.values,
        mapping,
        job.module,
        existingDbKeys,
        fileKeysSeen,
        r.hasStructuralError,
        r.structuralErrorMsg
      );

      rowResults.push(res);

      res.errors.forEach((e) => {
        allErrors.push({ row: r.rowNumber, column: e.column, message: e.message });
      });

      res.warnings.forEach((w) => {
        allWarnings.push({ row: r.rowNumber, column: w.column, message: w.message });
      });
    });

    const validCount = rowResults.filter((r) => r.status === "VALID" || r.status === "CLEANED").length;
    const warningCount = rowResults.filter((r) => r.status === "WARNING").length;
    const errorCount = rowResults.filter((r) => r.status === "ERROR").length;

    await importRepository.updateJobProgress(schoolId, jobId, "VALIDATING", parsed.rows.length, validCount + warningCount, errorCount);

    return {
      totalRows: parsed.rows.length,
      validCount,
      warningCount,
      errorCount,
      rows: rowResults,
      errors: allErrors,
      warnings: allWarnings,
    };
  }

  async executeImport(schoolId: string, jobId: string) {
    const job = await importRepository.getJobById(schoolId, jobId);
    if (!job) throw new Error("Import job not found");

    const dryRunReport = await this.validateDryRun(schoolId, jobId);
    let importedCount = 0;
    let failedCount = 0;
    const failedDetails: Array<{ row: number; message: string }> = [];

    for (const r of dryRunReport.rows) {
      if (r.status === "ERROR") {
        failedCount++;
        const msg = r.errors?.map((e) => `${e.column}: ${e.message}`).join("; ") || "Validation failed";
        failedDetails.push({ row: r.rowNumber, message: msg });
        continue;
      }

      try {
        if (job.module === "student") {
          const { firstName, lastName, admissionNo, guardianName, guardianPhone, gender } = r.cleaned;
          if (firstName) {
            await studentService.createStudent(schoolId, {
              firstName,
              lastName: lastName || "Student",
              admissionNo: admissionNo || `ADM-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              guardianName,
              guardianPhone,
              gender,
            });
            importedCount++;
          } else {
            failedCount++;
            failedDetails.push({ row: r.rowNumber, message: "Missing first name" });
          }
        } else if (job.module === "teacher") {
          const { firstName, lastName, qualification, email } = r.cleaned;
          if (firstName) {
            await teacherService.createTeacher(schoolId, {
              firstName,
              lastName: lastName || "Teacher",
              qualification,
              email: email || undefined,
              createAccount: false,
            });
            importedCount++;
          } else {
            failedCount++;
            failedDetails.push({ row: r.rowNumber, message: "Missing first name" });
          }
        } else if (job.module === "book") {
          const { title, author, isbn, totalCopies } = r.cleaned;
          if (title) {
            await libraryRepository.createBook(schoolId, {
              title,
              author: author || "Unknown",
              isbn: isbn || undefined,
              totalCopies: Number(totalCopies) || 1,
            });
            importedCount++;
          } else {
            failedCount++;
            failedDetails.push({ row: r.rowNumber, message: "Missing book title" });
          }
        } else if (job.module === "enquiry") {
          const { applicantName, name, phone, source } = r.cleaned;
          const enquiryName = applicantName || name;
          if (enquiryName && phone) {
            await enquiryRepository.createEnquiry(schoolId, {
              name: enquiryName,
              phone,
              source: (source as any) || "WALK_IN",
            });
            importedCount++;
          } else {
            failedCount++;
            failedDetails.push({ row: r.rowNumber, message: "Missing applicant name or phone" });
          }
        }
      } catch (err: any) {
        failedCount++;
        failedDetails.push({ row: r.rowNumber, message: err?.message || "Import row failed" });
      }
    }

    const errorReportJson = failedDetails.length > 0 ? JSON.stringify(failedDetails) : null;
    await importRepository.updateJobProgress(
      schoolId,
      jobId,
      "COMPLETED",
      dryRunReport.totalRows,
      importedCount,
      failedCount,
      errorReportJson
    );
    await auditService.recordAudit({
      schoolId,
      actorId: job.createdBy || "SYSTEM",
      action: "CREATE",
      entity: "ImportJob",
      entityId: jobId,
      after: { module: job.module, importedCount, failedCount },
    });
    return importRepository.getJobById(schoolId, jobId);
  }

  async listJobs(schoolId: string) {
    return importRepository.getJobs(schoolId);
  }
}

export const importService = new ImportService();
