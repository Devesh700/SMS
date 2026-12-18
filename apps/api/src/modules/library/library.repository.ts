import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";
import { CreateBookDTO, UpdateBookDTO } from "@school-erp/shared-types";
import { NotFoundError, ValidationError } from "../../middleware/errors";

export class LibraryRepository {
  async createBook(schoolId: string, data: CreateBookDTO) {
    return prisma.book.create({
      data: {
        schoolId,
        title: data.title,
        author: data.author || null,
        isbn: data.isbn || null,
        category: data.category || null,
        publisher: data.publisher || null,
        shelfLocation: data.shelfLocation || null,
        totalCopies: data.totalCopies,
        availableCopies: data.totalCopies,
      },
    });
  }

  async updateBook(schoolId: string, id: string, data: UpdateBookDTO) {
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const existing = await tx.book.findFirst({ where: { id, schoolId } });
      if (!existing) throw new NotFoundError("Book not found");

      let availableCopies = existing.availableCopies;
      if (data.totalCopies !== undefined) {
        const issuedCount = existing.totalCopies - existing.availableCopies;
        if (data.totalCopies < issuedCount) {
          throw new ValidationError(
            `Cannot reduce total copies to ${data.totalCopies}; ${issuedCount} copies are currently issued out`
          );
        }
        availableCopies = data.totalCopies - issuedCount;
      }

      return tx.book.update({
        where: { id },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.author !== undefined ? { author: data.author || null } : {}),
          ...(data.isbn !== undefined ? { isbn: data.isbn || null } : {}),
          ...(data.category !== undefined ? { category: data.category || null } : {}),
          ...(data.publisher !== undefined ? { publisher: data.publisher || null } : {}),
          ...(data.shelfLocation !== undefined ? { shelfLocation: data.shelfLocation || null } : {}),
          ...(data.totalCopies !== undefined ? { totalCopies: data.totalCopies, availableCopies } : {}),
        },
      });
    });
  }

  async getBooks(schoolId: string) {
    return prisma.book.findMany({
      where: { schoolId },
      orderBy: { title: "asc" },
    });
  }

  async getBookById(schoolId: string, id: string) {
    return prisma.book.findFirst({
      where: { id, schoolId },
    });
  }

  async issueBook(schoolId: string, bookId: string, studentId: string, dueAt: Date) {
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const student = await tx.student.findFirst({
        where: { id: studentId, schoolId },
        select: { id: true },
      });
      if (!student) {
        throw new NotFoundError("Student not found in this school");
      }

      const updated = await tx.book.updateMany({
        where: { id: bookId, schoolId, availableCopies: { gt: 0 } },
        data: { availableCopies: { decrement: 1 } },
      });

      if (updated.count === 0) {
        throw new ValidationError("No copies available for issue or book not found");
      }

      return tx.bookIssue.create({
        data: {
          schoolId,
          bookId,
          studentId,
          dueAt,
        },
        include: { book: true, student: true },
      });
    });
  }

  async returnBook(schoolId: string, issueId: string) {
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const issue = await tx.bookIssue.findFirst({ where: { id: issueId, schoolId } });
      if (!issue) throw new NotFoundError("Book issue record not found");
      if (issue.returnedAt) throw new ValidationError("Book already returned");

      const now = new Date();

      await tx.book.update({
        where: { id: issue.bookId },
        data: { availableCopies: { increment: 1 } },
      });

      return tx.bookIssue.update({
        where: { id: issueId },
        data: { returnedAt: now },
        include: { book: true, student: true },
      });
    });
  }

  async getIssues(schoolId: string) {
    return prisma.bookIssue.findMany({
      where: { schoolId },
      include: { book: true, student: true },
      orderBy: { issuedAt: "desc" },
    });
  }
}

export const libraryRepository = new LibraryRepository();
