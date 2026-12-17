# Deploying Dantseva to Vercel

## Prerequisites

- A Vercel account and this repo connected to it.
- A Supabase project (this app targets one in Sydney) and the Supabase CLI (`npx supabase`).
- Node 22 locally (`engines` in package.json and CI both use 22).

## Vercel project setup

- Framework preset: Next.js.
- Build command: leave default; it runs `npm run build` from package.json (`next build --webpack`, preceded by `ocr:assets`).
- Node.js version: 22.x.
- Region: `syd1`, set in `vercel.json`, so the app sits next to the Sydney database.
- Branches named `market-review-*` do not auto-deploy (`vercel.json`).

## Environment variables

Set in Project Settings -> Environment Variables. Full list with comments: `.env.example`.

| Name | Required | Source | Scope |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase: Settings -> API | Production, Preview |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase: Settings -> API | Production, Preview |
| `SUPABASE_SECRET_KEY` | Yes | Supabase: Settings -> API (server only) | Production, Preview |
| `NEXT_PUBLIC_SITE_URL` | Yes | Your deployment origin, e.g. `https://app.example.com` | Production (Preview: its own URL) |
| `NEXT_PUBLIC_ENABLE_PATIENT_SHARING` | No, keep `0` | Needs privacy sign-off; rebuild after changing | Production |
| `ENABLE_WHATSAPP_WEBHOOK` | No, keep `0` | Set `1` only with the two vars below | Production |
| `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` | Only if webhook on | Meta app setup | Production |
| `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Optional | Meta, for replies | Production |
| `DEMO_MODE`, `DANTSEVA_MARKET_PREVIEW` | Never in production | Demo deployments only | Leave unset |

`NEXT_PUBLIC_*` values are baked in at build time, so redeploy after changing them.

## Supabase

1. Apply every file in `supabase/migrations/` in filename order: `20261210000000_dantseva_baseline.sql`, then `20261214000000_multispecialty.sql`. The multispecialty migration must be applied before deploying this version. With a linked project: `npx supabase db push`.
2. Auth -> URL Configuration: set Site URL to your production origin and add `<domain>/auth/callback` and `<domain>/auth/staff-invite` (staff invite links) to Redirect URLs. Add preview URLs too if you sign in on previews.
3. If Google sign-in is used: in Auth -> Providers -> Google, keep the redirect URI Supabase shows registered in the Google Cloud console.

## First deploy checklist

- [ ] CI is green on the commit being deployed (lint, typecheck, tests, db:validate, audit, build).
- [ ] Both migrations are applied to the production database.
- [ ] Required env vars are set for Production.
- [ ] `DEMO_MODE` and `DANTSEVA_MARKET_PREVIEW` are unset.
- [ ] Sign-in works and lands on the app (check the auth callback URL).
- [ ] `/scan` shows the browser camera prompt and scans a QR code (the Permissions-Policy allows camera for the app origin).
- [ ] The service worker registers (DevTools -> Application -> Service Workers) and `/offline` loads with the network off.
- [ ] Response headers include Strict-Transport-Security and X-Frame-Options (`curl -sI https://<domain>`).

## Rollback

- Code: in Vercel, Deployments -> pick the previous good deployment -> Instant Rollback (or Promote). No rebuild needed.
- Database: migrations are forward-only. Never edit an applied migration. If a migration is the problem, write a new migration that fixes or reverses it, apply it, then redeploy. Before applying a risky migration, take a Supabase backup so data can be restored if needed.
- Rolling back code across a schema change only works if the old code tolerates the new schema, so prefer additive migrations.

## Local AI is not available on Vercel

Local AI (Ollama via `LOCAL_LLM_URL`, optional `LOCAL_OCR_URL`) is loopback-only and cannot be reached from Vercel. On Vercel the app runs in manual entry and browser OCR mode. Do not set those variables there.
