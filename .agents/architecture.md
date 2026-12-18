# Architecture.md — SchoolERP

## 1. Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | Next.js (TypeScript) + MUI | SSR for dashboards, App Router |
| Backend | Node.js + Express (TypeScript) | Layered: route → controller → service → repository |
| Database | PostgreSQL + Prisma ORM | Chosen for relational integrity (fees/payroll/exams need strong consistency) |
| Auth | JWT (access + refresh), HttpOnly cookies | RBAC middleware |
| File storage | S3-compatible (Cloudinary/Supabase Storage/S3 later) | Signed URLs, private by default |
| Background jobs | BullMQ + Redis (Upstash free tier) | Data import, payroll run, report generation |
| Caching | Redis | Session/rate-limit counters, hot config data |
| Hosting (Phase 1) | Vercel (frontend), Render (backend + worker), Neon/Supabase (Postgres), Upstash (Redis) | All have free tiers |
| Hosting (Phase 2) | AWS (ECS/Fargate + RDS Postgres + S3 + SQS/ElastiCache) | Migration target, no code rewrite needed |
| Monitoring | Sentry (errors), Better Stack/Logtail (logs), Uptime Robot | Free-tier friendly |

## 2. High-Level Architecture

```
                         ┌────────────────────┐
                         │   Next.js Frontend │  (Vercel)
                         │  (per-tenant UI)   │
                         └─────────┬──────────┘
                                   │ HTTPS/REST (JWT cookie)
                         ┌─────────▼──────────┐
                         │  Express API (BE)  │  (Render)
                         │  Auth │ RBAC │ Val. │
                         └───┬───────────┬────┘
                 tenant_id   │           │  enqueue
                 scoped      │           │
                 ┌───────────▼──┐   ┌────▼─────────┐
                 │  PostgreSQL  │   │  Redis+BullMQ │  (Upstash/Render)
                 │  (Prisma)    │   │  Worker jobs  │
                 └──────────────┘   └───────────────┘
                                          │
                                   ┌──────▼──────┐
                                   │  Import      │
                                   │  Worker      │  (parses CSV/XLSX,
                                   │  Process     │   validates, writes rows)
                                   └─────────────┘
```

## 3. Multi-Tenancy Strategy

**Approach: Shared database, shared schema, `school_id` discriminator column** on every tenant-scoped table (row-level isolation), rather than schema-per-tenant.

Rationale:
- Fits free-tier Postgres (single DB, no per-tenant provisioning cost)
- Simpler migrations (one schema to evolve, not N)
- Enforced centrally via a Prisma middleware + request-scoped context, so no controller/service can "forget" to filter by tenant

Implementation rules:
- Every tenant table has a non-nullable `schoolId` FK.
- A Prisma middleware injects `where: { schoolId }` on every read/write automatically based on the authenticated request's tenant context (fail-closed: if `schoolId` is missing from context, the query is rejected, not run unscoped).
- Composite indexes are `(schoolId, ...)` first, so tenant filtering is always index-friendly.
- Super Admin (platform) queries explicitly opt out of the tenant middleware via a separate, restricted service — never exposed to tenant-facing code paths.

## 4. Core Database Schema (Prisma models — condensed)

