# Dantseva project plan

Last updated: 2026-12-09. This file is the whole plan in one place. The approved spec is the authority; where this file and the spec differ, the spec wins.

## 1. What Dantseva is and who it is for

Dantseva is a follow-up app for one orthodontist's practice in India. It is a sister product to Matruseva (MatruSetu), the owner's pregnancy follow-up app, and reuses its engine. Matruseva keeps running and must not be changed.

Orthodontic cases run about 20 to 25 months of active treatment, then years of retention. Patients come every 4 to 8 weeks. When one stops coming, nobody notices until much later. Dantseva replaces the doctor's Excel sheet and does two jobs:

1. **Treatment plan tracking.** Each case shows its phase, appliance, the wire or tray reached, and its start date.
2. **Recall tracking.** Each active patient has a next visit date. The Today screen shows who is due, overdue or lost, and staff send reminders on WhatsApp.

Users:

- **The orthodontist.** Reviews cases, logs wires, elastics and trays, decides phases, records fees.
- **Front-desk staff.** Work the Today list each morning, call or WhatsApp patients, book next visits, record payments.
- **Patients and parents** never log in. They meet Dantseva through WhatsApp messages and printed receipts. Many patients are children, so most messages go to a parent.

Both desktop and phone or tablet are first-class. Languages: English, Hindi, Marathi.

## 2. Goals, non-goals, anti-goals, constraints

### Goals

- Every patient's case in one place: diagnosis summary, plan, appliance, phase, progress, visit history, photos and x-rays.
- A Today worklist: due today, overdue, lost, retention checks due, aligners running out.
- Each visit is quick to log and always books the next visit.
- Existing patients come in from the doctor's Excel sheet in one import.
- Fees per case: agreed fee, payments received, balance.
- WhatsApp reminders go to the patient, or to the parent for a child.
- English, Hindi and Marathi with the same coverage.
- Matruseva's security bar: clinic-scoped row-level security, atomic writes, idempotent offline submits, audits passing in CI.

### Non-goals for v1

- Changing Matruseva, or sharing code with it.
- Invoicing, GST, payment gateways, online payment. v1 records money already received.
- Planned instalment schedules with due dates.
- Ceph tracing, treatment simulation, image analysis.
- Online booking and a slot calendar. The app tracks due dates only.
- Matruseva's voice features (vitals dictation, voice counsellor, listen page, consultation recording).
- Multiple clinics or chains. The schema stays clinic-scoped, but v1 is built for one practice.
- Automatic WhatsApp sending. Staff click `wa.me` links; the webhook only answers inbound messages. Automatic sending needs a Meta Business account, approved templates in three languages, a scheduler and a send log. That is a later project.
- Importing old visit history from Excel. The import brings patients and their current case.

### Anti-goals

- A tool that needs more typing than the Excel sheet.
- Patients silently vanishing because no next visit was booked. An active case must never exist without one.
- Real patient data in demo data, tests or seeds.

### Constraints

- Same architecture as Matruseva: Next.js 16 App Router, TypeScript, Tailwind v4, Supabase, Serwist PWA, Vitest, Playwright, Vercel region `bom1`.
- Supabase only, in the Mumbai region (`ap-south-1`).
- CI bar: lint, typecheck, unit tests, `db:validate`, `npm audit --omit=dev --audit-level=high`, production build.
- Next.js 16 differs from older versions. Read `node_modules/next/dist/docs/` before Next-specific code.
- India's DPDP Act rules phase in around May 2027. Many patients are minors. v1 records who consented and when; it is not a verifiable digital consent flow.

## 3. The orthodontic model in brief

### Patients

- Identity fields carry over from Matruseva: name, phone, normalised phone digits, clinic patient number, status, person link.
- New: date of birth, sex, guardian name, relation and phone, referred by, consent log.
- **Guardian rule:** a patient under 18 needs a guardian name and phone. Both the TypeScript validation and the database function enforce it. No date of birth falls back to the adult rule.
- **Contact number:** under 18 on today's date: guardian phone, else own phone. 18 or over, or no date of birth: own phone, else guardian phone. WhatsApp links, calls and the bot use it.
- **Person link:** same clinic, same `lower(trim(name))`, same date of birth, same contact-number digits. Siblings sharing a parent's phone get different person ids.
- Patient status: `active`, `transferred`, `closed`.

