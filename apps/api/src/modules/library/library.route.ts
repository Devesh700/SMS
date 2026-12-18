import { Router } from "express";
import { libraryController } from "./library.controller";
import { validate } from "../../middleware/validate";
import { createBookSchema, updateBookSchema, issueBookSchema, returnBookSchema } from "./library.schema";
import { authGuard } from "../../middleware/auth";
import { tenantContextGuard } from "../../middleware/tenant-context";
import { rbac } from "../../middleware/rbac";

const router = Router();

router.use(authGuard, tenantContextGuard);

router.get("/books", rbac("book:read"), (req, res, next) =>
  libraryController.getCatalog(req, res, next)
);

router.post("/books", rbac("book:write"), validate(createBookSchema), (req, res, next) =>
  libraryController.addBook(req, res, next)
);

router.put("/books/:id", rbac("book:write"), validate(updateBookSchema), (req, res, next) =>
  libraryController.updateBook(req, res, next)
);

router.get("/loans", rbac("book:read"), (req, res, next) =>
  libraryController.getLoans(req, res, next)
);

router.post("/loans/issue", rbac("book:write"), validate(issueBookSchema), (req, res, next) =>
  libraryController.issueBook(req, res, next)
);

router.post("/loans/return", rbac("book:write"), validate(returnBookSchema), (req, res, next) =>
  libraryController.returnBook(req, res, next)
);

export default router;
