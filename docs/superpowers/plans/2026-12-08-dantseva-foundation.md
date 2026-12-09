# Dantseva Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring Matruseva's code into this repo as Dantseva: new Supabase key names, Dantseva branding, and every pregnancy feature outside the follow-up core removed, with CI green.

**Architecture:** Copy Matruseva at commit `b3b196a` without its git history, then change it in four green steps. The pregnancy follow-up core stays for now: patients with LMP and EDD, the ANC schedule and care events, visits, the risk view, Today, calls, the documents-to-care-event link, the settings schedule editor and the demo data. Removals come before the rebrand so the brand guard only has to cover kept files. Plan 2 replaces that core and the migrations in one cutover. No change touches the remote Supabase project in this plan.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind v4, Supabase JS and SSR, Serwist, Vitest, Playwright, Node 22.

**Spec:** `docs/superpowers/specs/2026-12-08-dantseva-design.md`. Roadmap: `docs/superpowers/plans/2026-12-08-dantseva-roadmap.md`.

## Global Constraints

- Source: `https://github.com/VeerbhadraMahant/Matruseva` at commit `b3b196a`. A shallow clone already exists at `C:/Users/VEERBH~1/AppData/Local/Temp/claude/s/915278288288/scratchpad/matruseva`; re-clone if it is gone.
- Never modify the Matruseva repo.
- Work on branch `feat/foundation`, cut from `design/dantseva`. One commit per task. Do not push or open a PR; the orchestrator does that.
- Product name: `Dantseva`. Lowercase identifier prefix: `dantseva`. Uppercase env prefix: `DANTSEVA_`.
- Supabase env names: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` replaces `NEXT_PUBLIC_SUPABASE_ANON_KEY`; `SUPABASE_SECRET_KEY` replaces `SUPABASE_SERVICE_ROLE_KEY`. `NEXT_PUBLIC_SUPABASE_URL` is unchanged.
- `.env` holds the user's real keys. Never print, read out, commit or overwrite it. `git check-ignore .env` must succeed after every task.
- Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before changing Next-specific code (Matruseva's `AGENTS.md`).
- Commit messages follow the repo's conventional style and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No emojis anywhere.
- **Full check** (every task ends with it; all must pass):

```bash
npm run lint && npm run typecheck && npm test && npm run db:validate \
  && npm audit --omit=dev --audit-level=high \
  && NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co \
     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=placeholder SUPABASE_SECRET_KEY=placeholder \
     NEXT_PUBLIC_SITE_URL=http://localhost:3000 NODE_OPTIONS=--max-old-space-size=4096 \
     npm run build
