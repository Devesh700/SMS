# Coding-standard.md — SchoolERP

## 1. General Principles

- Optimize for readability and maintainability over cleverness (per `refactor-clean-code-v1`).
- No behavior change hidden inside a "refactor" PR — refactors and feature changes are separate PRs.
- Prefer small, focused functions/files over large multi-purpose ones.

## 2. Language & Type Safety

- TypeScript `strict: true` across frontend and backend. No `any` (use `unknown` + narrowing if the type is genuinely unknown).
- Shared DTOs/enums (Role, ModuleName, StatusEnums) defined once in `packages/shared-types`, imported everywhere — never redefine the same shape twice.
- Prefer union/enum types over magic strings (`"PRESENT" | "ABSENT"` rather than free-text status fields).

## 3. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Files (backend modules) | kebab-case + role suffix | `student.service.ts`, `fee.repository.ts` |
| Files (React components) | PascalCase | `StudentTable.tsx` |
| Variables/functions | camelCase | `getStudentById` |
| Types/interfaces/classes | PascalCase | `StudentDTO`, `FeeService` |
| Constants/enums values | UPPER_SNAKE_CASE | `ATTENDANCE_STATUS.PRESENT` |
| Database tables/columns (Prisma) | camelCase in schema (Prisma maps to snake_case in SQL via `@@map`/`@map` if needed) | `schoolId`, `admissionNo` |
| Boolean variables | `is`/`has`/`can` prefix | `isActive`, `canApprove` |

## 4. File/Folder Rules

- One module = one folder, following the `route/controller/service/repository/schema/test` shape (folder-structure.md).
- No file should exceed ~300 lines as a soft ceiling — split by responsibility if it grows past that.
- Barrel files (`index.ts`) only at the module root to expose its public surface, not inside every subfolder.

## 5. Git & Commit Standards

- **Conventional Commits:** `feat(fees): add partial payment support`, `fix(auth): rotate refresh token on reuse`, `test(import): add rollback test`
- One logical change per commit; no "misc fixes" commits.
- PR titles mirror the primary commit; PR description links the BRD module and, if applicable, the task from `development.md`'s task breakdown.
- No direct pushes to `main`; squash-merge preferred to keep history readable.

## 6. Linting & Formatting

- ESLint (shared config in `packages/config`) + Prettier, run in a pre-commit hook (`lint-staged`) and again in CI — CI failure blocks merge.
- No disabling lint rules inline (`// eslint-disable-next-line`) without a one-line comment explaining why.

## 7. Comments & Documentation

- Comment **why**, not **what** — the code should already say what it does.
- Every exported service function that encodes a business rule (e.g. grade boundary calculation, late-fee formula) gets a short doc comment explaining the rule, since these are the functions most likely to be revisited by non-authors.
- Update the relevant `docs/*.md` file in the same PR when a contract (API shape, schema, permission) changes — docs are not a follow-up task.

## 8. Error Handling Standards

- Never swallow errors silently (`catch {}`); always log or rethrow a typed error.
- User-facing error messages are plain language (see design.md §6); technical detail goes to logs, not the UI.

## 9. Security Coding Rules

- Never construct SQL manually for tenant-scoped tables — always go through Prisma + the tenant middleware (architecture.md §3).
- Never log secrets, full JWTs, or raw passwords — redact in logger config.
- Validate all external input (API body, uploaded file content, query params) before use — no exceptions for "trusted" internal calls between modules.

## 10. Code Review Checklist

- [ ] Follows layered architecture (backend) / component rules (frontend)
- [ ] Tenant isolation respected (explicit `schoolId` passed)
- [ ] Input validated with Zod at the boundary
- [ ] Tests added/updated and passing
- [ ] No new `any`, no disabled lint rules without justification
- [ ] Docs updated if a contract changed
- [ ] No secrets/hardcoded config
- [ ] Naming matches this standard

## 11. Performance Coding Rules (per `be-optimization-v1`)

- Avoid N+1 queries — use Prisma `include`/`select` deliberately; add an integration test asserting query count where it matters (e.g. student list with class/section joined).
- Paginate by default on any list endpoint; no unbounded `findMany()` on tenant tables.
- Heavy computation (payroll run, bulk import) always goes to a background job, never inline in a request handler.
