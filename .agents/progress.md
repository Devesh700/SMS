# Progress.md — SchoolERP

_Update this file at the end of every sprint/work session. Keep the history section append-only._

## 1. Overall Status

| Metric | Value |
|---|---|
| Current phase | Phase 1 — MVP Feature Complete |
| Modules completed | 15 / 15 |
| Last updated | 2026-09-08 |

## 2. Module Status Board

| # | Module | Status | Backend | Frontend | Tests | Import Engine hookup | Notes |
|---|---|---|---|---|---|---|---|
| 1 | Foundation (Auth/RBAC/Tenant) | Done | ☑ | ☑ | ☑ | n/a | Monorepo, Prisma schema, auth & RBAC middleware, JWT cookies |
| 2 | School module | Done | ☑ | ☑ | ☑ | n/a | School onboarding & profile management |
| 3 | Config module | Done | ☑ | ☑ | ☑ | n/a | Academic Year, Class & Section, Subject master data |
| 4 | Student module | Done | ☑ | ☑ | ☑ | ☑ | Admission auto-no, status transitions, profile detail UI |
| 5 | Teacher module | Done | ☑ | ☑ | ☑ | ☑ | Qualifications, joining dates, user account linkage |
| 6 | Attendance module | Done | ☑ | ☑ | ☑ | ☑ | Single/bulk marking, date unique constraint, metrics & UI |
| 7 | Fees module | Done | ☑ | ☑ | ☑ | ☑ | Fee structures, receipt generation `REC-XXXX`, dues math |
| 8 | Expense module | Done | ☑ | ☑ | ☑ | ☑ | Operating expenses, approval workflow state machine |
| 9 | Payroll module | Done | ☑ | ☑ | ☑ | ☑ | Staff monthly payroll batching & net pay calculation |
| 10 | Examination module | Done | ☑ | ☑ | ☑ | ☑ | Exam scheduling, marks entry grid, report cards |
| 11 | Courses module | Done | ☑ | ☑ | ☑ | ☑ | Class-subject-teacher mappings & course catalog |
| 12 | Library/Book module | Done | ☑ | ☑ | ☑ | ☑ | Book catalog, issue/return lending, copy availability |
| 13 | Enquiries module | Done | ☑ | ☑ | ☑ | ☑ | Admission prospect pipeline, follow-up tracking |
| 14 | Audit module | Done | ☑ | ☑ | ☑ | n/a | Immutable system audit log for sensitive entity operations |
| 15 | Generic Import Engine (core) | Done | ☑ | ☑ | ☑ | n/a | Header sniffer, column mapper UI, Zod dry-run validation, batch execution |
| 16 | Video Classes (Phase 2) | Backlog | ☐ | ☐ | ☐ | ☐ | Future scope |

Status values: `Not started` / `In progress` / `Blocked` / `Done`

## 3. Current Sprint

- **Sprint goal:** MVP Finalization & Readiness Verification (All 15 MVP Modules Delivered)
- **Start / End date:** 2026-09-08
- **Tasks in progress:**
  - [x] All 15 MVP backend API modules & Prisma database schemas
  - [x] 13 Jest unit & tenant-isolation test suites (100% passing)
  - [x] Next.js 14 App Router UI pages & MUI indigo design theme (0 TypeScript errors)
- **Blockers:** None

## 4. Milestones

| Milestone | Target date | Status |
|---|---|---|
| Foundation + Auth ready | 2026-09-08 | Done |
| Student/Teacher modules usable | 2026-09-08 | Done |
| Attendance module usable | 2026-09-08 | Done |
| Fees + Expense live | 2026-09-08 | Done |
| Payroll, Courses & Examination live | 2026-09-08 | Done |
| Support Modules (Library, Enquiries, Audit) live | 2026-09-08 | Done |
| Generic Data Import Engine live | 2026-09-08 | Done |
| MVP feature-complete on staging | 2026-09-08 | Done |
| First pilot school onboarded | | Ready |
| AWS migration | | Backlog |

## 5. Decision Log