```

  In Task 1, before the rename, the build uses the old names `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` instead.

## Review Focus

1. **Secrets in git:** Matruseva's `.gitignore` overwrites this repo's. If it stops ignoring `.env`, the user's keys get committed. Task 1 asserts `git check-ignore .env`.
2. **An old key name left anywhere:** the app returns 503 when the publishable key is missing, so one leftover `ANON_KEY` read in middleware takes the whole app down. Task 2 adds a guard test that scans source for the old names.
3. **Links to deleted routes:** removing `/listen`, `/consult` and postnatal pages while Today quick actions, WhatsApp templates or the patient page still link to them gives users 404s. Tasks 3 and 4 add a guard test for those hrefs.
4. **Leftover brand:** the Matruseva name in a cookie, a cache name, an email template or the PWA manifest would surface to users. Task 5 adds a guard test that scans for it.
5. **Silently dropped behaviour in kept files:** removing an import can take a needed branch with it, for example OCR review losing its fallback when `ExtractedValues` goes. The existing test suite must keep its passing count apart from tests of deleted modules, and each task reports the before and after test counts.

---

### Task 1: Import Matruseva and prove the baseline

**Files:**
- Create: the whole Matruseva tree at `b3b196a` (about 378 files) at the repo root
- Modify: `.gitignore` (taken from Matruseva, then checked)
- Keep: `docs/research/`, `docs/superpowers/`, `.env`

**Interfaces:**
- Consumes: nothing
- Produces: a buildable copy of Matruseva; the baseline test count recorded in the commit message

- [ ] **Step 1: Branch**

Run: `git checkout design/dantseva && git checkout -b feat/foundation`

- [ ] **Step 2: Extract the tree without history**

Run: `git -C <matruseva clone> archive b3b196a | tar -x -C .`
Expected: `app/`, `lib/`, `components/`, `supabase/`, `package.json` exist; `docs/superpowers/specs/2026-12-08-dantseva-design.md` still exists; `.env` is unchanged.

- [ ] **Step 3: Check that secrets stay ignored**

Run: `git check-ignore -v .env .env.local`
Expected: both lines print a matching rule. If `.env` does not match, add `.env` to `.gitignore`.

- [ ] **Step 4: Install and run the full check with the old key names**

Run: `npm ci`, then the full check using `NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder SUPABASE_SERVICE_ROLE_KEY=placeholder` for the build.
Expected: all pass. Record the number of test files and tests from the Vitest summary. If anything fails, stop and report: the baseline must be green before changes start.

- [ ] **Step 5: Commit**

```bash
git add -A && git status --short | grep -E '(^|/)\.env$' && exit 1
git commit -m "chore: import Matruseva at b3b196a as the Dantseva starting point" -m "Baseline: <N> test files, <M> tests passing."
```

The `grep` line aborts if `.env` was staged.

---

### Task 2: Rename the Supabase key env vars

**Files:**
- Modify (`NEXT_PUBLIC_SUPABASE_ANON_KEY` to `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`): `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/middleware.ts`, `lib/demo.ts`, `lib/demo.test.ts`, `lib/demoConfig.test.ts`, `lib/listenLink.test.ts`, `lib/supabase/middleware.test.ts`, `scripts/smoke-keys.mjs`, `.env.example`, `README.md`, `docs/SECURITY.md`, `.github/workflows/ci.yml`
- Modify (`SUPABASE_SERVICE_ROLE_KEY` to `SUPABASE_SECRET_KEY`): `lib/supabase/admin.ts`, `lib/passwordRecovery.ts`, `lib/passwordRecovery.test.ts`, `lib/staffInvite.test.ts`, `app/(auth)/actions.ts`, `scripts/seed.mjs`, `scripts/smoke-keys.mjs`, `e2e/golden-path.spec.ts`, `.env.example`, `README.md`, `.github/workflows/ci.yml`
- Create: `lib/envNames.test.ts`

**Interfaces:**
- Consumes: Task 1 tree
- Produces: env names `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`, used by every later plan

- [ ] **Step 1: Write the failing guard test** `lib/envNames.test.ts`

```ts
import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("Supabase env names", () => {
  it("no tracked file reads the retired key names", () => {
    const hits = execSync(
      "git grep --untracked -l -E 'SUPABASE_ANON_KEY|SUPABASE_SERVICE_ROLE_KEY' -- . ':!docs/superpowers' ':!lib/envNames.test.ts' || true",
      { encoding: "utf8" },
    ).trim();
    expect(hits).toBe("");
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run lib/envNames.test.ts`
Expected: FAIL, listing the files above.

- [ ] **Step 3: Rename in every listed file**

In `smoke-keys.mjs`, keep the checks the same; only the names change. In `.env.example`, update the comment on the secret key: it is the project's `sb_secret_` key, server-only, never `NEXT_PUBLIC_`. In `ci.yml`, the build env uses the new names with value `placeholder`.

- [ ] **Step 4: Run the guard test, then the full check**

Expected: guard PASS; full check PASS with the same test count as Task 1 plus 1.

- [ ] **Step 5: Commit** `refactor: rename Supabase key env vars to publishable and secret`

---

### Task 3: Remove voice, consultation recording and the listen page

**Files:**
- Delete: `app/api/voice-vitals/route.ts`; `lib/voiceScribe.ts`, `voiceScribe.test.ts`, `voiceScribe.units.test.ts`; `components/VoiceScribeModal.tsx`, `VoiceScribeModalContent.tsx`; `lib/voiceCounselor.ts`, `voiceCounselor.test.ts`; `components/VoiceCounselorModal.tsx`, `VoiceCounselorModalBody.tsx`, `MotherAudioPlayer.tsx`, `useSpeechPlayback.ts`; `app/listen/[token]/page.tsx`; `app/(app)/patients/[id]/listen/page.tsx`; `lib/listenLink.ts`, `listenLink.test.ts`; `app/api/consultations/upload/route.ts`, `route.test.ts`; `app/(app)/patients/[id]/consult/page.tsx`, `consult/actions.ts`; `components/ConsultationRecorder.tsx`; `lib/consultation.ts`, `consultation.test.ts`, `consultationAccess.ts`, `consultationConfig.ts`, `deidentify.ts`, `deidentify.test.ts`, `localSpeech.ts`; `lib/i18n/messages/consult.ts`; `e2e/voice-scribe.spec.ts`, `consultation-default.spec.ts`, `consultation-scribe.spec.ts`, `e2e/fixtures/vitals-en.wav`, `consultation.wav`
- Modify: `components/VisitForm.tsx`, `lib/visitFormReset.test.ts` (drop the voice scribe), `app/(app)/patients/[id]/actions.ts`, `app/(app)/patients/[id]/page.tsx`, `components/OnePagePatientReport.tsx` (drop counsellor, listen and consult), `app/layout.tsx` (drop `MATRUSEVA_MARKET_PREVIEW` if only consultation used it), `lib/i18n/messages/index.ts` (drop the `consult` area), `next.config.ts` (drop the `/listen` headers), `e2e/api-guards.spec.ts` (drop the voice-vitals cases, keep OCR), `.env.example`, `scripts/smoke-keys.mjs`, `README.md` (drop `LISTEN_LINK_SECRET`, `CONSULT_JOB_SECRET`, `ENABLE_CONSULTATION_RECORDING`, `LOCAL_STT_URL`, `LOCAL_STT_MODEL`)
- Keep: `lib/localAI.ts`, `lib/localOcr.ts`, `app/api/ocr`, `app/api/local-health`
- Create: `lib/deadRoutes.test.ts`

**Interfaces:**
- Consumes: Task 2 tree
- Produces: no `/listen`, `/consult` or `/api/voice-vitals` routes; `lib/deadRoutes.test.ts` with a `RETIRED` list that Task 4 extends

- [ ] **Step 1: Write the failing guard test** `lib/deadRoutes.test.ts`

```ts
import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const RETIRED = ["/listen", "/consult", "/api/voice-vitals", "/api/consultations"];

describe("retired routes", () => {
  it.each(RETIRED)("nothing links to or calls %s", (route) => {
    const hits = execSync(
      `git grep --untracked -l -F '${route}' -- app components lib scripts next.config.ts ':!lib/deadRoutes.test.ts' || true`,
      { encoding: "utf8" },
    ).trim();
    expect(hits).toBe("");
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run lib/deadRoutes.test.ts`
Expected: FAIL on all four routes.

- [ ] **Step 3: Delete the files and remove every reference**

Run `npm run typecheck` until clean. At each break, remove the reference and any UI that existed only for it, such as buttons, menu items and props. Do not stub.

- [ ] **Step 4: Run the guard test, then the full check**

Expected: guard PASS; full check PASS. Report the test count; the drop must equal the tests in deleted files.

- [ ] **Step 5: Commit** `refactor: remove voice, consultation recording and listen features`

---

### Task 4: Remove postnatal, nutrition, questionnaire, closure and other pregnancy extras

**Files:**
- Delete:
  - postnatal: `app/(app)/patients/[id]/postnatal-actions.ts`, `postnatal-actions.test.ts`, `postnatal-summary/page.tsx`; `components/postnatal/` (whole folder); `lib/postnatal.ts`, `postnatal.test.ts`, `postnatalData.ts`, `postnatalDemo.test.ts`, `postnatalStatus.test.ts`; `lib/i18n/messages/postnatal.ts`, `postnatal-summary.ts`; `docs/POSTNATAL.md`; `supabase/tests/postnatal_integrity.sql`
  - nutrition: `app/(app)/patients/[id]/nutrition-actions.ts`, `nutrition-actions.test.ts`; `components/NutritionDietModal.tsx`, `NutritionDietModalBody.tsx`; `lib/nutritionDraft.ts`, `nutritionInput.ts`
  - questionnaire: `lib/obstetricQuestionnaire.ts`, `.test.ts`, `.edge.test.ts`; `lib/questionnaireRisk.test.ts`; `lib/obstetricReportData.ts`; `components/ObstetricQuestionnaireFields.tsx`
  - closure: `components/ClosePregnancyForm.tsx`, `ClosePregnancyModal.tsx`; `lib/i18n/messages/delivery.ts`
  - lab values: `lib/labValues.ts`, `labValues.test.ts`, `labValues.table.test.ts`; `components/ExtractedValues.tsx`
  - mother card and charts: `components/MotherHealthCard.tsx`, `MotherHealthCardBody.tsx`, `VitalsTrendCharts.tsx`, `VitalsTrendChartsImpl.tsx`, `charts/TrendChart.tsx`
  - simulator and protocol sign-off: `components/WhatsAppBotSimulator.tsx`; `components/settings/ClinicalProtocolSignOff.tsx`
  - ASHA: `app/(app)/patients/[id]/asha-actions.ts`, `components/AshaContactEditor.tsx`, `lib/ashaContact.ts`
  - safety test: `lib/clinicalSafety.test.ts`
- Modify (remove references only): `app/(app)/patients/actions.ts`, `patients/new/page.tsx`, `patients/[id]/actions.ts` (drop the `record_delivery` call), `patients/[id]/page.tsx`, `patients/[id]/report/page.tsx` and `page.test.ts`, `app/(app)/today/page.tsx`, `today/page.test.ts`, `app/(app)/settings/page.tsx`, `app/(app)/calls/actions.ts`, `components/CallQueue.tsx`, `components/OcrPageReview.tsx`, `components/OnePagePatientReport.tsx`, `components/ClinicalPrintSummary.tsx`, `components/EditPatientModal.tsx`, `EditPatientModalBody.tsx`, `lib/snapshot.ts`, `lib/clinical.ts`, `lib/demo-data.ts`, `lib/remainingSafety.test.ts`, `lib/i18n/messages/index.ts` (drop `delivery`, `postnatal` and `postnatalSummary`), and the today, settings and patient-detail message keys that only those features used
- Keep until Plan 2 replaces them: `lib/pregnancy.ts` and its tests, `lib/schedule.ts`, `lib/clinicalProtocols.ts`, `lib/clinicalLabels.ts`, `lib/risk.ts`, `lib/snapshot.ts`, `components/PregnancyTimeline.tsx`, `components/VisitForm.tsx`, the Today worklist, the calls queue, the documents-to-care-event link, the settings schedule editor, all migrations, `supabase/tests/document_integrity.sql`
- Modify: `lib/deadRoutes.test.ts` (extend `RETIRED`)

**Interfaces:**
- Consumes: Task 3 tree, `RETIRED` in `lib/deadRoutes.test.ts`
- Produces: a patient page, Today, calls, settings and report that show only the kept core

- [ ] **Step 1: Extend the guard test**

Add `"/postnatal-summary"`, `"postnatal-actions"`, `"nutrition-actions"`, `"asha-actions"` and `"record_delivery"` to `RETIRED`.

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run lib/deadRoutes.test.ts`
Expected: FAIL on the new entries.

- [ ] **Step 3: Delete the files and remove every reference**

The same rule as Task 4: remove, do not stub. Two cases need care:
- `components/OcrPageReview.tsx` loses `ExtractedValues`. The review must still show the OCR text per page and still save the review.
- `lib/demo-data.ts` loses its postnatal and closure fixtures. The demo store must still seed patients across the on-track, at-risk and lost states, because Today and calls depend on it.

The `obstetric_questionnaire`, `asha_*` and pregnancy closure columns stay in the database until Plan 2. The app simply stops reading and writing them.

- [ ] **Step 4: Run the guard test, then the full check, then a dev smoke test**

Expected: guard PASS; full check PASS. Report the test count. Then `DEMO_MODE=1 npm run dev`, sign in to the demo, and load `/today`, `/patients`, one patient page, `/calls`, `/documents` and `/settings`. Each must render without a server error. Record the result.

- [ ] **Step 5: Commit** `refactor: remove postnatal, nutrition, questionnaire, closure and other pregnancy extras`

---

### Task 5: Rebrand to Dantseva

**Files:**
- Modify: every non-doc file matching `/matru/i`: `app/layout.tsx`, `app/page.tsx`, `app/manifest.ts`, `app/globals.css`, `app/(app)/calls/actions.ts`, `app/(app)/settings/actions.ts`, `app/(auth)/logout.test.ts`, `app/api/whatsapp/webhook/route.test.ts`, `components/AppNav.tsx`, `components/CommandPalette.tsx`, `components/OfflineSync.tsx`, `components/Toaster.tsx`, `components/ClinicalPrintSummary.tsx`, `components/OnePagePatientReport.tsx`, `components/auth/AuthShell.tsx`, `design-system/tailwind.theme.css`, `design-system/tokens.css`, `lib/auth.ts`, `lib/demo.ts`, `lib/demo-data.ts`, `lib/offlineQueue.ts`, `lib/passwordRecovery.ts`, `lib/risk.ts`, `lib/staffInvite.test.ts`, `lib/supabase/claims.test.ts`, `lib/whatsapp.test.ts`, `lib/whatsappBot.ts`, `lib/whatsappBot.test.ts`, `lib/i18n/messages/{calls,landing,patients,reports,settings,shell}.ts`, `scripts/seed.mjs`, `scripts/smoke-keys.mjs`, `supabase/config.toml`, `supabase/templates/staff-invite.html`, `e2e/{audit-auth,audit-clinic,golden-path,shared-device-privacy}.spec.ts`, `.gitignore`, `package.json`, `package-lock.json`, `README.md`.
- Modify: `app/page.tsx` and `lib/i18n/messages/landing.ts`, reduced to a minimal landing
- Replace: `public/logo.jpg`, `public/logo-80.jpg`, `public/logo-120.jpg`, `public/icon.svg`
- Delete: `public/marketing/screenshot-*` (8 files) and their imports
- Create: `lib/brand.test.ts`

**Interfaces:**
- Consumes: Task 4 tree
- Produces: identifiers `dantseva_demo`, `dantseva_recovery`, `dantseva_locale` (cookies), `dantseva_staff_invite` (user metadata key), `__dantseva_*` (globalThis caches), `.dantseva-demo-store.json`, `DANTSEVA_MARKET_PREVIEW`, `DANTSEVA_DEMO_STORE_PATH`; npm package name `dantseva`; Supabase `project_id = "dantseva"`

- [ ] **Step 1: Write the failing guard test** `lib/brand.test.ts`

```ts
import { execSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("brand", () => {
  it("no tracked source, config or asset names the old product", () => {
    const hits = execSync(
      "git grep --untracked -l -i 'matru' -- . ':!docs' ':!*.md' ':!lib/brand.test.ts' || true",
      { encoding: "utf8" },
    ).trim();
    expect(hits).toBe("");
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run lib/brand.test.ts`
Expected: FAIL, listing about 60 files.

- [ ] **Step 3: Rename identifiers and copy**

Use the produced names above. Rename design-token names that contain the brand to a neutral `brand` prefix and keep their colour values. In copy, replace the product name; pregnancy wording in kept areas waits for Plan 2. Two areas change their content now:
- `auth.shell.*`: replace the ANC and LMP text with one line: "Treatment plans and recall visits for your orthodontic practice." Keep English, Hindi and Marathi in step; the i18n parity test enforces that.
- The landing page: reduce `app/page.tsx` to the product name, that line, and sign-in and sign-up buttons, and drop the other `landing.*` keys. Plan 5 brings the full landing page.

- [ ] **Step 4: Replace brand images**

Replace `public/icon.svg` with a placeholder mark: a rounded square in the existing primary colour with a white "D". Regenerate the three `logo*.jpg` files from it at 512, 80 and 120 px, keeping the same paths so no import changes. The real logo is an open item for the user.

- [ ] **Step 5: Run the guard test, then the full check; update README**

Rewrite the README title and intro paragraph for Dantseva, keeping the setup and scripts sections.
Expected: guard PASS; full check PASS. Run `npm run dev` with `.env` in place, load `http://localhost:3000/`, and confirm it shows "Dantseva" with sign-in and sign-up buttons.

- [ ] **Step 6: Commit** `chore: rebrand Matruseva to Dantseva`

---

## Done means

- All five commits are on `feat/foundation`, and the full check passes on the last one.
- `git grep -i matru` matches only under `docs/` and in markdown files.
- No old Supabase key name remains, and `.env` is ignored and untouched.
- The demo smoke test from Task 5 passes.
- A separate reviewer has read the branch diff against this plan before the orchestrator pushes and opens the PR.
