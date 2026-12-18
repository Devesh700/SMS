# School ERP (SMS) Production Deployment Guide

This guide covers deploying the **School ERP** monorepo with:
- **PostgreSQL Database**: [Supabase](https://supabase.com) (using dual connection strings: pooled `DATABASE_URL` + direct `DIRECT_URL`)
- **Backend API (`apps/api`)**: [Render](https://render.com) (Express + Prisma)
- **Frontend Web App (`apps/web`)**: [Vercel](https://vercel.com) **and** [Netlify](https://www.netlify.com) (Next.js 14)

---

## 1. Architecture & Cross-Origin Auth Overview

- `apps/web` communicates with `apps/api` via `NEXT_PUBLIC_API_URL` (e.g., `https://your-api.onrender.com/api/v1`) with `credentials: "include"` (`apps/web/src/lib/api-client.ts`).
- `apps/api` sets `httpOnly` JWT cookies (`accessToken`, `refreshToken`) in `apps/api/src/modules/auth/auth.controller.ts`.
- Because frontend (Vercel/Netlify) and backend (Render) run on different domains (`*.vercel.app` / `*.netlify.app` vs `*.onrender.com`), `apps/api` is configured to:
  1. Enable `app.set("trust proxy", 1)` when `NODE_ENV=production` (`apps/api/src/server.ts`).
  2. Default `COOKIE_SAME_SITE` to `"none"` and `secure: true` in production so browsers send cookies cross-origin over HTTPS.
  3. Validate `CORS_ORIGIN` as a comma-separated allowlist with `credentials: true`.

---

## 2. Step 1 — Database Setup on Supabase

1. Create a new project in **Supabase**.
2. Go to **Project Settings → Database → Connection string**.
3. Copy **both** connection strings (replace `[YOUR-PASSWORD]` with your database password, and URL-encode special characters in the password if needed):
   - **Transaction Pooler (port `6543`)** → use for `DATABASE_URL`:
     ```text
     postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
     ```
   - **Direct Connection (port `5432`)** (or Session Pooler on port `5432` if your build host is IPv4-only) → use for `DIRECT_URL`:
     ```text
     postgresql://postgres.<project-ref>:<password>@db.<project-ref>.supabase.co:5432/postgres
     ```
     > **Why dual URIs?** `apps/api/prisma/schema.prisma` sets both `url = env("DATABASE_URL")` and `directUrl = env("DIRECT_URL")`. Runtime queries use the PgBouncer transaction pooler (`6543`), while Prisma schema pushes/migrations (`prisma migrate deploy` / `prisma db push`) require a direct non-pooled connection (`5432`) for advisory locks and DDL statements.
     >
     > **IPv4 Note for Render / GitHub Actions**: Supabase direct hosts (`db.<ref>.supabase.co:5432`) may resolve to IPv6 unless the IPv4 add-on is enabled. If your deployment/CI environment is IPv4-only and cannot reach `db.<ref>.supabase.co:5432`, use Supabase's **Session mode pooler** on port `5432` (`aws-0-<region>.pooler.supabase.com:5432/postgres`) as `DIRECT_URL`.

4. Push the Prisma schema and seed initial data from your local machine (or CI) before first boot:
   ```bash
   cd apps/api
   # Set DATABASE_URL and DIRECT_URL in your shell or apps/api/.env first
   npx prisma db push
   npx prisma generate
   npm run seed
   ```
   *(If using versioned Prisma migrations instead of `db push`, run `npx prisma migrate deploy`.)*

---

## 3. Step 2 — Deploy Backend (`apps/api`) on Render

1. Push the repository to GitHub/GitLab.
2. In **Render Dashboard**, click **New + → Web Service** and connect your repository.
3. Configure the service settings:
   - **Name**: `school-erp-api` (or preferred name)
   - **Root Directory**: *(leave empty — monorepo root, so npm workspaces resolve `@school-erp/shared-types` cleanly)*
   - **Runtime**: `Node`
   - **Build Command**:
     ```bash
     npm install && npm --prefix packages/shared-types run build && npm --prefix apps/api run prisma:generate && npm --prefix apps/api run build
     ```
   - **Start Command**:
     ```bash
     npm --prefix apps/api run start
     ```
   - **Health Check Path**: `/health` (`apps/api/src/server.ts` exposes `GET /health`)

4. Configure **Environment Variables** in Render:

   | Key | Value / Notes |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `PORT` | `4000` *(Render also injects `PORT` automatically; `env.ts` reads `process.env.PORT`)* |
   | `DATABASE_URL` | Supabase **Transaction Pooler** URI (`:6543/postgres?pgbouncer=true`) |
   | `DIRECT_URL` | Supabase **Direct** (or Session `:5432`) URI |
   | `JWT_ACCESS_SECRET` | Random secret, **at least 16 characters** (recommended 32+ chars) |
   | `JWT_REFRESH_SECRET` | Different random secret, **at least 16 characters** (recommended 32+ chars) |
   | `CORS_ORIGIN` | Comma-separated exact frontend origins, e.g. `https://your-app.vercel.app,https://your-app.netlify.app` *(no trailing slash)* |
   | `COOKIE_SAME_SITE` | `none` *(required for cross-origin cookies between Vercel/Netlify and Render; defaults to `none` when `NODE_ENV=production`)* |

5. Deploy and verify `https://<your-render-service>.onrender.com/health` returns `{"status":"ok", ...}`.

---

## 4. Step 3A — Deploy Frontend (`apps/web`) on Vercel

1. In **Vercel Dashboard**, click **Add New → Project** and import your Git repository.
2. Configure **Project Settings**:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `apps/web`
   - **Install Command**:
     ```bash
     npm install --prefix ../..
     ```
   - **Build Command**:
     ```bash
     npm --prefix ../.. run build --workspace=@school-erp/shared-types && npm run build
     ```
   *(Alternatively, leave Root Directory as repo root `.`, set Build Command to `npm --prefix packages/shared-types run build && npm --prefix apps/web run build`, and Output Directory to `apps/web/.next`.)*
3. Add **Environment Variables** in Vercel:

   | Key | Value |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://<your-render-service>.onrender.com/api/v1` *(no trailing slash)* |

4. Deploy. Once Vercel assigns your production domain (e.g. `https://school-erp-web.vercel.app`), ensure that exact origin is included in Render's `CORS_ORIGIN` and redeploy Render if changed.

---

## 5. Step 3B — Deploy Frontend (`apps/web`) on Netlify

1. In **Netlify Dashboard**, click **Add new site → Import an existing project** and connect your Git repository.
2. Configure **Build settings**:
   - **Base directory**: `apps/web`
   - **Package directory**: `apps/web` *(if prompted in monorepo settings)*
   - **Build command**:
     ```bash
     npm --prefix ../.. run build --workspace=@school-erp/shared-types && npm run build
     ```
   - **Publish directory**: `.next` *(or `apps/web/.next` if building from repo root)*
   - **Plugin / Runtime**: Netlify's official **OpenNext / Next.js Runtime** (`@netlify/plugin-nextjs`), which Netlify enables automatically for Next.js sites.
   *(If you prefer config-as-code, you can also configure `[build]` with `base = "apps/web"`, `command = "npm --prefix ../.. run build --workspace=@school-erp/shared-types && npm run build"`, `publish = ".next"`.)*
3. Add **Environment Variables** in Netlify (**Site configuration → Environment variables**):

   | Key | Value |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://<your-render-service>.onrender.com/api/v1` *(no trailing slash)* |

4. Deploy and copy your Netlify URL (e.g. `https://school-erp-web.netlify.app`) into Render's `CORS_ORIGIN` list.

---

## 6. Post-Deployment Verification Checklist

- [ ] `GET https://<render-api>/health` returns HTTP `200` with `{"status":"ok"}`.
- [ ] Opening the deployed Vercel or Netlify URL loads `/login` with zero CORS errors in DevTools Console.
- [ ] Signing in sets `accessToken` and `refreshToken` cookies (`HttpOnly; Secure; SameSite=None`) and loads dashboard KPIs cleanly.
- [ ] Note on **third-party cookie blocking**: Because `apps/web` and `apps/api` sit on separate public suffixes (`vercel.app` / `netlify.app` vs `onrender.com`), browsers with strict cross-site cookie blocking (e.g., Safari ITP / Incognito) may block cross-site cookies unless both apps share a custom parent domain (e.g., `app.yourschool.com` and `api.yourschool.com`). Using a custom domain with subdomains lets you optionally set `COOKIE_SAME_SITE=lax` or `none` under the same eTLD+1.
- [ ] Render **Free Tier cold starts**: Render free web services spin down after inactivity; the first request after idle may take ~30–60 seconds.
- [ ] Database connectivity verified: Creating a student, recording a fee receipt, or updating school profile persists in Supabase across page reloads and logs an entry in `/audit`.