### Cases and phases

A patient can have several cases over the years. Only one is open at a time, enforced by a partial unique index.

- **Phases:** `consultation`, `records`, `awaiting_start`, `active`, `retention`, `completed`, `discontinued`. Open means not `completed` and not `discontinued`, so a case in retention is open.
- A case holds: Angle class (`I`, `II_1`, `II_2`, `III`), overjet and overbite in mm, problems (`crowding`, `spacing`, `crossbite`, `open_bite`, `deep_bite`, `overjet`, `impacted`, `other`) plus notes, appliance, extractions (FDI codes `11` to `48`, stored as text), estimated months, plan notes, dates (consultation, start, debond, closed), recall weeks, tray change days (default 14), retainers (`fixed`, `clear`, `hawley`, `none`; upper and lower) with instructions, and a discontinued reason.
- **Appliance codes:** `metal_braces`, `ceramic_braces`, `self_ligating`, `lingual`, `clear_aligners`, `functional_removable`, `expander`. The clinic can add more in settings. Aligner fields (brand, total trays, tray change days, tray reached, trays given through) apply to `clear_aligners`.
- **Recall weeks default:** 8 for `clear_aligners`, 6 for everything else. Editable.
- A case closed as `completed` or `discontinued` needs a closed date; `discontinued` needs a reason.
- Starting a phase 2 or a retreatment means completing the retention case first.

### Visits and visit types

- **Visit types:** `consultation`, `records`, `start`, `adjustment`, `aligner_check`, `emergency`, `debond`, `retainer_check`.
- A visit holds: upper and lower wire, elastics, brackets rebonded (FDI), aligner tray reached, trays given through, oral hygiene and compliance (`good`, `fair`, `poor`), notes, next visit date, and a `client_request_id` so an offline retry logs one visit.
- **Next visit is required** when the case's phase after the visit is `records`, `awaiting_start` or `active`. It is prefilled from the recall weeks. In `retention` it is optional.
- **Phase changes from a visit:** `start` moves `consultation`, `records` or `awaiting_start` to `active` and sets `start_date` to the visit date when empty. `debond` moves `active` to `retention` and sets `debond_date`. `records` moves `consultation` to `records`. Every other change is made by editing the case.
- Default wires: `0.012 NiTi`, `0.014 NiTi`, `0.016 NiTi`, `0.018 NiTi`, `16x22 NiTi`, `17x25 NiTi`, `19x25 NiTi`, `16x22 SS`, `17x25 SS`, `19x25 SS`, `17x25 TMA`. The doctor can extend the list.

### Scheduled items

Items that follow from a fixed date rather than the rolling visit rhythm. Default template "Orthodontic schedule" (offsets in days from the anchor):

| Code | Name | Kind | Anchor | From | To | Critical |
|---|---|---|---|---|---|---|
| progress_records | Progress records | records | start | 300 | 390 | no |
| final_records | Final records | records | debond | 0 | 14 | no |
| retention_1m | Retainer check, 1 month | visit | debond | 28 | 42 | yes |
| retention_3m | Retainer check, 3 months | visit | debond | 84 | 105 | yes |
| retention_6m | Retainer check, 6 months | visit | debond | 175 | 196 | yes |
| retention_12m | Retainer check, 12 months | visit | debond | 358 | 379 | yes |
| retention_24m | Retainer check, 24 months | visit | debond | 723 | 744 | yes |

- An item is generated once per case and item, when its anchor date becomes known.
- If the item's window ended before today at generation, it gets `skipped_reason = 'past_at_generation'`.
- When a case closes, its open events get `skipped_reason = 'case_closed'`.
- After the last retention check, staff mark the case completed. The doctor can edit the template.

### Follow-up status

Defaults: at risk 7 days, lost 30 days, waiting to start 30 days. All three are editable in settings. The next visit date is the latest visit's on the open case. First match wins:

1. No open case, or patient status not `active`: `on_track`.
2. Next visit date more than the lost days ago: `lost`.
3. An overdue critical event on the open case: `at_risk`.
4. Next visit date more than the at-risk days ago: `at_risk`.
5. Phase is `records`, `awaiting_start` or `active` with no next visit date: `at_risk`.
6. Last two contacts were no answer or wrong number: `at_risk`.
7. Otherwise: `on_track`.

