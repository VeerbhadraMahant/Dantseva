# Dantseva

Treatment plans, visits and follow-ups for multispecialty dental clinics.

## Features

- Staff sign-up, onboarding and sign-in (`app/(auth)/`), with password recovery.
- Register patients with a specialty, treatment, and optional FDI tooth selection. The interactive chart supports permanent, primary, and mixed dentition. Minors require a guardian.
- Open an additional case from the patient profile to manage simultaneous treatments. Each case has its own tooth selection, notes, visits, phase and follow-up date. The patient report groups history by case.
- Doctors can configure the 12 specialties and their treatments under Settings. Disabling an option affects new cases. Existing treatments remain accessible. Orthodontic cases also track appliances, wires, trays and retention.
- "Today" worklist in five sections: due today, overdue, retention checks due, aligners running out, waiting to start (`app/(app)/today/view-model.ts`).
- Follow-up call queue with contact logging (`app/(app)/calls/`) and an OPD register (`app/(app)/opd/`).
- Document capture with OCR (in-browser Tesseract or a local OCR service) and printable patient reports (`app/(app)/documents/`, `app/api/ocr`, `app/(app)/patients/[id]/report/`).
- QR patient card scanner (`app/(app)/scan/`).
- Doctor settings: clinic details, schedule template, risk thresholds, message templates, staff invites (`app/(app)/settings/`).
- Offline write queue for visits and contact logs, replayed when the connection returns (`lib/offlineQueue.ts`).
- WhatsApp bot webhook, off unless `ENABLE_WHATSAPP_WEBHOOK=1` (`app/api/whatsapp/webhook`).
- Staff UI in English, Hindi and Marathi (`docs/I18N.md`). The Hindi and Marathi wording has not been reviewed by a native speaker or clinician.
- Installable PWA with an offline fallback page (`app/sw.ts`, `app/offline/`).

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Supabase (Postgres, Auth, Storage, RLS), Serwist PWA, Tesseract.js, Vitest, Playwright.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Variables in `.env.example` (set values in `.env.local`, never commit them): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENABLE_PATIENT_SHARING`, `ENABLE_WHATSAPP_WEBHOOK`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `LOCAL_LLM_URL`, `LOCAL_LLM_MODEL`, `LOCAL_OCR_MODEL`. Optional: `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` (webhook replies), `LOCAL_OCR_URL`.

The schema is in `supabase/migrations/` (apply with `npx supabase db push` on a linked project).

Before deploying this version, apply `20261214000000_multispecialty.sql` after the baseline. It preserves existing cases as orthodontic care, removes the single-open-case limit and adds per-case follow-up tracking.

Deploying to Vercel: see [DEPLOY.md](DEPLOY.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build (`next build --webpack`; runs `ocr:assets` first) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen`, then `tsc --noEmit` |
| `npm test` / `npm run test:watch` | Vitest unit tests |
| `npm run test:e2e` | Playwright tests, see `e2e/README.md` |
| `npm run ocr:assets` | Prepare OCR assets |
| `npm run db:validate` | Offline SQL syntax check of migrations |
| `npm run db:seed` | Seed demo data (see Seeding) |
| `npm run smoke:keys` | Check configured keys and URLs |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests, `db:validate`, `npm audit --omit=dev --audit-level=high` and a build.

## Demo mode

Setting `DEMO_MODE=1` on the server enables a demo login and a fabricated dataset (`lib/demo.ts`, `lib/demo-data.ts`, `lib/demo-seed.json`); with it, the app also runs without Supabase configured. It is ignored when `VERCEL_ENV` is `production`. Edits are kept in a local gitignored `.dantseva-demo-store.json`. Never enable it on a real deployment.

## Tests

- Unit: `npm test` (Vitest, `lib/`, `app/`, `components/`).
- End to end: `npm run test:e2e` (Playwright, `e2e/`), normally against a demo-mode build. See `e2e/README.md`.
- Run `supabase/tests/orthodontic_core.sql`, `supabase/tests/document_integrity.sql` and `supabase/tests/multispecialty.sql` as postgres against a migrated disposable local database. Fixtures roll back.

## Seeding

`npm run db:seed` runs `scripts/seed.mjs`, which writes about 40 synthetic patients to the project in `NEXT_PUBLIC_SUPABASE_URL` using `SUPABASE_SECRET_KEY`. It refuses to run unless `DANTSEVA_SEED_CONFIRM` equals the project ref (first label of the Supabase host). The demo doctor password comes from `DANTSEVA_SEED_PASSWORD` (at least 12 characters) or is generated and printed once.

## Docs

- `docs/SECURITY.md`: security notes
- `docs/I18N.md`: translation rules
- `docs/superpowers/specs/2026-12-08-dantseva-design.md`: design spec
- `docs/superpowers/plans/`: implementation plans
- `plan.md`, `HANDOFF.md`, `PRODUCT.md`, `DESIGN.md`
