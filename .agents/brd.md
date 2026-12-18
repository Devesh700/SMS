# Business Requirements Document (BRD)
## Project: SchoolERP — Multi-Tenant School Management SaaS

**Version:** 1.0
**Status:** Draft for review
**Owner:** Product/Engineering

---

## 1. Purpose

SchoolERP is a multi-tenant SaaS platform that lets multiple schools (tenants) independently manage academics, attendance, fees, payroll, expenses, examinations, admissions/enquiries, and administration from one system, while keeping each school's data fully isolated. A core requirement is a **generic data-import engine** that lets a non-technical user upload messy/raw legacy data (Excel/CSV) for any module and have the system clean, map, and migrate it with minimal manual effort.

## 2. Business Objectives

- Replace fragmented spreadsheets/registers with a single system of record per school.
- Onboard existing schools quickly via self-serve legacy data import (students, staff, fees history, marks, etc.).
- Provide role-based access so Admin, Principal, Teacher, Accountant, and Student/Parent each see only what's relevant.
- Ensure financial modules (fees, expense, payroll) are auditable and reconcilable.
- Keep infrastructure cost low at launch (free-tier hosting) while architected to scale to AWS later without a rewrite.

## 3. Stakeholders

| Stakeholder | Interest |
|---|---|
| Platform Owner (Super Admin) | Tenant onboarding, billing, platform health |
| School Admin | Full control of their school's configuration and data |
| Principal / Management | Reports, oversight, approvals |
| Teacher | Attendance, marks, courses, video classes |
| Accountant | Fees, expenses, payroll |
| Front Office / Enquiry Desk | Admissions/enquiries pipeline |
| Student / Parent | View attendance, fees, results, courses |
| Auditor (internal/external) | Read-only audit trail access |

## 4. Scope

### 4.1 In Scope (Phase 1 — MVP)
- Multi-tenant School module (tenant onboarding & config)
- Admin module (roles, permissions, users)
- Student module (profile, enrollment, documents)
- Teacher module (profile, subject/class assignment)
- Attendance module (student + staff)
- Fees module (structure, collection, receipts, dues)
- Expense module (categories, vouchers, approvals)
- Payroll module (salary structure, generation, payslips)
- Examination module (exams, marks, report cards, grading)
- Courses & Class/Section module
- Book/Library module (catalog, issue/return)
- Enquiries/Admissions module (lead pipeline)
- Config module (academic year, class, section, subject master data)
- Audit module (activity logs across all modules)
- **Generic Data Import Engine** (raw file upload → mapping → validation → import) for every module above

### 4.2 In Scope (Phase 2 — Future)
- Video Classes module (live/recorded classes, integration with a video provider)
- Parent/Student mobile app
- SMS/WhatsApp/Email notification center
- Online fee payment gateway integration
- Biometric/RFID attendance device integration
- Advanced analytics/BI dashboards

### 4.3 Out of Scope (for now)
- Transport/bus tracking module
- Hostel management module
- LMS-grade content authoring tools
- Government compliance reporting specific to a single country/board (handled as configurable custom fields instead)

## 5. User Roles & Access Levels

| Role | Scope |
|---|---|
| Super Admin | Cross-tenant: manage schools, plans, platform config |
| School Admin | Full access within their school (tenant) |
| Principal | Read-heavy + approvals within school |
| Teacher | Assigned classes/subjects only |
| Accountant | Fees, expense, payroll modules |
| Front Desk | Enquiries module only |
| Student | Self-service, read-only academic data |
| Parent | Read-only for linked student(s) |
| Auditor | Read-only, audit module + reports |

## 6. Functional Requirements by Module

### 6.1 School Module
- Register/onboard a school (tenant) with subdomain or code
- School profile: name, logo, address, board/affiliation, academic year settings
- Subscription/plan tracking (for future billing)

### 6.2 Admin Module
- User management (create/deactivate/reset password)
- Role & permission management (RBAC, custom roles per school)
- Module-level feature toggles per school

### 6.3 Config Module
- Academic year setup, class & section master, subject master
- Grading scale configuration, fee heads, expense categories
- Custom fields per module (to absorb school-specific data without schema changes)

### 6.4 Student Module
- Admission form, student profile, guardian details, documents upload
- Class/section assignment, promotion/transfer, ID card generation
- Student status (active/alumni/transferred/dropped)

### 6.5 Teacher Module
- Staff profile, qualifications, documents
- Subject/class/section assignment, timetable association
- Leave requests (basic)