Rule 5 closes the gap where a case moved to `active` from the case editor has no booked visit.

### Today worklist

Sections in order. A patient appears in at most one section.

1. Due today.
2. Overdue: at risk first, then lost, oldest first. An active case with no next visit appears here as at risk.
3. Retention checks due.
4. Aligners running out. Estimated tray on a date = tray reached at the last visit + floor(days since that visit / tray change days). Trays in hand = `trays_given_through` from that visit, else the case's total trays. Flag when the estimate on the next visit date is greater than trays in hand.
5. Cases waiting to start: phase `consultation`, `records` or `awaiting_start`, no start date, and `coalesce(consultation_date, case created date)` more than the waiting-start days before today.

Each row links to the patient and offers WhatsApp and Call actions that log to the contact log.

### Fees (Plan 3)

- On the case: agreed total fee and a note on the payment arrangement.
- Payments table: amount in integer paise, date, mode (cash, UPI, card, bank transfer, cheque), reference, note, recorded by, `client_request_id`.
- Balance is a security-invoker view: agreed fee minus the sum of payments.
- Shown on the case page, the visit form, Today rows, and a patient list filter. Printable receipt per payment.
- Staff and doctor can record payments. Only the doctor can edit or delete; edits and deletes are logged.
- Excel import can map total fee and amount paid; the amount paid becomes one opening payment "brought forward from Excel".

### Photos and records (Plan 5)

- Document types: intraoral photo, extraoral photo, OPG, lateral ceph, CBCT, model scan, consent form, other.
- Stage tags: pre-treatment, progress, final, retention. The case page groups photos by stage.
- Photo and x-ray upload is blocked until records-and-photos consent is recorded.
- Consent log: who gave it (patient or guardian), when, for what (treatment, records and photos, WhatsApp). Any signed-in staff can record it. Missing WhatsApp consent does not block sending but shows "consent not recorded". When a patient turns 18, the patient page asks staff to record their own consent.
- OCR stays in-browser (Tesseract).

### Excel import (Plan 4)

- Upload `.xlsx` or `.csv`, map each column to a Dantseva field or skip it, preview the first rows with problems flagged, import.
- Mappable fields: name, date of birth or age, sex, phone, guardian name and phone, clinic patient number, appliance, phase, start, debond, last visit and next visit dates, wire or tray reached, total trays, notes, total fee, amount paid.
- Each row creates a patient and one case. With no phase column: a debond date gives `retention`, a start date gives `active`, otherwise `consultation`. Finished patients import as `completed`.
- An open case with no next visit date gets one default date the doctor picks in the import screen.
- Last visit date, wire and tray reached become one summary visit.
- Imported patients start with consent "not recorded".
- One transaction per batch through a database function. Re-running a file must not duplicate patients (match on name, date of birth and contact number).
- The parsing library must pass `npm audit --audit-level=high`; the npm `xlsx` package is known to fail.

### WhatsApp (Plan 5)

- Staff send by clicking a prefilled link to the contact number. The webhook only answers inbound messages.
- Templates: visit reminder, missed visit, retention check due, aligner tray reminder.
- Bot menu: confirm the visit, ask to reschedule, report a broken bracket or poking wire, report a lost aligner or retainer. Only numbered choices write records. Broken bracket and lost aligner reports go to the calls queue.
- If the sender's number matches more than one patient, the bot writes nothing and sends the message to the calls queue.

### Settings

Clinic details, staff, message templates, risk thresholds (7, 30, 30), the orthodontic schedule editor, editable wire and appliance lists. Roles: doctor and staff. Staff can do everything except deletes and template edits.

## 4. Architecture and stack

