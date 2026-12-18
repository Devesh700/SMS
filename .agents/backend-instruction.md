# Backend-instruction.md — SchoolERP

Stack: **Node.js + Express + TypeScript + Prisma (PostgreSQL)**. See `allowed-libraries.md` for approved packages.

## 1. Layered Architecture (mandatory, per `be-express-module-v1`)

Every module follows: **Route → Controller → Service → Repository**.

- **Route** — declares HTTP method/path, attaches middleware (auth, RBAC, validation), calls controller. No logic here.
- **Controller** — parses/validates request (Zod), calls service, shapes the HTTP response. No business logic, no direct Prisma calls.
- **Service** — all business logic (e.g. "can this student be promoted", "compute net pay"). Framework-agnostic — no `req`/`res` here.
- **Repository** — the only layer that talks to Prisma for that module. Keeps query shape/tenant-scoping consistent and testable in isolation.

```ts
// student.route.ts
router.post("/", authGuard, rbac("student:create"), validate(createStudentSchema), studentController.create);

// student.controller.ts
async function create(req, res, next) {
  try {
    const student = await studentService.createStudent(req.tenant.schoolId, req.body);
    res.status(201).json({ success: true, data: student });
  } catch (err) { next(err); }
}

// student.service.ts — business rules live here
// student.repository.ts — only place with `prisma.student.*` calls for this module
```

## 2. Tenant Isolation Rules (non-negotiable, see architecture.md §3)

- Every repository method must accept `schoolId` as an explicit first argument and use it in the `where` clause — even though the Prisma middleware also enforces it, the repository layer must not rely solely on the middleware (defense in depth).
- Never accept `schoolId` from the request body/query — it always comes from `req.tenant.schoolId`, populated by the `tenant-context` middleware from the verified JWT.
- Code review checklist item: "Does this new query pass `schoolId` explicitly?" — required on every PR touching a repository.

## 3. Validation

- Every route with a body/query/params gets a Zod schema in `<module>.schema.ts`, applied via a shared `validate(schema)` middleware — never validate manually inside the controller.
- Reuse the same Zod schema (or a derived subset) for the Import Engine's per-module validator registry, so import validation and API validation never drift apart.

## 4. Error Handling

- Services throw typed errors (`NotFoundError`, `ValidationError`, `ConflictError`, `ForbiddenError`) from a shared `errors.ts`.
- A single central `error-handler.ts` middleware maps these to HTTP status codes and the standard response envelope `{ success: false, error: { code, message } }`.
- Never leak stack traces or raw Prisma errors to the client in production.

## 5. Auth (per `be-auth-system-v1`)

- JWT access token (short-lived, 15 min) + refresh token (7 days), both delivered as HttpOnly, Secure, SameSite=Strict cookies — never in `localStorage`.
- `auth.ts` middleware verifies access token, attaches `req.user` and `req.tenant`.
- Refresh endpoint rotates the refresh token on every use and invalidates the old one (detect reuse as a possible token theft signal → force logout).
- `rbac(permission)` middleware checks `req.user.role` against a centrally defined permission map — the same map used to build frontend UI visibility, so both stay in sync (defined once in `shared-types`).

## 6. Background Jobs

- Anything that (a) processes a file, (b) touches many rows, or (c) could take >2s must be a BullMQ job, not inline in the request handler: Import Engine commit step, Payroll run, bulk report generation.
- Jobs are idempotent where possible (safe to retry) and always update a status record (`ImportJob`, or a `JobRun` table for others) the frontend can poll.

## 7. Database Rules

- All schema changes go through Prisma migrations, committed with the PR.
- Composite indexes always lead with `schoolId` for tenant-scoped tables (architecture.md §3).
- Use `Decimal` (not `Float`) for all money fields (Fees, Expense, Payroll) to avoid floating-point rounding bugs.
- Soft-delete (`deletedAt` timestamp) by default on records with financial/academic history; hard delete is a separate explicit admin-only action, always audit-logged.

## 8. Logging & Observability

- Use `pino` structured logging: every log line includes `requestId`, `schoolId`, `userId` where available.
- No `console.log` in committed code — lint rule enforced.
- Sentry captures unhandled exceptions with the same context tags.

## 9. Generic Import Engine — Backend Rules

- The `import/` module must remain schema-agnostic: it depends only on a registered `{ module, zodSchema, writer(rows, schoolId) }` entry per module, never on module-specific imports leaking into its core logic.
- All commit-phase writes happen inside a Prisma transaction batch and tag inserted rows with `importJobId` (add a nullable `importJobId` column where useful) to support rollback.
- Never trust client-provided column mapping blindly — re-validate types server-side even after the user has "confirmed" a mapping.

## 10. Security Checklist (per PR touching backend)

- [ ] New/changed queries pass `schoolId` explicitly
- [ ] New routes have `authGuard` + `rbac(...)` + `validate(...)`
- [ ] No secrets/config values hardcoded
- [ ] Financial/role-changing mutations write an `AuditLog` entry
- [ ] File upload endpoints enforce type/size limits
- [ ] New dependency added to `allowed-libraries.md` if applicable