### 6.6 Attendance Module
- Daily attendance (student, by class/section) and staff attendance
- Bulk marking, leave/holiday calendar awareness
- Attendance reports (daily/monthly/student-wise/class-wise), low-attendance alerts

### 6.7 Fees Module
- Fee structure builder (per class, per term, per fee head)
- Fee collection (cash/cheque/online — Phase 2 for online), receipt generation
- Dues tracking, discounts/scholarships, late-fee rules
- Fee reports: collection summary, defaulter list

### 6.8 Expense Module
- Expense categories, vendor records
- Expense voucher entry with approval workflow
- Expense reports by category/date range

### 6.9 Payroll Module
- Salary structure (basic, allowances, deductions) per staff
- Monthly payroll run, payslip generation
- Statutory deduction fields (configurable, not hardcoded to one country)

### 6.10 Examination Module
- Exam scheduling, subject-wise marks entry
- Grading/percentage calculation, report card generation
- Result publishing, rank list

### 6.11 Courses Module
- Course/subject catalog, syllabus attachment
- Class-subject-teacher mapping

### 6.12 Book/Library Module
- Book catalog (title, author, ISBN, copies)
- Issue/return tracking, due-date fines

### 6.13 Enquiries Module
- Lead capture (walk-in/phone/online), follow-up tracking
- Status pipeline (new → contacted → visited → admitted/lost)
- Conversion to Student record on admission

### 6.14 Audit Module
- Immutable log of create/update/delete across all modules: who, when, what changed
- Filterable audit viewer for Admin/Auditor

### 6.15 Video Classes Module (Future)
- Schedule live classes, share join links, recording library
- Attendance auto-capture from video session

### 6.16 Generic Data Import Engine (cross-cutting)
- Upload raw CSV/XLSX for any module
- Auto-detect columns, let user map columns → system fields
- Preview + validation (type checks, required fields, duplicate detection)
- Data cleaning helpers: trim whitespace, fix date formats, case normalization, remove blank rows
- Partial import support (import valid rows, download error report for invalid rows)
- Dry-run mode before committing
- Import history log (who imported what, when, rollback option within a time window)

## 7. Non-Functional Requirements

- **Multi-tenancy:** strict data isolation between schools at the query layer
- **Performance:** P95 API response < 500ms under normal load; imports run as background jobs, not blocking requests
- **Availability:** target 99.5% uptime on free-tier phase, 99.9% post-AWS migration
- **Scalability:** stateless backend so it can scale horizontally later on AWS
- **Usability:** import flow must be usable by a non-technical school admin without training
- **Portability:** infrastructure must not lock into one vendor (Vercel/Netlify/Render now → AWS later)
- **Auditability:** every financial and academic-record change must be traceable
- **Data retention:** soft-delete by default; hard delete only via explicit admin action with audit trail

## 8. Security Guardrails (summary — full detail in architecture.md)

- Row-level tenant isolation (`school_id` scoping on every query, enforced centrally, never left to per-endpoint discipline)
- JWT access + refresh tokens, HttpOnly cookies, short-lived access tokens
- RBAC with server-side permission checks (not just UI hiding)
- Input validation (Zod) on every request boundary
- File upload validation: type/size limits, virus-scan hook, private storage with signed URLs
- Rate limiting & brute-force protection on auth endpoints
- Encryption at rest (DB provider) and in transit (TLS everywhere)
- Audit logging of all sensitive actions (fees, payroll, role changes, deletions)
- Secrets managed via environment variables/secret manager, never committed
- Regular automated backups with tested restore procedure

## 9. Assumptions

- Each tenant (school) operates in one timezone/academic calendar at a time (multi-calendar is Phase 2).
- Payments are offline (cash/cheque) in Phase 1; gateway integration is Phase 2.
- Legacy data provided by schools is inconsistent and must be cleaned during import, not before.

## 10. Constraints

- Phase 1 must run on free/low-cost hosting tiers (Vercel, Netlify, Render, managed free Postgres).
- Architecture must not require a rewrite when moving to AWS.

## 11. Success Metrics

- A school admin can complete legacy student+fee data import for 500+ records without developer help.
- Time-to-onboard a new school (signup → usable system) under 1 day.
- Zero cross-tenant data leaks in security testing.
- Audit trail covers 100% of financial transactions.

## 12. Related Documents

`architecture.md` · `design.md` · `development.md` · `testing.md` · `progress.md` · `folder-structure.md` · `allowed-libraries.md` · `frontend-instruction.md` · `backend-instruction.md` · `coding-standard.md`