- **Stack:** Next.js 16 App Router, TypeScript, Tailwind v4, Supabase (Postgres 17, Auth, Storage, RLS), Serwist, Vitest, Playwright, Node 22.
- **Layers:** pure domain logic first (`lib/ortho.ts`, `lib/schedule.ts`, `lib/risk.ts`), then one baseline migration, then the data layer. The app reads through `lib/snapshot.ts` (Supabase) or `lib/demo-data.ts` (demo store) behind the same shapes.
- **Writes** are atomic through `security invoker` database functions that take TypeScript-computed care events as JSON: `create_patient_with_case`, `update_patient`, `save_case`, `open_case`, `record_visit`.
- **Database conventions:**
  - Helpers live in schema `private` with `set search_path = ''`.
  - Every table has row level security enabled and forced.
  - `clinic_id` is filled by `private.set_clinic_id_from_patient()` triggers.
  - Views use `with (security_invoker = true)`.
  - Public functions are `security invoker` with `set search_path = ''`, `revoke all from public, anon`, `grant execute to authenticated`.
  - Deletes are doctor-only through `private.is_doctor()`.
  - Migrations are not replayed from Matruseva. Dantseva starts with one fresh baseline migration.
- **Dates:** clinic dates are in IST. SQL uses `private.today_ist()`. TypeScript uses `todayInClinicTimezone()` from `lib/today.ts`. Pure functions take `today` as a parameter.
- **i18n:** every user-facing string goes through `t()` in English, Hindi and Marathi. Hindi and Marathi orthodontic terms are drafted and flagged for native-speaker review.
- **Design:** DESIGN.md binds every screen (see section 7).
- **Code origin:** Matruseva's tree at commit `b3b196a`, imported without history (approach A in the spec). Fixes to shared parts must be copied between the repos by hand.

## 5. Roadmap

| # | Plan | Delivers | Depends on | Status |
|---|---|---|---|---|
| 1 | Foundation | Matruseva code renamed to Dantseva, pregnancy extras removed, cyan and white redesign, green CI, demo store | none | Done (PR 1 merged into main) |
| 2 | Orthodontic core | Baseline migration on the new Supabase project, regenerated types, patients, case page, visit form, Today, calls, settings, demo data, sign-in check | 1 | In progress (Task 1 of 10 done) |
| 3 | Fees | Agreed fee, payments, balance view, receipt, doctor-only edit and delete with log | 2 | Not started |
| 4 | Excel import | Upload, mapping, preview, phase inference, batch import, duplicate match, opening payment | 2, 3 | Not started |
| 5 | WhatsApp, photos, consent | Orthodontic templates and bot menu, sibling-safe writes, consent log, upload gate, stage tags, turning-18 prompt, Hindi and Marathi copy pass | 2 | Not started |

Note: the landing page and the sign-in and sign-up redesign shipped as a separate PR (PR 2, `feat/landing-auth` into main), open and awaiting the owner's review. It covers the "full landing page" item the roadmap listed under Plan 5. Each plan after Plan 2 is written once the previous one has landed.

## 6. Plan 2 task list

Full plan: `docs/superpowers/plans/2026-12-09-dantseva-orthodontic-core.md` on branch `feat/orthodontic-core` (not on main until its PR). One PR at the end, after Task 10.

| Task | What | Status |
|---|---|---|
| 1 | Orthodontic domain logic: `lib/ortho.ts`, schedule, risk, enums, tests | Done, reviewed and approved |
| 2 | Baseline migration file and its SQL test (no writes to Supabase) | Not started (next) |
| 3 | Apply the migration to the Supabase project, regenerate types (orchestrator) | Not started; gated on the owner |
| 4 | Data layer and demo data: snapshot, about 40 synthetic patients, seed script | Not started |
| 5 | Patients: list, registration, edit | Not started |
| 6 | Case page and visit form | Not started |
| 7 | Today and calls | Not started |
| 8 | Settings: schedule, thresholds, wire and appliance lists | Not started |
| 9 | Remove the pregnancy remains, update e2e specs | Not started |
| 10 | Real-project check and design finish with the owner, then open the PR | Not started |

From Task 3 to Task 9, regenerated types make old code fail `tsc`. A task passes when lint, tests and `db:validate` pass, `tsc` has no errors in files the task owns, and no more files error than before. Task 10 ends with the full check green.

## 7. Design direction

Source: `DESIGN.md` and `.impeccable/surfaces/app-page-tsx.md` (on `feat/landing-auth`).

### "The Bright Clinic Instrument"

A flat, bright working tool. Structure from the Refero "Caldera" style, recoloured to cyan, light blue and white. Only the structure is used, never its name, logo or artwork.

