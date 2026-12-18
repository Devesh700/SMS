import { libraryRepository } from "./library.repository";
import { auditService } from "../audit/audit.service";
import { CreateBookDTO, UpdateBookDTO } from "@school-erp/shared-types";

export class LibraryService {
  async addBook(schoolId: string, data: CreateBookDTO, actorId: string = "SYSTEM") {
    const created = await libraryRepository.createBook(schoolId, data);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "Book",
      entityId: created.id,
      after: { title: created.title, totalCopies: created.totalCopies },
    });
    return created;
  }

  async updateBook(schoolId: string, id: string, data: UpdateBookDTO, actorId: string = "SYSTEM") {
    const updated = await libraryRepository.updateBook(schoolId, id, data);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "Book",
      entityId: id,
      after: data,
    });
    return updated;
  }

  async getCatalog(schoolId: string) {
    return libraryRepository.getBooks(schoolId);
  }

  async issueBook(schoolId: string, bookId: string, studentId: string, dueAtStr: string, actorId: string = "SYSTEM") {
    const dueAt = new Date(dueAtStr);
    const issued = await libraryRepository.issueBook(schoolId, bookId, studentId, dueAt);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "CREATE",
      entity: "BookIssue",
      entityId: issued.id,
      after: { bookId, studentId, dueAt: dueAtStr },
    });
    return issued;
  }

  async returnBook(schoolId: string, issueId: string, actorId: string = "SYSTEM") {
    const returned = await libraryRepository.returnBook(schoolId, issueId);
    await auditService.recordAudit({
      schoolId,
      actorId,
      action: "UPDATE",
      entity: "BookIssue",
      entityId: issueId,
      after: { returnedAt: returned.returnedAt },
    });
    return returned;
  }

  async getIssuedLoans(schoolId: string) {
    return libraryRepository.getIssues(schoolId);
  }
}

export const libraryService = new LibraryService();
