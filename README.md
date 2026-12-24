# Ironlog – gym activity tracker

Next.js 16.4 (App Router) · React 18 · TypeScript · Prisma · Zod · Tailwind CSS · Recharts

## Quick start (Supabase)

1. Create a project at https://supabase.com (pick the region closest to your users, and save the database password).
2. In **Project Settings → Database → Connection string** copy:
   - the **Transaction pooler** URL (port 6543) → `DATABASE_URL` (keep `?pgbouncer=true&connection_limit=1`)
   - the **Session/Direct** URL (port 5432) → `DIRECT_URL`
3. Then:

```bash
npm install
cp .env.example .env        # paste both URLs; set AUTH_SECRET:  openssl rand -base64 48
npm run db:setup            # prisma generate + create tables in Supabase + seed 48 starter exercises
npm run dev                 # http://localhost:3000
```

Sign up → you get editable **Push/Pull/Legs** (active) and **Bro Split** routines → open **Routines → Start** on a day (or **Log workout**) → save → the dashboard updates.

Other scripts: `npm run typecheck`, `npm test`, `npm run build`, `npm run db:migrate` (create a migration in dev), `npm run db:deploy` (apply migrations in production).

## Architecture (dependencies point inward)

```
src/app/            Pages and layouts only. Fetch via services, render components.
src/components/     UI. Client components call server actions; no business logic.
src/server/
  actions/          "use server" entry points: requireUser() → validate → service → revalidate
  services/         Business rules (ownership checks, starter routines, analytics assembly)
  repositories/     Prisma data access behind interfaces (I*Repository)
  container.ts      Composition root: the only place implementations are wired together
src/lib/
  analytics/        Pure functions (streak, volume, PRs, buckets) – unit tested
  validation/       Zod schemas shared by client-facing actions and services
  auth/             JWT (jose) + httpOnly cookie session, Google OAuth 2.0 PKCE, rate limiter, bcrypt
  data/             Starter exercises and routine templates
prisma/schema.prisma  User, Exercise, Workout, WorkoutExercise, ExerciseSet,
                      BodyWeightEntry, Routine, RoutineDay, RoutineDayExercise
```

SOLID in practice: services depend on repository interfaces (DIP), each service owns one aggregate (SRP), repositories can be swapped without touching services (OCP/LSP), interfaces are small (ISP).

## Security and privacy

- Passwords: bcrypt (cost 12); login uses a constant-time dummy compare for unknown emails.
- Session: signed JWT in an `httpOnly`, `SameSite=Lax`, `Secure` (production) cookie, 7 days. Middleware redirects unauthenticated users; **each server action and page also calls `requireUser()`** (middleware is not the only gate).
- Isolation: every repository method takes `userId` and filters by it (`findFirst({ id, userId })`, `deleteMany({ id, userId })`). Exercise and routine references in submitted payloads are verified to be built-in or owned by the caller. Another user's workout id returns 404.
- Rate limiting: in-memory fixed-window rate limiter on signup, password login, and Google OAuth endpoints (`src/lib/auth/rate-limit.ts`).
- Server actions get Next.js' built-in Origin/CSRF protection. All input is validated with Zod on the server.

## Deploying (Vercel + Supabase)

1. Run `npm run db:migrate -- --name init` once locally and commit the generated `prisma/migrations` folder.
2. Push the repo to GitHub and import it in Vercel.
3. In Vercel → Settings → Environment Variables add `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, and `APP_URL` (plus optional `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` if Google OAuth is enabled; never commit `.env`).
4. Set the Vercel build command to `npx prisma migrate deploy && npm run build`.
5. Seed the starter exercises once: `npm run db:seed` (it also self-heals at signup if the library is empty).

Supabase hardening checklist:
- Enable **SSL enforcement** and **Point-in-Time Recovery/backups** (Database → Backups); test one restore.
- This app talks to Postgres only through Prisma on the server. Do **not** put your Supabase anon/service keys in the browser. To also block Supabase's auto-generated REST API from the tables, enable Row Level Security on all tables with no policies (SQL editor: `alter table "<Table>" enable row level security;` for each table). Prisma connects as the `postgres` role, which bypasses RLS, so the app keeps working.
- Turn on 2FA for your Supabase, GitHub and Vercel accounts; use a long unique database password.
- Restrict the database password to your host's env settings and rotate it if it ever leaks.

## Known limits / next steps

- "Today" for dashboard stats uses the server's UTC date; the workout form defaults to the browser's local date.
- Weight unit (kg/lb) changes labels only; stored numbers are not converted.
- Analytics load a user's full history and aggregate in memory – fine for years of personal data; move to SQL aggregates if needed.
- Rate limiting in `src/lib/auth/rate-limit.ts` uses an in-memory `Map` (swap to a shared store like Redis for multi-instance horizontal scaling).
- Next.js 16.4 logs a deprecation notice for `src/middleware.ts` favoring the newer `proxy` file convention (`src/proxy.ts`); `middleware.ts` currently remains functional and guarded independently by `requireUser()`.
- Not included yet: email verification/password reset, CSV export, component/e2e tests.
