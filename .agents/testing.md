# Testing.md — SchoolERP

## 1. Testing Philosophy

Financial (Fees/Payroll/Expense), tenant-isolation, and the Import Engine are the highest-risk areas of this system — they get the deepest test coverage. UI polish gets lighter coverage (visual/manual QA).

## 2. Test Pyramid

| Level | Tool | Target coverage |
|---|---|---|
| Unit | Jest | Services, utils, validators — 80%+ |
| Integration | Jest + Supertest + test DB | API endpoints, tenant isolation — all mutating endpoints |
| E2E | Playwright | Critical user journeys (below) |
| Manual/UAT | Checklist per module | Every module before release sign-off |

## 3. Critical Automated Test Cases (must-have)

### Tenant Isolation (highest priority)
- School A's admin cannot read/update/delete School B's students/fees/etc. via direct API calls, even with a guessed valid ID
- Prisma middleware rejects any query attempted without tenant context in code (regression guard)

### Auth & RBAC
- Expired/invalid JWT rejected on protected routes
- Refresh token rotation works; reused/old refresh token is rejected
- Each role can only hit the endpoints allowed in its permission map (table-driven test over the full RBAC matrix)

### Student / Teacher Modules
- CRUD with valid/invalid payloads (Zod boundary tested)
- Duplicate admission number within a school rejected; same admission number across two schools allowed

### Attendance
- Cannot mark attendance twice for same student/date (unique constraint enforced)
- Bulk mark endpoint handles partial failures without corrupting valid rows

### Fees
- Fee collection is idempotent (same idempotency key does not double-charge/duplicate receipt)
- Dues calculation matches structure minus payments across multiple partial payments
- Receipt number uniqueness per school

### Expense & Payroll
- Approval workflow state machine rejects invalid transitions (e.g., PAID → PENDING)
- Payroll run is re-run-safe (unique constraint on `schoolId+teacherId+month+year` prevents duplicates)

### Examination
- Grade calculation matches configured grading scale boundaries (edge values tested)
- Report card generation includes only published results

### Generic Import Engine
- Dry-run correctly flags: missing required field, wrong data type, duplicate key, malformed date
- Partial import commits only valid rows; failed rows are downloadable with reasons
- Rollback removes exactly the rows tagged with that `importJobId` and nothing else
- Large file (10k+ rows) processes via background worker without blocking the API
- Re-importing the same file after fixing errors does not duplicate already-imported valid rows

### Audit Module
- Every mutating action on School/User/Fee*/Payroll/Expense/ExamResult produces exactly one AuditLog row with correct before/after diff

## 4. E2E Journeys (Playwright)

1. School admin onboards a new school, sets academic year, adds classes/sections
2. Admin imports 200 legacy student records from a messy CSV end-to-end (including one intentionally bad row)
3. Teacher marks attendance for a class
4. Accountant collects a fee payment and prints a receipt
5. Accountant runs payroll for a month and downloads payslips
6. Teacher enters exam marks; Admin publishes results; Student views report card
7. Front desk logs an enquiry and converts it to a student admission

## 5. Non-Functional Testing

- **Load testing:** k6/Artillery on fee collection and attendance-marking endpoints (peak-hour simulation)
- **Security testing:** OWASP ZAP baseline scan pre-release; manual review of tenant-isolation and file-upload handling
- **Backup/restore drill:** monthly restore of a Postgres backup into a scratch environment, verified against a checksum of key tables

## 6. Test Environments & Data

- Isolated test database per CI run (migrated fresh, seeded with 2 fake tenants to catch cross-tenant bugs by default)
- Fixture factories per module (e.g. `createTestSchool()`, `createTestStudent()`) to keep tests readable and DRY

## 7. Release Sign-off Checklist

- [ ] All unit + integration tests green in CI
- [ ] E2E journeys pass on staging
- [ ] No high/critical issues from security scan
- [ ] Manual UAT checklist completed per module
- [ ] `progress.md` updated, migration plan reviewed
