# Folder-structure.md — SchoolERP

Monorepo layout (single repo, two deployable apps + shared packages).

```
school-erp/
├─ apps/
│  ├─ web/                          # Next.js frontend (deploys to Vercel)
│  │  ├─ src/
│  │  │  ├─ app/                    # App Router
│  │  │  │  ├─ (auth)/login/
│  │  │  │  ├─ (dashboard)/
│  │  │  │  │  ├─ students/
│  │  │  │  │  ├─ teachers/
│  │  │  │  │  ├─ attendance/
│  │  │  │  │  ├─ fees/
│  │  │  │  │  ├─ expenses/
│  │  │  │  │  ├─ payroll/
│  │  │  │  │  ├─ examinations/
│  │  │  │  │  ├─ courses/
│  │  │  │  │  ├─ library/
│  │  │  │  │  ├─ enquiries/
│  │  │  │  │  ├─ video-classes/    # Phase 2
│  │  │  │  │  ├─ config/
│  │  │  │  │  ├─ admin/
│  │  │  │  │  └─ import/           # generic import wizard, module passed as param
│  │  │  │  └─ layout.tsx
│  │  │  ├─ components/
│  │  │  │  ├─ ui/                  # generic reusable (Button, DataTable, FormField)
│  │  │  │  └─ modules/             # module-specific components, mirrors app/ routes
│  │  │  ├─ features/               # RTK-Query/React-Query hooks per module
│  │  │  ├─ lib/                    # api client, auth helpers, formatters
│  │  │  ├─ hooks/
│  │  │  ├─ types/
│  │  │  └─ styles/                 # MUI theme
│  │  ├─ public/
│  │  ├─ next.config.js
│  │  └─ package.json
│  │
│  ├─ api/                          # Express backend (deploys to Render)
│  │  ├─ src/
│  │  │  ├─ modules/
│  │  │  │  ├─ auth/
│  │  │  │  ├─ school/
│  │  │  │  ├─ config/
│  │  │  │  ├─ student/
│  │  │  │  │  ├─ student.route.ts
│  │  │  │  │  ├─ student.controller.ts
│  │  │  │  │  ├─ student.service.ts
│  │  │  │  │  ├─ student.repository.ts
│  │  │  │  │  ├─ student.schema.ts     # Zod
│  │  │  │  │  └─ student.test.ts
│  │  │  │  ├─ teacher/                 # same sub-structure as student/
│  │  │  │  ├─ attendance/
│  │  │  │  ├─ fees/
│  │  │  │  ├─ expense/
│  │  │  │  ├─ payroll/
│  │  │  │  ├─ examination/
│  │  │  │  ├─ courses/
│  │  │  │  ├─ library/
│  │  │  │  ├─ enquiries/
│  │  │  │  ├─ audit/
│  │  │  │  ├─ import/                  # generic import engine core
│  │  │  │  │  ├─ import.route.ts
│  │  │  │  │  ├─ import.controller.ts
│  │  │  │  │  ├─ import.service.ts
│  │  │  │  │  ├─ parsers/              # csv.ts, xlsx.ts
│  │  │  │  │  ├─ cleaning/             # trim, date-normalize, dedupe
│  │  │  │  │  ├─ validators/           # per-module Zod schema registry
│  │  │  │  │  └─ worker.ts             # BullMQ processor
│  │  │  │  └─ video-classes/           # Phase 2 stub
│  │  │  ├─ middleware/
│  │  │  │  ├─ tenant-context.ts
│  │  │  │  ├─ rbac.ts
│  │  │  │  ├─ error-handler.ts
│  │  │  │  ├─ rate-limit.ts
│  │  │  │  └─ auth.ts
│  │  │  ├─ prisma/
│  │  │  │  ├─ schema.prisma
│  │  │  │  └─ migrations/
│  │  │  ├─ lib/                        # logger, redis client, storage client
│  │  │  ├─ jobs/                       # non-import background jobs (payroll run, reports)
│  │  │  └─ server.ts
│  │  └─ package.json
│  │
│  └─ worker/                       # optional standalone worker process (BullMQ) if split from api
│     └─ src/index.ts
│
├─ packages/
│  ├─ shared-types/                 # TS types shared between web and api (DTOs, enums)
│  ├─ config/                       # eslint/prettier/tsconfig base configs
│  └─ ui-tokens/                    # design tokens shared with frontend theme
│
├─ docs/                            # this documentation suite
│  ├─ brd.md
│  ├─ architecture.md
│  ├─ design.md
│  ├─ development.md
│  ├─ testing.md
│  ├─ progress.md
│  ├─ folder-structure.md
│  ├─ allowed-libraries.md
│  ├─ frontend-instruction.md
│  ├─ backend-instruction.md
│  └─ coding-standard.md
│
├─ .github/workflows/               # CI/CD pipelines
├─ .env.example
├─ turbo.json / nx.json             # monorepo task runner (pick one)
└─ package.json
```

## Notes

- Every backend module folder follows the identical `route → controller → service → repository → schema → test` shape so any developer can navigate a new module instantly.
- The `import/` module is generic: it does not know about "students" or "fees" — it only knows a "target schema" registered by each module, keeping it reusable.
- `shared-types` prevents drift between frontend and backend DTOs (e.g. `StudentDTO` defined once).
