import { libraryService } from "./library.service";
import { libraryRepository } from "./library.repository";

jest.mock("../audit/audit.service", () => ({
  auditService: { recordAudit: jest.fn().mockResolvedValue(null) },
}));

describe("LibraryService", () => {
  const schoolId = "school-1";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should add a new book to catalog", async () => {
    const mockBook = {
      id: "book-1",
      schoolId,
      title: "Clean Code",
      author: "Robert C. Martin",
      isbn: "9780132350884",
      totalCopies: 5,
      availableCopies: 5,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    jest.spyOn(libraryRepository, "createBook").mockResolvedValue(mockBook as any);

    const result = await libraryService.addBook(schoolId, {
      title: "Clean Code",
      author: "Robert C. Martin",
      totalCopies: 5,
    });

    expect(result.title).toBe("Clean Code");
    expect(result.availableCopies).toBe(5);
  });

  it("should update book details via repository", async () => {
    jest.spyOn(libraryRepository, "updateBook").mockResolvedValue({
      id: "book-1",
      schoolId,
      title: "Clean Code (2nd Ed)",
      totalCopies: 8,
      availableCopies: 5,
    } as any);

    const updated = await libraryService.updateBook(schoolId, "book-1", {
      title: "Clean Code (2nd Ed)",
      totalCopies: 8,
    });

    expect(updated.title).toBe("Clean Code (2nd Ed)");
    expect(updated.totalCopies).toBe(8);
  });

  it("should issue a book copy to student", async () => {
    const mockIssue = {
      id: "issue-1",
      schoolId,
      bookId: "book-1",
      studentId: "student-1",
      issuedAt: new Date(),
      dueAt: new Date("2026-10-01"),
      returnedAt: null,
      fine: null,
    };

    jest.spyOn(libraryRepository, "issueBook").mockResolvedValue(mockIssue as any);

    const result = await libraryService.issueBook(schoolId, "book-1", "student-1", "2026-10-01");
    expect(result.bookId).toBe("book-1");
    expect(result.studentId).toBe("student-1");
  });
});
