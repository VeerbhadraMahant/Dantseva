# Dantseva handoff

Date: 2026-12-09. Read `plan.md` for the whole plan. This file is what you need to pick the work up.

## Current state

- **Plan 1 (Foundation): done.** PR 1 (`feat/foundation` into main) is merged. Matruseva's code is imported, renamed, pregnancy extras are removed, and the cyan and white redesign (`DESIGN.md`) is in.
- **PR 2 (landing and auth): open, awaiting the owner's review.** Branch `feat/landing-auth` into main. Commits:
  - `80e5432` landing page rebuilt around the Today list
  - `701ea0a` split sign-in and sign-up layout with a live Today preview
  - `6f377a2` design direction contract
  - `e3223bf` review fixes for previews, focus rings and spacing
  - `27dbfb7` Google sign-in on the sign-in page
  - Checks passed: lint, typecheck, 345 tests, `db:validate`, `npm audit` (0 vulnerabilities), production build. A design reviewer returned "ship".
- **Plan 2 (Orthodontic core): in progress, Task 1 of 10 done.** Branch `feat/orthodontic-core` is pushed. There is no PR yet; one PR opens at the end of Task 10.
  - `975a27a` the Plan 2 plan document
  - `611af7b` Task 1 domain rules: `lib/ortho.ts`, `lib/schedule.ts`, `lib/risk.ts`, `lib/supabase/enums.ts`, tests (366 tests pass)
  - `6b353bf` review fix: reject impossible birth dates, shared phase lists
  - Task 1 review: approved.
- **Plans 3 (Fees), 4 (Excel import), 5 (WhatsApp, photos, consent): not started.**
- Nothing has been written to the Supabase project yet.

## Branches, PRs and folders

| Branch | Where | State |
|---|---|---|
| `main` | origin | Has PR 1 |
| `feat/landing-auth` | `D:\Work\Projects\Dantseva` (main checkout) | PR 2 open |
| `feat/orthodontic-core` | `D:\Work\Projects\Dantseva-ortho` (git worktree, own `npm ci`) | Pushed, no PR |
| `docs/plan-and-handoff` | `D:\Work\Projects\Dantseva-docs` (git worktree, cut from origin/main) | This file and `plan.md` (docs PR) |

- The dev server at `http://localhost:3300` runs from `D:\Work\Projects\Dantseva`. `.claude/launch.json` attaches to it.
- Plan 2 progress ledger (git-ignored): `D:\Work\Projects\Dantseva-ortho\.superpowers\sdd\2026-12-09-dantseva-orthodontic-core\progress.md`.
- If PR 2 merges first, merge `main` into `feat/orthodontic-core` before Task 7. Its Today screen follows the landing page's Today preview.

## How to run it

- Install: `npm ci` in each folder (each worktree needs its own).
- Dev server: `npm run dev`. The running one is on port 3300.
- Env: copy `.env.example` to `.env.local` or use the existing `.env`. Never open or print it.
- Demo mode runs against the in-memory demo store and needs no Supabase writes. `npm run db:seed` seeds a demo clinic and needs `SUPABASE_SECRET_KEY`.
- Full check (Plan 2, Global Constraints):

```bash
npm run lint && npm run typecheck && npm test && npm run db:validate \
  && npm audit --omit=dev --audit-level=high \
  && NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co \
     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=placeholder SUPABASE_SECRET_KEY=placeholder \
     NEXT_PUBLIC_SITE_URL=http://localhost:3000 NODE_OPTIONS=--max-old-space-size=4096 \
     npm run build
```

## What to do next

1. **Plan 2 Task 2:** write the baseline migration `supabase/migrations/20261210000000_dantseva_baseline.sql` and its SQL test `supabase/tests/orthodontic_core.sql`. Delete the 28 old migrations. No writes to Supabase. The task spec is in the Plan 2 file.
2. **Task 3:** apply it to the Supabase project and regenerate `lib/supabase/types.ts`. Gated; see the next section.
3. Tasks 4 to 10 in order (see `plan.md`, section 6).
4. Open PR 2's follow-ups once the owner reviews it.

## Gates that need the owner

Task 3 must not start until the owner has:

- put `SUPABASE_SECRET_KEY` in `.env` (it is not there yet),
- confirmed the Supabase project is the new, empty Dantseva one,
- given the go-ahead to write to it.

Google sign-in:

- The owner set up the provider in Supabase. Clicking the button reaches Google's account chooser.
- The return after a real sign-in is untested. The owner signs in themselves in Task 10.
- The Supabase redirect URLs must include `http://localhost:3300/auth/callback` and the deployed site's `/auth/callback`.

Inputs still wanted:

- A native Hindi and Marathi review of the new landing, auth and Task 1 copy.
- A real logo.
- The Excel sheet's column headings, or one made-up row.
- A check on a real phone.
- A decision on whether the landing page keeps naming planned features (fees, Excel import, WhatsApp replies) before Plans 3 to 5 build them.
- Cleanup of a leftover Neon CLI setup from earlier.

## Rulings and parked items from Plan 2 Task 1

Copied here because the ledger file is git-ignored.

Rulings:

1. `PatientStatus` keeps `delivered` and `loss` until Task 9 narrows it to `active`, `transferred`, `closed`. (The Plan 2 text for Task 1 says to narrow it in Task 1; this ruling overrides it.)
2. The pregnancy schedule item type is renamed `LegacyScheduleTemplateItem` and is used only by the deprecated `generateSchedule` wrapper, which Task 9 deletes.
3. `CareEventKind` is widened to include `"records"` until Task 9 narrows it to `visit` and `records`.
4. Existing `computeFollowUpRisk` callers pass `hasOpenCase: true, phase: null` to keep current behaviour until Task 4 rewires them.

Parked:

- `waitingToStart` slices `createdAt` to its first 10 characters, which is a UTC date. Task 2 SQL and Task 4 must pass the IST created date.
- The deprecated `generateSchedule` wrapper has no tests until Task 9 deletes it.
- The Marathi invalid-birth-date message reads redundantly. It goes on the native-review list.

## Known issues and leftovers

- Uppercase labels remain in the printable report (`OnePagePatientReport.tsx`, about 20 uses). DESIGN.md records this as known drift.
- The Playwright e2e suite has not been run on this branch line. Task 9 updates it and runs `DEMO_MODE=1 npm run test:e2e`.
- `public/sw.js` is a tracked build artifact.
- The taste-skill checker script crashes against a Next.js URL.
- The impeccable `shot` tool captures before entrance animations finish. For settled screenshots use Playwright with a 1.5 to 2 second wait.
- **Windows lesson:** never junction `node_modules` into a git worktree. `git worktree remove --force` follows the junction and empties the real `node_modules`. Give each worktree its own `npm ci`.

## Working rules

- Feature branches only. One PR per task. The owner merges PRs. Never push to main.
- Never print, stage, commit or overwrite `.env`; it holds real keys. `git check-ignore .env` must succeed after every task.
- Never modify the Matruseva repo.
- No new npm dependencies in Plan 2.
- No emojis anywhere.
- Commit messages use conventional style and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Every user-facing string goes through `t()` in English, Hindi and Marathi.
- Read `node_modules/next/dist/docs/` before Next-specific code. Next 16 differs from older versions.
- Every UI task ends with screenshots at 1440x900 and 390x844 against the running dev server.

## Where things live

| What | Path |
|---|---|
| Whole project plan | `plan.md` |
| Approved spec (the authority) | `docs/superpowers/specs/2026-12-08-dantseva-design.md` |
| Roadmap | `docs/superpowers/plans/2026-12-08-dantseva-roadmap.md` |
| Plan 1 (done) | `docs/superpowers/plans/2026-12-08-dantseva-foundation.md` |
| Plan 2 | `docs/superpowers/plans/2026-12-09-dantseva-orthodontic-core.md` (branch `feat/orthodontic-core`) |
| Product brief and design system | `PRODUCT.md`, `DESIGN.md` |
| Landing and auth direction contract | `.impeccable/surfaces/app-page-tsx.md` (branch `feat/landing-auth`) |
| Research | `docs/research/2026-12-08-orthodontics.md` |
| Domain logic (Task 1) | `lib/ortho.ts`, `lib/schedule.ts`, `lib/risk.ts`, `lib/supabase/enums.ts` (branch `feat/orthodontic-core`) |
| Data layer | `lib/snapshot.ts`, `lib/demo-data.ts` |
| Migrations and SQL tests | `supabase/migrations/`, `supabase/tests/` |
| Plan 2 ledger (git-ignored) | `D:\Work\Projects\Dantseva-ortho\.superpowers\sdd\2026-12-09-dantseva-orthodontic-core\progress.md` |
