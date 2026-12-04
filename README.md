# Skill Tracker for Squaddies

A 12-week, six-phase ethical-hacking learning and mentorship platform for **Dharanikumar** (Student) and **Professor George Gabriel Richard Roy** (Professor).

## Architecture

- **Frontend**: React 19, TypeScript (strict), Vite, Tailwind CSS v4, TanStack Query, React Hook Form + Zod, Lucide icons, Motion.
- **Backend**: Supabase (PostgreSQL + RLS, Auth, Private Storage `evidence` bucket, Realtime `notifications`, Edge Functions `username-login` & `evidence-signed-url`).
- **CI/CD**: GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml) & [`.github/workflows/deploy-production.yml`](.github/workflows/deploy-production.yml)) deploying to **GitHub Pages**.

## Local Development

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy `.env.example` to `.env.local` and configure public Supabase keys:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Database Migrations, Seed, and Provisioning

Apply migrations in order from `supabase/migrations/`:
1. `0001_initial_schema.sql`
2. `0002_rls_and_storage.sql`
3. `0003_workflow_rpcs_and_triggers.sql`

Seed the 6-phase, 12-week curriculum:
- `supabase/seed.sql`

Deploy Edge Functions:
- `supabase/functions/username-login`
- `supabase/functions/evidence-signed-url`

Provision the two initial accounts out-of-band (never commit passwords):
```bash
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... STUDENT_INITIAL_PASSWORD=... PROFESSOR_INITIAL_PASSWORD=... node scripts/provision-users.mjs
```

## Quality Gates

```bash
npm run lint
npm run typecheck
npm run test -- --run
npm run build
```

## GitHub Actions & GitHub Pages Deployment

1. In your GitHub repository settings, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Configure GitHub Repository Variables (**Settings → Secrets and variables → Actions → Variables**):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_BASE_PATH` (optional; defaults automatically to `/<repo-name>/` in the workflow, or set to `/` if using a custom domain)
3. The production workflow ([`.github/workflows/deploy-production.yml`](.github/workflows/deploy-production.yml)) runs `npm ci`, `lint`, `typecheck`, `test`, `build`, copies `dist/index.html` to `dist/404.html` for SPA deep-link routing, uploads the Pages artifact, and deploys via `actions/deploy-pages@v4`.

### Rollback
- **Frontend**: Re-run the `Deploy Production` workflow on a previous known-good commit on `main`.
- **Database**: Apply a forward-fix migration; never run destructive rollbacks against production assessment history.
