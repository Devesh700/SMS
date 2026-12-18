# Development.md — SchoolERP

## 1. Development Workflow

- **Branching:** trunk-based with short-lived feature branches — `feature/<module>-<short-desc>`, `fix/<ticket-id>`, `chore/...`
- **Commits:** Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`) — see `coding-standard.md`
- **PR rules:** every PR must (1) pass CI, (2) include/update tests, (3) reference the BRD module, (4) be reviewed by one other person before merge to `main`
- **Environments:** `local` → `staging` (Render/Vercel preview) → `production`
- **Migrations:** Prisma migrations committed with the PR that needs them; never edited after merge — new migration instead

## 2. CI/CD (see also architecture.md §10)

- GitHub Actions:
  - `lint` (ESLint + TypeScript check) on every PR
  - `test` (Jest unit + integration) on every PR
  - `build` (Next.js build, backend build) on every PR
  - On merge to `main`: auto-deploy frontend to Vercel, backend to Render; run `prisma migrate deploy` as a release step
- Environment variables managed per-environment in Vercel/Render dashboards (never committed); `.env.example` kept in sync in the repo

## 3. Module Build Order (dependency-aware)

1. **Foundation:** Auth, RBAC, School (tenant) module, Config module (academic year/class/section/subject master)
2. **Core people data:** Student module, Teacher module
3. **Daily operations:** Attendance module
4. **Money modules:** Fees, Expense, Payroll
5. **Academics:** Courses, Examination
6. **Support modules:** Library/Book, Enquiries
7. **Cross-cutting:** Audit module (build incrementally alongside every module above, not as an afterthought), Generic Data Import Engine (build after at least 2 modules exist, so its schema-agnostic design is validated against real cases)
8. **Future:** Video Classes

## 4. Atomic Task Breakdown (sample — Student Module)

Each task ≤ 2 hours, ordered, dependencies noted.

```
[ ] Define Prisma schema for Student model
   - Fields per architecture.md §4
   - Depends on: School, ClassSection models existing

[ ] Write Zod validation schema for Student create/update
   - Depends on: Prisma schema

[ ] Build StudentRepository (Prisma queries, tenant-scoped)
   - Depends on: Prisma schema

[ ] Build StudentService (business logic: admission no generation, status transitions)
   - Depends on: StudentRepository

[ ] Build StudentController + routes (CRUD)
   - Depends on: StudentService, Zod schema

[ ] Add RBAC permission checks to student routes
   - Depends on: RBAC middleware (foundation)

[ ] Write unit tests for StudentService
   - Depends on: StudentService

[ ] Write integration tests for student API (tenant isolation case included)
   - Depends on: StudentController

[ ] Build frontend: Student list page (table, filters, pagination)
   - Depends on: student API deployed to staging

[ ] Build frontend: Add/Edit Student form (RHF + Zod)
   - Depends on: Student list page shell

[ ] Wire Student module into generic Import Engine (target schema + field map)
   - Depends on: Import Engine core (see below), StudentService
```

*(Replicate this same pattern for Teacher, Attendance, Fees, Expense, Payroll, Examination, Courses, Library, Enquiries, Audit modules — each gets its own task list in the project tracker, following the identical repository→service→controller→tests→frontend→import-hookup order.)*

## 5. Atomic Task Breakdown (sample — Generic Import Engine core)

```
[ ] Design ImportJob Prisma model + status enum
   - Depends on: none (foundation-level)

[ ] Build file upload endpoint (stores to object storage, creates ImportJob)
   - Depends on: ImportJob model, storage config

[ ] Build CSV/XLSX parser service (returns headers + sample rows)
   - Depends on: upload endpoint

[ ] Build column-mapping suggestion util (fuzzy header matching)
   - Depends on: parser service

[ ] Build generic row-cleaning pipeline (trim, date normalize, de-dup, blank-row skip)
   - Depends on: parser service

[ ] Build per-module Zod validator registry (module name -> schema)
   - Depends on: existing module Zod schemas

[ ] Build dry-run validation endpoint (returns pass/fail per row)
   - Depends on: validator registry, cleaning pipeline

[ ] Build BullMQ worker for commit-import job
   - Depends on: dry-run endpoint, Redis config

[ ] Build rollback-import endpoint (delete rows tagged with importJobId within window)
   - Depends on: commit worker tagging rows with importJobId

[ ] Build frontend Import Wizard (upload -> map -> clean -> validate -> confirm -> result)
   - Depends on: all backend import endpoints
```

## 6. Definition of Done (per task)

- Code merged via reviewed PR, CI green
- Unit/integration tests added and passing
- Tenant isolation verified for any new query
- Audit logging added for any mutating financial/academic-record action
- Docs (`architecture.md`/`design.md`) updated if the task changed a contract
- Entry updated in `progress.md`

## 7. Production Readiness Checklist (pre-launch, per environment)

- **Security:** RBAC verified per role, rate limiting active on auth/import endpoints, secrets rotated, dependency vulnerability scan clean
- **Performance:** P95 API latency checked under seeded load, DB indexes verified against architecture.md §4/§9
- **Logging:** structured logs (request id, tenant id, user id) shipped to log provider
- **Monitoring:** uptime checks, error alerting (Sentry) wired to a notification channel, DB connection pool metrics visible