```prisma
model School {
  id            String   @id @default(cuid())
  name          String
  code          String   @unique
  timezone      String   @default("Asia/Kolkata")
  academicYearStart Int  @default(4) // month
  createdAt     DateTime @default(now())
  users         User[]
  students      Student[]
}

model User {
  id          String   @id @default(cuid())
  schoolId    String
  school      School   @relation(fields: [schoolId], references: [id])
  email       String
  passwordHash String
  role        Role     // enum: SUPER_ADMIN, SCHOOL_ADMIN, PRINCIPAL, TEACHER, ACCOUNTANT, FRONT_DESK, STUDENT, PARENT, AUDITOR
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  @@unique([schoolId, email])
  @@index([schoolId])
}

model Student {
  id            String   @id @default(cuid())
  schoolId      String
  admissionNo   String
  firstName     String
  lastName      String
  dob           DateTime?
  gender        String?
  classId       String?
  sectionId     String?
  guardianName  String?
  guardianPhone String?
  status        StudentStatus @default(ACTIVE) // ACTIVE, ALUMNI, TRANSFERRED, DROPPED
  customFields  Json?    // absorbs school-specific legacy fields
  createdAt     DateTime @default(now())
  @@unique([schoolId, admissionNo])
  @@index([schoolId, classId, sectionId])
}

model Teacher {
  id          String   @id @default(cuid())
  schoolId    String
  userId      String?  @unique
  firstName   String
  lastName    String
  qualification String?
  joinDate    DateTime?
  customFields Json?
  @@index([schoolId])
}

model ClassSection {
  id        String   @id @default(cuid())
  schoolId  String
  className String
  section   String
  academicYearId String
  @@index([schoolId, academicYearId])
}

model AcademicYear {
  id        String   @id @default(cuid())
  schoolId  String
  label     String   // e.g. "2025-2026"
  startDate DateTime
  endDate   DateTime
  isCurrent Boolean  @default(false)
  @@index([schoolId])
}

model Subject {
  id        String   @id @default(cuid())
  schoolId  String
  name      String
  code      String?
  @@index([schoolId])
}

model Attendance {
  id         String   @id @default(cuid())
  schoolId   String
  studentId  String?
  teacherId  String?
  date       DateTime
  status     AttendanceStatus // PRESENT, ABSENT, LATE, HALF_DAY, LEAVE
  markedBy   String
  @@index([schoolId, date])
  @@unique([schoolId, studentId, date])
}

model FeeStructure {
  id         String   @id @default(cuid())
  schoolId   String
  classId    String?
  feeHead    String
  amount     Decimal
  academicYearId String
  @@index([schoolId, academicYearId])
}

model FeeTransaction {
  id         String   @id @default(cuid())
  schoolId   String
  studentId  String
  amount     Decimal
  mode       String   // CASH, CHEQUE, ONLINE
  receiptNo  String
  paidAt     DateTime @default(now())
  status     String   // PAID, PARTIAL, REFUNDED
  @@index([schoolId, studentId])
  @@unique([schoolId, receiptNo])
}

model Expense {
  id          String   @id @default(cuid())
  schoolId    String
  category    String
  vendor      String?
  amount      Decimal
  approvedBy  String?
  status      String   // PENDING, APPROVED, REJECTED, PAID
  incurredAt  DateTime
  @@index([schoolId, category])
}

model Payroll {
  id           String   @id @default(cuid())
  schoolId     String
  teacherId    String
  month        Int
  year         Int
  basic        Decimal
  allowances   Json
  deductions   Json
  netPay       Decimal
  status       String   // DRAFT, PROCESSED, PAID
  @@unique([schoolId, teacherId, month, year])
}

model Exam {
  id            String   @id @default(cuid())
  schoolId      String
  name          String
  academicYearId String
  @@index([schoolId, academicYearId])
}

model ExamResult {
  id         String   @id @default(cuid())
  schoolId   String
  examId     String
  studentId  String
  subjectId  String
  marksObtained Decimal
  maxMarks   Decimal
  grade      String?
  @@index([schoolId, examId, studentId])
}

model Book {
  id        String   @id @default(cuid())
  schoolId  String
  title     String
  author    String?
  isbn      String?
  totalCopies Int
  availableCopies Int
  @@index([schoolId])
}

model BookIssue {
  id        String   @id @default(cuid())
  schoolId  String
  bookId    String
  studentId String
  issuedAt  DateTime @default(now())
  dueAt     DateTime
  returnedAt DateTime?
  fine      Decimal?
  @@index([schoolId, studentId])
}

model Enquiry {
  id          String   @id @default(cuid())
  schoolId    String
  name        String
  phone       String
  source      String?
  status      String   // NEW, CONTACTED, VISITED, ADMITTED, LOST
  followUpAt  DateTime?
  convertedStudentId String?
  @@index([schoolId, status])
}

model AuditLog {
  id         String   @id @default(cuid())
  schoolId   String?
  actorId    String
  action     String    // CREATE, UPDATE, DELETE, LOGIN, IMPORT
  entity     String
  entityId   String?
  before     Json?
  after      Json?
  createdAt  DateTime @default(now())
  @@index([schoolId, entity, createdAt])
}

model ImportJob {
  id          String   @id @default(cuid())
  schoolId    String
  module      String    // STUDENT, TEACHER, FEE, EXAM, ...
  fileUrl     String
  status      String    // UPLOADED, MAPPING, VALIDATING, IMPORTING, COMPLETED, FAILED, ROLLED_BACK
  mapping     Json?
  totalRows   Int?
  successRows Int?
  failedRows  Int?
  errorReportUrl String?
  createdBy   String
  createdAt   DateTime @default(now())
  @@index([schoolId, module])
}
```