| Date | Decision | Reason |
|---|---|---|
| 2026-09-08 | Generic Data Import Engine header sniffer & dry-run Zod validator | Prevents partial or corrupted legacy data imports from breaking production database state |
| 2026-09-08 | Transactional book copy decrements/increments on issue/return | Guarantees library inventory consistency under concurrent borrow requests |
| 2026-09-08 | Lead status pipeline workflow (NEW → CONTACTED → VISITED → ADMITTED → LOST) | Standard admissions funnel for school front desk operations |
| 2026-09-08 | Immutable system audit trail for entity mutations | Security compliance and accountability across school staff actions |
| 2026-09-08 | Percentage grading math standard (A+ >= 90, A >= 80, B >= 70, C >= 60, F < 60) | Standard academic evaluation for student report card generation |
| 2026-09-08 | Net Pay calculation = Basic + sum(Allowances) - sum(Deductions) | Accurate staff payroll processing |
| 2026-09-08 | Use exact Prisma Decimal for money fields (Fees & Expenses) | Prevents floating-point rounding errors on financial transactions |
| 2026-09-08 | Strict state machine enforcement on expense voucher approvals | Prevents illegal state transitions (e.g. PAID → PENDING) |
| 2026-09-08 | Date normalization to UTC midnight for attendance records | Prevents timezone drift from causing duplicate daily attendance records |
| 2026-09-08 | Prisma upsert transactions for bulk marking | Ensures safe idempotency when updating same-day attendance entries |
| 2026-09-08 | Auto-generate admission numbers in format `ADM-XXXX` if user leaves blank | Streamlines student enrollment while permitting custom numbers |
| 2026-09-08 | Optional user account creation on teacher profile registration | Allows staff records without requiring system login credentials immediately |
| 2026-09-08 | Monorepo layout with npm workspaces (`apps/web`, `apps/api`, `packages/shared-types`) | Shared types, zero DTO drift |
| _(seed)_ | PostgreSQL + Prisma chosen | Relational integrity for fees/payroll/exams |
| _(seed)_ | Multi-tenant SaaS, shared schema + `school_id` | Cost-efficient on free-tier hosting, simpler migrations |
| _(seed)_ | Phase 1 hosting: Vercel + Render + Neon/Supabase + Upstash | Free-tier friendly, no rewrite needed for AWS later |

## 6. History Log

_-(append new entries at the top, do not delete old ones)_

- `2026-09-08` — Completed Sprint 7 (Generic Data Import Engine end-to-end: CSV header sniffer, dynamic column mapping tool, dry-run Zod validator, batch execution pipeline, Jest test suites, and Next.js `/import` wizard). ALL 15 MVP MODULES FULLY DELIVERED!
- `2026-09-08` — Completed Sprint 6 (Support Modules & Cross-Cutting Audit Log end-to-end: Library/Book copy inventory & loan tracking, Enquiries lead conversion pipeline, immutable Audit Log activity recorder, Jest test suites, and Next.js `/library`, `/enquiries`, `/audit` pages).
- `2026-09-08` — Completed Sprint 5 (Payroll, Examination, and Courses modules end-to-end: monthly staff payroll batching, exam scheduling, grade/mark evaluation, report card assembly, course allocation catalog, Jest test suites, and Next.js `/payroll`, `/examinations`, `/courses` dashboards).
- `2026-09-08` — Completed Sprint 4 (Fees & Expense modules end-to-end: Decimal money fields, receipt auto-generation `REC-XXXX`, student dues math, approval state machine, Jest test suite, and Next.js `/fees` & `/expenses` dashboards).
- `2026-09-08` — Completed Sprint 3 (Attendance module end-to-end: date normalization, bulk upsert transactions, attendance rate percentage metrics, Jest test suite, and Next.js `/attendance` interactive marking grid & summary report).
- `2026-09-08` — Completed Sprint 2 (Student & Teacher modules end-to-end: admission auto-numbering, status transitions, user account linkage, tenant isolation Jest tests, and Next.js `/students`, `/students/[id]`, `/teachers` interfaces).
- `2026-09-08` — Completed Sprint 1 (Foundation, Auth/RBAC/Tenant Middleware, School Module, Config Module, Shared Types, Jest test suite, and Next.js Frontend Shell with MUI theme & navigation).
- `[date]` — Documentation suite created (brd/architecture/design/development/testing/progress/folder-structure/allowed-libraries/frontend-instruction/backend-instruction/coding-standard).




