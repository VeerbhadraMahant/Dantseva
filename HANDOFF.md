# Dantseva handoff

Date: 2026-12-11. Read `plan.md` for the whole plan. This file is what you need to pick the work up.

## Current state

- **Plan 1 (Foundation): done.** PR 1 merged. Matruseva's code is imported, renamed and redesigned (`DESIGN.md`).
- **Plan 2 (Orthodontic core): Tasks 1 to 9 done and on main.** They were pushed straight to main on 2026-12-10 (`3aa3640`) at the owner's one-time request, together with the landing and sign-in redesign (PR 2). CI is green.
  - Baseline migration `supabase/migrations/20261210000000_dantseva_baseline.sql` replaces the old migrations; SQL tests are `supabase/tests/orthodontic_core.sql` and `supabase/tests/document_integrity.sql`.
  - Patients, case page, visit form, Today (five sections), calls, settings and synthetic demo data are rebuilt for orthodontics. The pregnancy core is removed (`46b8021`).
  - Checks on main: lint, typecheck, 395 unit tests in 42 files, `db:validate`, audit, build. Demo-mode e2e passed 20 of 20; `e2e/documents.spec.ts` needs a local OCR service and has not been run.
- **Task 10 (real-project check with the owner): open.** See "Gates that need the owner".
- **PR 3** (`plan.md`, this file) and **PR 4** (removal of the stale Matruseva reports, new README and SECURITY) are merged.
- **Plans 3 (Fees), 4 (Excel import), 5 (WhatsApp, photos, consent): not written yet.**

## Supabase

- The live project is in Sydney (`ap-southeast-2`), not the planned Mumbai region; the owner chose to keep it.
- The baseline migration was applied through the Management API. The history row was corrected to version `20261210000000`. Security advisor: 0 lints.
- Seeded with 40 synthetic patients and a demo doctor login `demo.doctor@dantseva.test`. The password is in `.superpowers/sdd/demo-seed-output.txt` in the main checkout (git-ignored). Never print it.

## Branches and folders

- Everything is on `main`. The old worktrees (`Dantseva-ortho`, `Dantseva-t5` to `-t8`, `Dantseva-docs`) and their merged local branches were removed on 2026-12-11. The merged branches still exist on origin.
- The Plan 2 ledger and review notes moved to `.superpowers/sdd/2026-12-09-dantseva-orthodontic-core/` in the main checkout (git-ignored).
- New work: branch from `origin/main`, one PR per change. The owner merges.
- The dev server runs on port 3300 (`.claude/launch.json`, `npx next dev --port 3300`).
- A code graph lives in `graphify-out/` (excluded through `.git/info/exclude`). Refresh it with `graphify update .` after code changes.

## How to run it

- Install: `npm ci`.
- Dev server: `npm run dev`, or port 3300 as above.
- Env: copy `.env.example` to `.env.local` or use the existing `.env`. Never open or print it.
- Demo mode (`DEMO_MODE=1`) uses the local demo store and needs no Supabase.
- Full check:

```bash
npm run lint && npm run typecheck && npm test && npm run db:validate \
  && npm audit --omit=dev --audit-level=high \
  && NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co \
     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=placeholder SUPABASE_SECRET_KEY=placeholder \
     NEXT_PUBLIC_SITE_URL=http://localhost:3000 NODE_OPTIONS=--max-old-space-size=4096 \
     npm run build
```

## What to do next

1. **Task 10 with the owner:** sign in with Google on the real project, then walk through sign-up, clinic creation, a minor with a guardian, an adult aligner patient, a visit for each, Today and the case pages.
2. **Write Plan 3 (Fees)** once the owner gives the go-ahead. Then Plans 4 and 5, each after the previous one lands.
3. Run `e2e/documents.spec.ts` against a local OCR service.

## Gates that need the owner

Google sign-in:

- The provider is set up in Supabase and the button reaches Google's account chooser. The return after a real sign-in is untested; the owner signs in themselves.
- The Supabase redirect URLs must include `http://localhost:3300/auth/callback` and the deployed site's `/auth/callback`.

Inputs still wanted:

- A native Hindi and Marathi review of all new copy. The Marathi invalid-birth-date message reads redundantly; it is on the list.
- A real logo.
- The Excel sheet's column headings, or one made-up row.
- A check on a real phone.
- A decision on whether the landing page keeps naming planned features (fees, Excel import, WhatsApp replies) before Plans 3 to 5 build them.
- Cleanup of a leftover Neon CLI setup from earlier.

## Known issues and leftovers

- The taste-skill checker script crashes against a Next.js URL.
- The impeccable `shot` tool captures before entrance animations finish. For settled screenshots use Playwright with a 1.5 to 2 second wait.
- **Windows lesson:** never junction `node_modules` into a git worktree. `git worktree remove --force` follows the junction and empties the real `node_modules`. Give each worktree its own `npm ci`.

## Working rules

- Feature branches only. One PR per change. The owner merges PRs. Never push to main.
- Never print, stage, commit or overwrite `.env`; it holds real keys. `git check-ignore .env` must succeed.
- Never modify the Matruseva repo.
- No emojis anywhere.
- Commit messages use conventional style and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Every user-facing string goes through `t()` in English, Hindi and Marathi.
- Read `node_modules/next/dist/docs/` before Next-specific code. Next 16 differs from older versions.
- Every UI change ends with screenshots at 1440x900 and 390x844 against the running dev server.

## Where things live

| What | Path |
|---|---|
| Whole project plan | `plan.md` |
| Approved spec (the authority) | `docs/superpowers/specs/2026-12-08-dantseva-design.md` |
| Roadmap | `docs/superpowers/plans/2026-12-08-dantseva-roadmap.md` |
| Plan 1 | `docs/superpowers/plans/2026-12-08-dantseva-foundation.md` |
| Plan 2 | `docs/superpowers/plans/2026-12-09-dantseva-orthodontic-core.md` |
| Product brief and design system | `PRODUCT.md`, `DESIGN.md` |
| Landing and auth direction contract | `.impeccable/surfaces/app-page-tsx.md` |
| Research | `docs/research/2026-12-08-orthodontics.md` |
| Domain rules | `lib/ortho.ts`, `lib/schedule.ts`, `lib/risk.ts`, `lib/supabase/enums.ts` |
| Data layer | `lib/snapshot.ts`, `lib/demo-data.ts`, `scripts/seed.mjs` |
| Today screen | `app/(app)/today/view-model.ts`, `components/today/` |
| Migration and SQL tests | `supabase/migrations/`, `supabase/tests/` |
| Plan 2 ledger (git-ignored) | `.superpowers/sdd/2026-12-09-dantseva-orthodontic-core/progress.md` |
