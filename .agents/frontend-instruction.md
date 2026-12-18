# Frontend-instruction.md — SchoolERP

Stack: **Next.js (App Router) + TypeScript + MUI**. See `allowed-libraries.md` for the approved package list.

## 1. Project Conventions

- One route folder per module under `app/(dashboard)/<module>/`, mirroring `folder-structure.md`.
- Pages are thin: fetch/compose only. All real logic lives in `components/modules/<module>/` or `features/<module>/` hooks.
- Every component has an explicit TypeScript props interface — no `any`, no implicit props.

## 2. Component Rules (per `fe-component-v1`)

- Components are reusable and self-contained: no reaching into global state from a "dumb" UI component — pass data via props.
- No inline style hacks (`style={{...}}`); use MUI's `sx` prop or theme tokens.
- Shared primitives (Button, DataTable, FormField, ConfirmDialog, StatusBadge) live in `components/ui/` and are used everywhere — do not re-implement a table or a confirm dialog per module.
- Every list/table screen must implement: loading state, empty state, error state (see `design.md` §6) — not just the happy path.

## 3. State Management (per `fe-state-strategy-v1`)

| Kind of state | Tool | Example |
|---|---|---|
| Server data (comes from API) | `@tanstack/react-query` | student list, fee dues, attendance records |
| Cross-page UI state | `zustand` | active school theme, sidebar collapsed state |
| Local component state | `useState`/`useReducer` | form field focus, modal open/close |

Rule of thumb: if the data comes from the backend, it's React Query's job — do not duplicate it into Zustand/Context "for convenience." This avoids stale-cache bugs.

## 4. Forms (per `fe-form-rhf-v1`)

- All forms use `react-hook-form` + `zod` via `@hookform/resolvers/zod`.
- Validation schema for a module's form should be imported from `shared-types` if the backend already defines it (single source of truth), not redefined on the frontend.
- Every form field shows inline error text tied to its `name`, not a generic top-of-form error blob.
- Submit buttons disable + show a loading indicator during submission; never allow double-submit on financial forms (Fees, Payroll, Expense).

## 5. Data Fetching Rules

- All HTTP calls go through `lib/api-client.ts` (adds auth header/cookie handling, error normalization) — no ad-hoc `fetch` calls inside components.
- React Query keys are namespaced by module and tenant-safe (backend already scopes by tenant, but keys should still be structured as `['students', schoolId, filters]` to avoid cross-tenant cache bleed if a user ever switches tenant context, e.g. Super Admin impersonation).
- Mutations invalidate the exact query keys they affect — do not blanket-invalidate the whole cache.

## 6. Import Wizard Frontend Rules (see design.md §4.1)

- The wizard is a single generic component parameterized by `module` (student/teacher/fee/etc.) — do not build a separate wizard per module.
- Step state (upload → map → clean → validate → confirm → result) lives in one local reducer within the wizard, not spread across global state.
- All validation-error tables must be sortable/filterable and support CSV export of just the failed rows.

## 7. Accessibility & Responsiveness

- Every interactive element reachable by keyboard (Tab order tested).
- Use MUI's built-in accessibility props (`aria-label`, `aria-describedby`) rather than hand-rolling.
- Primary flows must render usably at tablet width (768px) minimum.

## 8. Testing Expectations

- Every shared `components/ui/` primitive has a component test (`@testing-library/react`).
- Every module's "happy path" (list → create → edit) has a Playwright E2E test.
- Do not mock React Query in a way that hides real error-state bugs — test the error branch explicitly.

## 9. Performance

- Use Next.js server components for read-heavy, non-interactive pages (reports); client components only where interactivity is needed.
- Paginate every list endpoint consumption — no "fetch all 5000 students into a table" without pagination/virtualization.
- Import Wizard preview only ever renders a sample (first ~50 rows), never the full uploaded file, in the browser.
