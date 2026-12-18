# Design.md — SchoolERP UI/UX

## 1. Design Principles

- **Role-first dashboards** — each role sees a purpose-built home screen (Admin ≠ Teacher ≠ Accountant), not one generic dashboard with hidden widgets.
- **Import-friendly, not developer-friendly** — the data import wizard is the single most important screen for adoption; it must guide a non-technical user step by step with plain-language errors ("Row 12: date of birth is not a valid date" not "Invalid ISO8601").
- **Progressive disclosure** — advanced/config options (custom fields, fee rules) live one level deeper, not on the primary flow.
- **Consistency over novelty** — one design system (MUI theme) across every module so a user who learns Fees can immediately use Expense.

## 2. Design System

- **Component library:** MUI (Material UI) with a custom theme (brand palette, per-tenant primary color optional in Phase 2 for white-labeling)
- **Typography:** one primary font, 3 weight levels max
- **Color usage:** semantic colors only — success (fee paid), warning (dues pending), error (validation failure), info (informational banners)
- **Density:** compact tables for data-heavy modules (Attendance, Fees, Exam) with a "comfortable/compact" toggle
- **Icons:** MUI Icons / lucide-react, consistent icon per module across nav and cards

## 3. Information Architecture (Navigation)

```
├─ Dashboard (role-specific)
├─ Students
│   ├─ All Students / Add Student / Import
│   ├─ Promotions / Transfers
├─ Teachers/Staff
│   ├─ All Staff / Add Staff / Import
├─ Attendance
│   ├─ Mark Attendance / Reports
├─ Fees
│   ├─ Fee Structure / Collect Fee / Dues / Import History
├─ Expenses
│   ├─ Vouchers / Categories / Approvals
├─ Payroll
│   ├─ Salary Structures / Run Payroll / Payslips
├─ Examinations
│   ├─ Exams / Marks Entry / Report Cards / Results
├─ Courses
│   ├─ Subjects / Class-Subject Mapping
├─ Library
│   ├─ Catalog / Issue-Return
├─ Enquiries
│   ├─ Pipeline Board / Add Enquiry
├─ Video Classes (Phase 2)
├─ Config
│   ├─ Academic Year / Classes & Sections / Fee Heads / Custom Fields
├─ Admin
│   ├─ Users & Roles / School Profile / Audit Log
```

## 4. Key Screen Flows

### 4.1 Data Import Wizard (shared across modules)
1. **Select module** → **Upload file** (drag-drop, .csv/.xlsx)
2. **Preview & Map Columns** — left: raw column + sample values; right: dropdown to map to a system field or "Custom field" or "Ignore"
3. **Cleaning options** panel — toggles: trim spaces, normalize dates, skip blank rows, de-duplicate by [field]
4. **Validation Report** — summary counts (Valid / Fixable / Invalid), table of failing rows with reason, inline "fix and re-check" for simple issues
5. **Confirm Import** — shows "X rows will be imported now, Y rows skipped (download report)"
6. **Result screen** — success count, link to imported records, "Undo this import" button (visible during rollback window)

### 4.2 Attendance Marking
- Select class/section → date defaults to today → grid of students with Present/Absent/Late toggle (bulk "mark all present" then exceptions) → Save → confirmation toast + running count of absentees.

### 4.3 Fee Collection
- Search student → shows fee structure vs. paid vs. due → select fee head(s) to collect → enter amount/mode → generate receipt (printable/PDF) → auto-updates dues.

### 4.4 Payroll Run
- Select month → system pre-fills from salary structures → admin reviews/adjusts allowances/deductions per staff → "Process Payroll" (background job) → progress indicator → payslips generated, downloadable/emailable.

### 4.5 Examination & Report Card
- Create exam → assign subjects/max marks → marks entry grid per class/subject (teacher role) → auto grade calculation per config scale → Admin publishes results → report card PDF per student.

### 4.6 Enquiry Pipeline
- Kanban-style board: New → Contacted → Visited → Admitted/Lost, drag-and-drop status change, "Convert to Student" button on Admitted card pre-fills the admission form.

## 5. Accessibility & Responsiveness

- WCAG 2.1 AA color contrast minimum
- All primary flows usable on tablet (front-desk/teacher use tablets often); desktop-first, tablet-friendly, phone view read-mostly in Phase 1
- Keyboard navigable forms; labelled inputs (no placeholder-only labels)

## 6. Error & Empty States

- Every list screen has a designed empty state with a primary CTA (e.g., "No students yet — Add Student or Import from file")
- Import errors are always downloadable as a CSV with an added `error_reason` column
- Financial actions (fee collection, payroll run, delete) require a confirmation dialog stating the exact consequence

## 7. Notification Patterns

- Toasts for transient success/failure
- Persistent banner for system-level issues (e.g., "Payroll run in progress — 40%")
- Phase 2: in-app notification center + email/SMS for fee due reminders, exam result publishing