- **Colours:** Action Cyan `#1ec8e8` for every primary action, always with Deep-Sea Ink `#04222c` text (white on cyan fails contrast). Deep Ocean `#0b5f8a` for one standout surface per screen, links and focus rings. Aqua Mist `#c9f1f7` for tags and selected states. Ice Canvas `#e4f2f7` page background, Card White `#ffffff`, Muted Ink `#3d5a66`, Hairline `#cfe3ea`, Control Border `#5f8796`.
- **Status:** red, amber, green and blue pairs, always a dot plus a text label, never colour alone.
- **Type:** Teko for page titles and the landing headline only. DM Sans Variable for everything else. IBM Plex Mono for codes. Devanagari gets taller leading (body 1.65), no negative tracking, and the same hierarchy as Latin.
- **Shapes:** pills (999px) for controls, 24px cards, 40px panels, 20px textareas. Touch targets at least 44px.
- **Bans:** no shadows, gradients, glass, blur or texture; no white text on cyan; no cyan as text or ring colour on light surfaces; no second ocean surface or second action colour on a screen; no eyebrow labels, kickers or uppercase letter-spaced captions; no Teko for body, labels or buttons; no invented clinics, doctors, testimonials or statistics.
- **Motion:** ease-out `cubic-bezier(0.23, 1, 0.32, 1)`; press 160ms with scale 0.97; entrances 200ms; hover only inside `(hover: hover) and (pointer: fine)`; reduced motion collapses durations to 0.01ms.
- **Focus ring:** 2px Deep Ocean outline with 2px offset; Aqua Mist inside any `.on-ocean` container.

### Landing: "The morning list"

The product is the hero. The first viewport is two columns at about 5:7. Left: the Teko h1 "Every brace, every aligner, every next visit.", one line naming the category, and two pills (cyan "Sign in", white "Create your clinic account"). Right: the deep-ocean panel holding a live HTML Today frame with five sections and synthetic rows. Below it: how a visit is logged with the next visit booked, one case from consultation to the 24-month retainer check (the one dealt motion moment, a line drawn once on entering view), how reminders reach the parent in three languages, and what else comes with it. Sign-in and sign-up use a split layout: the form in a white card, one ocean panel with a compact Today summary; on phones the panel shrinks to a slim band.

## 8. Open decisions and inputs needed from the owner

Needed before Plan 2 Task 3 (writing to Supabase):

- Put `SUPABASE_SECRET_KEY` (the project's `sb_secret_` key) in `.env`. It is not there yet.
- Confirm the Supabase project is the new, empty Dantseva one, and give the go-ahead to write to it.
- Confirm Google is enabled under Authentication, Providers, and that the redirect URLs include `http://localhost:3300/auth/callback` and the deployed site's `/auth/callback`. The owner set the provider up; the return after a real sign-in is untested.

Other inputs and decisions:

- The Excel sheet's column headings, or one made-up row. The import works without them, but they would tune the import and the visit form.
- A native Hindi and Marathi review of the landing, auth and Task 1 copy.
- A real logo.
- A check on a real phone.
- Whether the landing page should keep naming planned features (fees, Excel import, WhatsApp replies) before Plans 3 to 5 build them.
- Cleanup of a leftover Neon CLI setup from earlier.
- Review and merge of PR 2.

## 9. Source documents

| Document | Path |
|---|---|
| Approved spec (the authority) | `docs/superpowers/specs/2026-12-08-dantseva-design.md` |
| Roadmap | `docs/superpowers/plans/2026-12-08-dantseva-roadmap.md` |
| Plan 1, Foundation (done) | `docs/superpowers/plans/2026-12-08-dantseva-foundation.md` |
| Plan 2, Orthodontic core | `docs/superpowers/plans/2026-12-09-dantseva-orthodontic-core.md` (branch `feat/orthodontic-core`) |
| Product brief | `PRODUCT.md` |
| Design system | `DESIGN.md` |
| Landing and auth direction contract | `.impeccable/surfaces/app-page-tsx.md` (branch `feat/landing-auth`) |
| Orthodontics research | `docs/research/2026-12-08-orthodontics.md` |
| Setup and scripts | `README.md` |
| Agent instructions | `AGENTS.md` |
| Handoff for the next session | `HANDOFF.md` |