## 5. Generic Data Import Engine — Architecture

Goal: any module accepts a raw CSV/XLSX upload and a non-technical user can complete an import without IT help.

**Pipeline:**
1. **Upload** — file goes to object storage; an `ImportJob` row is created (status `UPLOADED`).
2. **Sniff & Preview** — backend parses first N rows, detects headers/types, returns them to the frontend.
3. **Column Mapping UI** — user maps raw columns → target module fields (system suggests best-guess matches using fuzzy header matching); unmapped columns can be dropped or sent to `customFields` JSON.
4. **Cleaning Rules (configurable, applied server-side)**
   - Trim whitespace, normalize case for names
   - Parse flexible date formats → ISO
   - De-duplicate by a chosen key (e.g. admission no, email)
   - Drop fully blank rows
5. **Validation (dry-run)** — Zod schema per target module validates each row; produces a per-row pass/fail report without writing to the DB.
6. **User Decision** — import only valid rows now (download error CSV for the rest), or fix mapping and re-run.
5. **Commit (background job via BullMQ)** — bulk-insert valid rows inside a DB transaction batch; writes `AuditLog` entries with action `IMPORT`.
6. **Rollback window** — a "rollback last import" action deletes rows tagged with that `ImportJob.id` within a configurable time window (e.g. 24h), before external references (like fee transactions) can be created against them.

This same pipeline is reused for every module — only the target Zod schema and DB writer differ, so the import engine is a shared service, not duplicated per module.

## 6. API Design Conventions

- REST, versioned: `/api/v1/...`
- Tenant context resolved from JWT (`schoolId` claim), never from a client-supplied header/body field
- Standard envelope: `{ success, data, error, meta }`
- Pagination: `?page=&limit=&sort=`
- Idempotency key required on financial write endpoints (fee collection, payroll run) to prevent double-submits

## 7. Security Architecture

- **AuthN:** JWT access token (15 min) + refresh token (7 days) in HttpOnly, Secure, SameSite=Strict cookies
- **AuthZ:** RBAC map (role → permissions) enforced in backend middleware on every route; frontend hides UI as UX only, never as the security boundary
- **Tenant isolation:** Prisma middleware auto-scopes by `schoolId`; unit tests assert no query can run without it
- **Input validation:** Zod schemas at the controller boundary for every request
- **File uploads:** allow-listed MIME types, size cap, stored privately, served via short-lived signed URLs
- **Rate limiting:** per-IP and per-user limits on `/auth/*` and import endpoints (Redis-backed)
- **Secrets:** `.env` locally, provider secret manager in hosted environments; never committed (enforced by `git-secrets`/pre-commit hook)
- **Transport:** TLS everywhere (Vercel/Render provide this by default)
- **Backups:** daily automated Postgres backups (provider-managed on Neon/Supabase/Render), monthly restore drill
- **Audit:** every mutating action on School, User, Fee*, Payroll, Expense, ExamResult writes an `AuditLog` row

## 8. Caching Strategy

- Redis caches: current academic year per school, RBAC permission map, rate-limit counters
- Cache invalidated on config write (academic year change, role change)
- No caching of financial transaction data (always read fresh)

## 9. Scaling Bottlenecks & Mitigation

| Bottleneck | Mitigation |
|---|---|
| Large CSV import blocking request | Always processed via background worker, never inline in the request |
| Hot `AuditLog` table growth | Partition by month once volume grows; archive to cold storage |
| Cross-tenant query mistakes | Central Prisma middleware + code review checklist + integration tests |
| Free-tier DB connection limits | Use PgBouncer/connection pooling (Prisma Data Proxy or provider pooler) |
| Report generation load | Move heavy reports (payroll run, result publishing) to background jobs with progress polling |

## 10. Deployment Topology

**Phase 1 (free tier):** Vercel (Next.js) → Render (Express API + worker, using Render's free/low-cost web service + background worker) → Neon or Supabase (Postgres, free tier) → Upstash (Redis, free tier) → Cloudinary/Supabase Storage (files).

**Phase 2 (AWS):** Frontend on Vercel or migrated to CloudFront+S3; API on ECS Fargate behind ALB; RDS Postgres; ElastiCache Redis; S3 for files; SQS + workers replacing BullMQ transport (BullMQ code stays, only the queue transport config changes). No application code rewrite required — only environment/config and infra-as-code changes.

See `development.md` for CI/CD and `folder-structure.md` for repo layout.
