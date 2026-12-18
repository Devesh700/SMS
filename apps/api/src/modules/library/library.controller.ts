import { Request, Response, NextFunction } from "express";
import { libraryService } from "./library.service";

export class LibraryController {
  async addBook(req: Request, res: Response, next: NextFunction) {
    try {
      const book = await libraryService.addBook(req.tenant!.schoolId, req.body, req.user?.id || "SYSTEM");
      res.status(201).json({ success: true, data: book });
    } catch (err) {
      next(err);
    }
  }

  async updateBook(req: Request, res: Response, next: NextFunction) {
    try {
      const book = await libraryService.updateBook(
        req.tenant!.schoolId,
        req.params.id,
        req.body,
        req.user?.id || "SYSTEM"
      );
      res.json({ success: true, data: book });
    } catch (err) {
      next(err);
    }
  }

  async getCatalog(req: Request, res: Response, next: NextFunction) {
    try {
      const catalog = await libraryService.getCatalog(req.tenant!.schoolId);
      res.json({ success: true, data: catalog });
    } catch (err) {
      next(err);
    }
  }

  async issueBook(req: Request, res: Response, next: NextFunction) {
    try {
      const { bookId, studentId, dueAt } = req.body;
      const issue = await libraryService.issueBook(
        req.tenant!.schoolId,
        bookId,
        studentId,
        dueAt,
        req.user?.id || "SYSTEM"
      );
      res.status(201).json({ success: true, data: issue });
    } catch (err) {
      next(err);
    }
  }

  async returnBook(req: Request, res: Response, next: NextFunction) {
    try {
      const { issueId } = req.body;
      const record = await libraryService.returnBook(req.tenant!.schoolId, issueId, req.user?.id || "SYSTEM");
      res.json({ success: true, data: record });
    } catch (err) {
      next(err);
    }
  }

  async getLoans(req: Request, res: Response, next: NextFunction) {
    try {
      const loans = await libraryService.getIssuedLoans(req.tenant!.schoolId);
      res.json({ success: true, data: loans });
    } catch (err) {
      next(err);
    }
  }
}

export const libraryController = new LibraryController();
