# Allowed-libraries.md — SchoolERP

Only libraries listed here (or approved via a PR that updates this file) may be added to `package.json`. Goal: keep the dependency tree small, auditable, and consistent across modules.

## Frontend (`apps/web`)

| Purpose | Library | Notes |
|---|---|---|
| Framework | `next` | App Router |
| Language | `typescript` | strict mode on |
| UI components | `@mui/material`, `@mui/icons-material` | primary component library |
| Styling | MUI `sx`/theme + `@emotion/react`, `@emotion/styled` | no separate CSS-in-JS lib |
| Forms | `react-hook-form` | per `fe-form-rhf-v1` convention |
| Validation | `zod`, `@hookform/resolvers` | same schemas reused from shared-types where possible |
| Server state / data fetching | `@tanstack/react-query` | server state; not for pure UI state |
| Client/global UI state | `zustand` | for cross-page UI state (e.g. active tenant theme); React Context for small local trees |
| Tables | `@tanstack/react-table` | data-heavy module grids (Attendance, Fees, Exam) |
| Charts (reports) | `recharts` | dashboards/reports |
| Date handling | `date-fns` | no `moment.js` (unmaintained) |
| File parsing (client preview) | `papaparse` (CSV), `xlsx` (SheetJS, Excel) | used in Import Wizard preview step |
| HTTP client | native `fetch` wrapped in `lib/api-client.ts` | no axios unless a specific need arises |
| Testing | `jest`, `@testing-library/react`, `playwright` | unit/component + E2E |
| Linting/formatting | `eslint`, `prettier` | shared config in `packages/config` |

## Backend (`apps/api`)

| Purpose | Library | Notes |
|---|---|---|
| Framework | `express` | layered architecture per `backend-instruction.md` |
| Language | `typescript` | strict mode on |
| ORM | `@prisma/client`, `prisma` | PostgreSQL |
| Validation | `zod` | request boundary validation, also drives Import Engine per-module schemas |
| Auth | `jsonwebtoken`, `bcrypt` (or `argon2`) | JWT + password hashing |
| Rate limiting | `express-rate-limit`, `rate-limit-redis` | Redis-backed |
| Background jobs | `bullmq`, `ioredis` | import jobs, payroll run, report generation |
| File parsing (server) | `papaparse` or `csv-parse` (CSV), `xlsx` (Excel) | Import Engine parsers |
| File storage SDK | `@aws-sdk/client-s3` (S3-compatible: Supabase Storage/Cloudinary/S3) | signed URL generation |
| Logging | `pino` (+ `pino-http`) | structured logs |
| Error tracking | `@sentry/node` | |
| Testing | `jest`, `supertest` | unit + integration |
| Env validation | `zod` (parse `process.env` at boot) | fail fast on missing config |
| Linting/formatting | `eslint`, `prettier` | shared config |

## Explicitly Disallowed (unless a documented exception is added here)

- `moment.js` (unmaintained) → use `date-fns`
- Any UI kit other than MUI (no mixing Ant Design, Chakra, Bootstrap) — keeps design system consistent
- `axios` on the frontend by default — use the shared fetch wrapper unless a concrete need (e.g. request cancellation edge case) is documented
- Raw SQL query libraries bypassing Prisma for tenant-scoped tables — breaks the central tenant-isolation middleware guarantee (architecture.md §3)
- Any library requiring native/binary builds incompatible with Vercel/Render's Node runtime (check before adding)
- Unmaintained/no-longer-updated packages (no commits >2 years, no active security patching)

## Adding a New Library — Process

1. Confirm it's not already covered by an approved library above.
2. Check license (MIT/Apache-2.0/BSD preferred; avoid GPL for backend code shipped as a service is fine, but flag AGPL).
3. Add it to this file in the same PR that introduces it, with purpose and module.
4. Get one reviewer sign-off specifically on the new dependency.
