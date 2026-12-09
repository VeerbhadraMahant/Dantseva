# Dantseva Orthodontic Core Implementation Plan (Plan 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the pregnancy follow-up core with the orthodontic one: one fresh baseline migration applied to the new Supabase project, regenerated types, and rebuilt patient, case, visit, Today, calls, settings and demo surfaces, designed in the shipped cyan world.

**Architecture:** Pure domain logic first (`lib/ortho.ts`, `lib/schedule.ts`, `lib/risk.ts`), then one baseline migration that keeps Matruseva's generic tables, guards and policies and adds cases, orthodontic visits, consents and an anchored schedule. Writes stay atomic through `security invoker` database functions that take TypeScript-computed care events as JSON, as `create_patient_with_schedule` did. The app reads through `lib/snapshot.ts` (Supabase) or `lib/demo-data.ts` (demo store) behind the same shapes. Screens are Operate surfaces inside DESIGN.md: precision and restraint, no new visual world.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind v4, Supabase (Postgres 17, Auth, Storage, RLS), Serwist, Vitest, Playwright, Node 22.

**Spec:** `docs/superpowers/specs/2026-12-08-dantseva-design.md` (sections Patients, Cases, Visits, Scheduled items, Follow-up status, Today worklist, Settings). Roadmap: `docs/superpowers/plans/2026-12-08-dantseva-roadmap.md`, Plan 2. Design: `DESIGN.md`, `PRODUCT.md`.

## Global Constraints

- Branch `feat/orthodontic-core`, cut from `main` (the foundation is merged there). If the landing and auth PR (#2) merges first, merge `main` into the branch before Task 7, whose Today screen follows the landing page's Today preview. One commit per task. Implementers do not push; the orchestrator does.
- `.env` holds the user's real keys. Never print, read out, stage, commit or overwrite it. `git check-ignore .env` must succeed after every task.
- Never modify the Matruseva repo.
- Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before changing Next-specific code.
- No emojis anywhere. Commits use the repo's conventional style and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No new npm dependencies in this plan.
- Database conventions (spec, Left to the builder): helpers in schema `private` with `set search_path = ''`; every table `enable` and `force row level security`; `clinic_id` filled by `private.set_clinic_id_from_patient()` triggers; views `with (security_invoker = true)`; public functions `security invoker`, `set search_path = ''`, `revoke all from public, anon`, `grant execute to authenticated`; deletes are doctor-only through `private.is_doctor()`.
- Dates are clinic dates in IST: SQL uses `private.today_ist()`, TypeScript `todayInClinicTimezone()` from `lib/today.ts`. Pure functions take `today` as a parameter.
- Copy: every user-facing string through `t()` in en, hi and mr. Hindi and Marathi orthodontic terms are drafted and flagged for the native-speaker review the spec requires.
- Design: Operate mode. DESIGN.md binds every screen (cyan actions with ink text, one ocean surface per screen, status as dot plus label, pills, 24 and 40px radii, no shadows or gradients). Read `C:/Users/Veerbhadra/.claude/skills/impeccable/reference/craft-floor.md` before the first UI edit of a task. Every UI task ends with screenshots at 1440x900 and 390x844 via `impeccable shot` against the running dev server, and fixes what they show.
- **Cutover typecheck rule.** Task 3 regenerates `lib/supabase/types.ts`, after which code still written against pregnancy columns fails `tsc`. From Task 3 to Task 9, a task passes when `npm run lint`, `npm test` and `npm run db:validate` pass and `npx tsc --noEmit` reports **no errors in any file the task owns** and **no more erroring files than before the task** (report both lists). Task 10 ends with the full check green.
- **Full check** (Task 2, Task 10, and before the PR):

```bash
npm run lint && npm run typecheck && npm test && npm run db:validate \
  && npm audit --omit=dev --audit-level=high \
  && NEXT_PUBLIC_SUPABASE_URL=https://placeholder.supabase.co \
     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=placeholder SUPABASE_SECRET_KEY=placeholder \
     NEXT_PUBLIC_SITE_URL=http://localhost:3000 NODE_OPTIONS=--max-old-space-size=4096 \
     npm run build
```

## Domain decisions (fixed here so every task uses the same values)

- **Phases:** `consultation`, `records`, `awaiting_start`, `active`, `retention`, `completed`, `discontinued`. Open = not `completed` and not `discontinued`.
- **Next visit required** after a visit when the case's phase (after that visit) is `records`, `awaiting_start` or `active`.
- **Phase changes from a visit:** visit type `start` moves `consultation | records | awaiting_start` to `active` and sets `start_date` to the visit date when empty; `debond` moves `active` to `retention` and sets `debond_date`; `records` moves `consultation` to `records`. Every other change is made by editing the case.
- **Appliance:** `appliance_type` is text. Known codes: `metal_braces`, `ceramic_braces`, `self_ligating`, `lingual`, `clear_aligners`, `functional_removable`, `expander`; the clinic can add more in settings (`clinics.appliance_options`). Default recall weeks: 8 for `clear_aligners`, 6 for everything else. Aligner fields (brand, total trays, tray change days, tray reached, trays given through) apply when the code is `clear_aligners`.
- **Visit types:** `consultation`, `records`, `start`, `adjustment`, `aligner_check`, `emergency`, `debond`, `retainer_check`.
- **Ratings:** `good`, `fair`, `poor`. **Retainers:** `fixed`, `clear`, `hawley`, `none`. **Angle class:** `I`, `II_1`, `II_2`, `III`. **Problems:** `crowding`, `spacing`, `crossbite`, `open_bite`, `deep_bite`, `overjet`, `impacted`, `other`. Teeth are FDI codes `11`-`48` stored as text.
- **Default wires** (`clinics.wire_options`): `0.012 NiTi`, `0.014 NiTi`, `0.016 NiTi`, `0.018 NiTi`, `16x22 NiTi`, `17x25 NiTi`, `19x25 NiTi`, `16x22 SS`, `17x25 SS`, `19x25 SS`, `17x25 TMA`.
- **Default thresholds:** at risk 7 days, lost 30 days, waiting to start 30 days (`clinics.risk_at_risk_days`, `risk_lost_days`, `waiting_start_days`).
- **Default schedule** ("Orthodontic schedule"; anchor, start and end offsets in days, critical):

| code | name | kind | anchor | from | to | critical |
|---|---|---|---|---|---|---|
| progress_records | Progress records | records | start | 300 | 390 | no |
| final_records | Final records | records | debond | 0 | 14 | no |
| retention_1m | Retainer check, 1 month | visit | debond | 28 | 42 | yes |
| retention_3m | Retainer check, 3 months | visit | debond | 84 | 105 | yes |
| retention_6m | Retainer check, 6 months | visit | debond | 175 | 196 | yes |
| retention_12m | Retainer check, 12 months | visit | debond | 358 | 379 | yes |
| retention_24m | Retainer check, 24 months | visit | debond | 723 | 744 | yes |

- **Schedule generation:** an item is generated when its anchor date becomes known (start date set, debond date set), once per case and item. An item whose window already ended before today at generation gets `skipped_reason = 'past_at_generation'`. When a case closes, its open events get `skipped_reason = 'case_closed'`.
- **Follow-up risk** (view and `lib/risk.ts`, first match wins): no open case, or patient status not `active` -> `on_track`; next visit date more than lost days ago -> `lost`; overdue critical event on the open case -> `at_risk`; next visit date more than at-risk days ago -> `at_risk`; phase in (`records`, `awaiting_start`, `active`) with no next visit date -> `at_risk`; last two contacts no answer or wrong number -> `at_risk`; else `on_track`. The next visit date is the latest visit's on the open case.
- **Contact number:** under 18 on today's date: guardian phone, else own phone. 18 or over, or no date of birth: own phone, else guardian phone.
- **Person link:** same clinic, same `lower(trim(name))`, same date of birth, same contact-number digits. Siblings sharing a parent's phone get different person ids.
- **Aligners running out:** estimated tray on a date = tray reached at the last visit + floor(days since that visit / tray change days). Trays in hand = `trays_given_through` from that visit, else the case's total trays. Flag when the estimate on the next visit date is greater than trays in hand.
- **Waiting to start:** phase in (`consultation`, `records`, `awaiting_start`), no start date, and `coalesce(consultation_date, case created date)` is more than `waiting_start_days` before today.
- Fees, payments, the consent UI, photo stages and the orthodontic bot menu belong to Plans 3 and 5. This plan creates the `consents` table only.

## Review Focus

1. **An active case with no booked visit.** A case moved to `active` from the case editor, not by a visit, has no next visit date and would never surface as overdue. The risk rule above makes it `at_risk`; Task 1 and Task 2 tests pin it, and Task 7 shows it in Overdue.
2. **Siblings on one parent's phone.** Two children registered with the same guardian phone must stay two people. Task 2's SQL test registers both and asserts different `person_id`s; Task 1 tests the contact-number rule.
3. **A minor without a guardian, or no date of birth.** Registration and edit reject a patient under 18 with no guardian name and phone (TypeScript validation and the database function both); a missing date of birth falls back to the adult rule. Tests in Tasks 1, 2 and 5.
4. **A visit submitted twice offline.** The retry must create one visit, one phase change and one set of care events. Task 2's SQL test calls `record_visit` twice with one `client_request_id`; Task 6 covers the offline queue payload.
5. **Opening a second case while one is open.** The partial unique index rejects it; the action must answer with a translated message, not a 500. Task 6 tests the action's error mapping.

---

### Task 1: Orthodontic domain logic

**Files:**
- Create: `lib/ortho.ts`, `lib/ortho.test.ts`
- Modify: `lib/schedule.ts`, `lib/schedule.test.ts`, `lib/risk.ts`, `lib/risk.test.ts`, `lib/supabase/enums.ts`

**Interfaces:**
- Produces (`lib/ortho.ts`):
  - `type CasePhase`, `const OPEN_PHASES`, `isOpenPhase(p: CasePhase): boolean`
  - `type VisitType`, `type Rating`, `type RetainerType`, `type AngleClass`, `type Problem`, `const KNOWN_APPLIANCES`, `const DEFAULT_WIRES`
  - `ageOn(dob: string | null, today: Date): number | null`, `isMinor(dob: string | null, today: Date): boolean`
  - `contactPhone(p: { phone: string | null; guardianPhone: string | null; dateOfBirth: string | null }, today: Date): string | null`
  - `defaultRecallWeeks(appliance: string): number`
  - `nextVisitRequired(phaseAfterVisit: CasePhase): boolean`
  - `phaseAfterVisit(phase: CasePhase, visitType: VisitType): CasePhase`
  - `estimatedTray(input: { trayReached: number; visitDate: string; trayChangeDays: number }, on: Date): number`
  - `alignersRunningOut(input: { trayReached: number | null; trayChangeDays: number; lastVisitDate: string | null; traysInHand: number | null; nextVisitDate: string | null }): boolean`
  - `waitingToStart(c: { phase: CasePhase; startDate: string | null; consultationDate: string | null; createdAt: string }, today: Date, days: number): boolean`
  - `validatePatientInput(input: PatientInput, today: Date): Record<string, string>` (error keys are i18n keys; empty object when valid). `PatientInput` = name, dateOfBirth, sex, phone, guardianName, guardianRelation, guardianPhone, referredBy, clinicPatientNo.
- Produces (`lib/schedule.ts`): `type ScheduleAnchor = "start" | "debond"`, `interface ScheduleTemplateItem { id; code; name; kind: "visit" | "records"; anchor; offsetStartDays: number; offsetEndDays: number; isCritical: boolean }`, `const DEFAULT_ORTHO_SCHEDULE` (the table above, without ids), `generateCaseSchedule(anchors: { startDate: string | null; debondDate: string | null }, template: ScheduleTemplateItem[], existingTemplateItemIds: Set<string>, today: Date): GeneratedCareEvent[]`. `GeneratedCareEvent` keeps its current fields.
- Produces (`lib/risk.ts`): `RiskInput` gains `hasOpenCase: boolean` and `phase: CasePhase | null`; `computeFollowUpRisk` follows the rule in Domain decisions.

- [ ] **Step 1: Write failing tests** in `lib/ortho.test.ts`, `lib/schedule.test.ts`, `lib/risk.test.ts`. Required cases (today = 2026-12-09):
  - `contactPhone`: dob 2012-05-01, phone "9000000001", guardian "9000000002" -> guardian; dob 2000-01-01 -> own; dob 2000-01-01, phone null -> guardian; dob null -> own; turns 18 on 2026-12-09 -> own.
  - `validatePatientInput`: dob 2015-01-01 with empty guardian name or phone -> errors on both guardian fields; same with guardian filled -> `{}`; empty name -> name error.
  - `phaseAfterVisit("awaiting_start","start")` = `"active"`; `("active","debond")` = `"retention"`; `("active","adjustment")` = `"active"`; `nextVisitRequired("retention")` = false, `("active")` = true.
  - `defaultRecallWeeks("clear_aligners")` = 8, `("metal_braces")` = 6, `("my custom appliance")` = 6.
  - `estimatedTray({trayReached:14, visitDate:"2026-11-25", trayChangeDays:14}, 2026-12-09)` = 15. `alignersRunningOut` with tray 20, 14 days per tray, visit 2026-12-01, in hand 22, next visit 2027-01-26 -> true; next visit 2026-12-20 -> false; trayReached null -> false.
  - `waitingToStart`: consultation 2026-10-01, phase `records`, no start, 30 days -> true; phase `active` -> false.
  - `generateCaseSchedule`: start 2026-01-01, no debond -> only `progress_records`, due 2026-10-28 to 2027-01-26; debond 2026-12-01 -> the five retention items plus `final_records`, `retention_1m` due 2026-12-29 to 2027-01-12; debond 2024-01-01 -> `retention_1m` through `retention_12m` and `final_records` skipped with `past_at_generation`, `retention_24m` (due 2025-12-24 to 2026-01-14) also skipped; an item already in `existingTemplateItemIds` is not generated again.
  - `computeFollowUpRisk`: open active case, next visit null -> `at_risk`; next visit 31 days ago -> `lost`; 8 days ago -> `at_risk`; 7 days ago -> `on_track`; no open case -> `on_track`; retention, next visit null, no overdue critical -> `on_track`.
- [ ] **Step 2: Run** `npx vitest run lib/ortho.test.ts lib/schedule.test.ts lib/risk.test.ts`. Expected: FAIL (missing exports).
- [ ] **Step 3: Implement** the interfaces above. `lib/schedule.ts` no longer imports `lib/pregnancy.ts`. Update `lib/supabase/enums.ts`: `PatientStatus = "active" | "transferred" | "closed"`, add `CasePhase` re-export, keep `CareEventStatus` and `FollowUpRisk`. Callers of the old `generateSchedule` keep compiling for now through a `@deprecated` wrapper that Task 9 deletes.
- [ ] **Step 4: Run** the three test files, then `npm run lint && npm run typecheck && npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ortho): domain rules for cases, visits, schedule and risk`.

### Task 2: Baseline migration

**Files:**
- Delete: all 28 files in `supabase/migrations/`
- Create: `supabase/migrations/20261210000000_dantseva_baseline.sql`, `supabase/tests/orthodontic_core.sql`
- Modify: `supabase/tests/document_integrity.sql` (patients insert needs `date_of_birth` only if the new schema requires it; cases and care events need `case_id`), `supabase/config.toml` (drop the `seed.sql` reference if no seed file exists)

**Interfaces:**
- Consumes: the Domain decisions table and codes.
- Produces (tables, all `enable` + `force row level security`):
  - `clinics`: as today, plus `waiting_start_days int not null default 30 check (between 1 and 365)`, `wire_options text[] not null default <default wires>`, `appliance_options text[] not null default <known appliances>`; `risk_lost_days` default 30.
  - `profiles`: unchanged (identity guard trigger, column grants, policies).
  - `patients`: id, clinic_id, clinic_patient_no, name, phone, alt_phone, address, date_of_birth date, sex text check (`male`,`female`,`other`), guardian_name, guardian_relation, guardian_phone, referred_by, status check (`active`,`transferred`,`closed`) default `active`, person_id, `phone_digits` and `guardian_phone_digits` generated (last 10 digits), created_by, created_at, updated_at. Indexes and policies as today (trigram on name and phone, card-number unique partial index created unconditionally, `phone_digits`, plus `guardian_phone_digits`).
  - `cases`: id, clinic_id, patient_id (cascade), phase (check, default `consultation`), angle_class, overjet_mm numeric(4,1), overbite_mm numeric(4,1), problems text[] default '{}', problem_notes, appliance_type text not null, aligner_brand, aligner_total_trays int check > 0, tray_change_days int not null default 14 check 1-60, extractions text[] default '{}', estimated_months int check 1-120, plan_notes, consultation_date, start_date, debond_date, closed_date, recall_weeks int not null default 6 check 1-26, retainer_upper, retainer_lower, retention_instructions, discontinued_reason, created_by, created_at, updated_at. `unique (id, patient_id)`; partial unique `cases_one_open_per_patient` on (patient_id) where phase not in (`completed`,`discontinued`); check `phase not in ('completed','discontinued') or closed_date is not null`; check `phase <> 'discontinued' or discontinued_reason is not null`. Triggers: set clinic id, set updated at. Policies like visits; delete doctor.
  - `visits`: id, clinic_id, patient_id, case_id with FK `(case_id, patient_id) references cases (id, patient_id) on delete cascade`, visit_date default `private.today_ist()`, visit_type (check), upper_wire, lower_wire, elastics, brackets_rebonded text[] default '{}', aligner_tray int, trays_given_through int, oral_hygiene, compliance (ratings), notes, next_visit_date, client_request_id (unique partial), created_by, created_at. Indexes as today plus (case_id, visit_date desc, created_at desc).
  - `schedule_templates` (default name "Orthodontic schedule") and `schedule_template_items` (code, name, kind check (`visit`,`records`), anchor check (`start`,`debond`), offset_start_days int, offset_end_days int check >= offset_start_days, is_critical, sort_order).
  - `care_events`: as today plus `case_id` with FK `(case_id, patient_id) references cases (id, patient_id) on delete cascade`; unique (case_id, template_item_id) where template_item_id is not null; kind check (`visit`,`records`). Guards kept.
  - `documents`, `contact_log`, `document_cleanup`, storage bucket and storage policies: unchanged from today's final state.
  - `consents`: id, clinic_id, patient_id (cascade), purpose check (`treatment`,`records_photos`,`whatsapp`), given_by check (`patient`,`guardian`), given_by_name, given_on date not null, document_id (set null), recorded_by, created_at. Select and insert own clinic with patient in clinic; no update; delete doctor.
  - Dropped entirely: newborns, postnatal_visits, newborn_vaccinations, nutrition_plans, all pregnancy columns and their indexes and triggers, `update_patient_and_schedule`, `record_delivery`, `guard_postnatal_patient_link`.
- Produces (functions, `security invoker` unless noted, signatures exact):
  - `private.current_clinic_id()`, `private.is_doctor()`, `private.today_ist()`, `private.set_clinic_id_from_patient()`, `private.set_updated_at()`, the document and profile guards, `private.contact_digits(dob date, phone_digits text, guardian_digits text) returns text` (the contact-number rule).
  - `private.create_clinic_and_profile(text, text)` (definer, as today) seeding the default schedule table above.
  - `public.create_clinic_and_profile(clinic_name text, doctor_full_name text) returns uuid` (wrapper).
  - `public.create_patient_with_case(p_patient jsonb, p_case jsonb, p_care_events jsonb) returns uuid`: validates the minor-guardian rule with `private.today_ist()`, resolves person_id by the person-link rule, inserts patient, case and care events in one transaction.
  - `public.update_patient(p_patient_id uuid, p_expected_updated_at timestamptz, p_changes jsonb) returns void`: optimistic lock, minor-guardian rule, raises `P0001` with message `stale_patient` on lock failure.
  - `public.save_case(p_case_id uuid, p_expected_updated_at timestamptz, p_changes jsonb, p_care_events jsonb) returns void`: optimistic lock (`stale_case`), applies changes, inserts new care events (`on conflict (case_id, template_item_id) do nothing`), and when the phase becomes `completed` or `discontinued` sets `closed_date` (default today) and marks open events `case_closed`.
  - `public.open_case(p_patient_id uuid, p_case jsonb, p_care_events jsonb) returns uuid`: inserts a new case; the partial unique index raises `23505`, which the app maps to `case_already_open`.
  - `public.record_visit(p_visit jsonb, p_care_events jsonb) returns uuid`: when `client_request_id` already exists, returns that visit's id and changes nothing; otherwise locks the case, applies `phaseAfterVisit` and the start or debond date, raises `next_visit_required` when the resulting phase needs a next visit and none is given, inserts the visit and the passed care events (`on conflict do nothing`).
  - `public.assign_document_atomic(...)`, `public.delete_document_queued(...)`: unchanged.
- Produces (views, `security_invoker = true`, `grant select to authenticated`): `care_event_status` (as today), `latest_visits` (the latest visit of each case: DISTINCT ON case_id ordered by visit_date desc, created_at desc, with the new visit columns; the snapshot picks the open case's row), `patient_contact_summary` (as today), `patient_followup_risk` (columns: patient_id, clinic_id, case_id, phase, patient_status, next_visit_date, no_answer_streak, risk; the rule in Domain decisions).

- [ ] **Step 1: Write** `supabase/tests/orthodontic_core.sql` as a `begin; ... rollback;` script in the style of `document_integrity.sql` (set role authenticated with a doctor's JWT claims). Assertions (each a `do $$ ... if not ... then raise exception ...` block):
  - two minors with the same guardian phone and different names get different `person_id`s; the same name, dob and contact number registered twice gets one `person_id`;
  - `create_patient_with_case` for dob 2015-01-01 with no guardian phone raises;
  - a second open case for one patient raises `23505`; after `save_case` to `completed`, `open_case` succeeds;
  - `record_visit` with visit type `start` on an `awaiting_start` case sets phase `active` and `start_date`; the same payload again with the same `client_request_id` returns the same id and leaves one visit row;
  - `record_visit` of type `adjustment` on an `active` case without `next_visit_date` raises `next_visit_required`;
  - `patient_followup_risk`: active case with no visits is `at_risk`; latest next visit 31 days before `private.today_ist()` is `lost`; completed case is `on_track`;
  - staff (non-doctor) cannot delete a case, a visit or a consent;
  - a visit whose `case_id` belongs to another patient fails the composite foreign key.
- [ ] **Step 2: Write the migration** to the interfaces above, porting each kept object from its final state in the deleted migrations (read them before deleting; the plan's DB inventory lists the final states). Keep comments short and in English.
- [ ] **Step 3: Delete** the 28 old migrations. Run `npm run db:validate`. Expected: `OK` for the one file.
- [ ] **Step 4: Full check** (the app still compiles: nothing has regenerated types yet). Expected: PASS.
- [ ] **Step 5: Commit** `feat(db): orthodontic baseline migration`.

### Task 3: Apply to the Supabase project and regenerate types (orchestrator, gated)

Done by the orchestrator, not a subagent, and only after the user confirms (a) `SUPABASE_SECRET_KEY` is in `.env`, (b) the project is the new empty Dantseva project, and (c) go-ahead to write to it.

**Files:** Modify `lib/supabase/types.ts`.

- [ ] **Step 1:** Confirm the target without printing secrets: compare the project ref of the Supabase MCP connection (or the CLI's linked project) with the host in `NEXT_PUBLIC_SUPABASE_URL` via a script that prints only `match` or `mismatch`. List the project's tables; expected: no `public` tables. Stop and ask the user on any mismatch or existing tables.
- [ ] **Step 2:** Apply `20261210000000_dantseva_baseline.sql` (Supabase MCP `apply_migration`, or `supabase db push` with the linked project). Expected: success.
- [ ] **Step 3:** Run `supabase/tests/orthodontic_core.sql` and `document_integrity.sql` against the project (each is wrapped in `begin ... rollback`, so nothing persists). Expected: no exception.
- [ ] **Step 4:** Run the Supabase security and performance advisors. Expected: no new errors; record warnings in the task report.
- [ ] **Step 5:** Regenerate `lib/supabase/types.ts` from the project. Record the `npx tsc --noEmit` erroring-file list as the cutover baseline.
- [ ] **Step 6: Commit** `chore(db): apply baseline and regenerate types`.

### Task 4: Data layer and demo data

**Files:**
- Modify: `lib/snapshot.ts`, `lib/demo-data.ts`, `lib/demo-data.test.ts`, `scripts/seed.mjs`
- Create: `lib/snapshot.test.ts` (pure helpers only)

**Interfaces:**
- Consumes: Task 1 types and functions; Task 3 types.
- Produces (`lib/snapshot.ts`):
  - `interface CaseRow { id; phase: CasePhase; applianceType: string; alignerTotalTrays: number | null; trayChangeDays: number; recallWeeks: number; consultationDate: string | null; startDate: string | null; debondDate: string | null; createdAt: string }`
  - `interface LatestVisit { id; caseId; visitDate; visitType: VisitType; upperWire; lowerWire; alignerTray: number | null; traysGivenThrough: number | null; nextVisitDate: string | null }`
  - `interface PatientRow { id; name; clinicPatientNo; dateOfBirth; sex; phone; guardianName; guardianPhone; contactPhone: string | null; status; openCase: CaseRow | null; latestVisit: LatestVisit | null; risk: RiskLevel; nextVisitDate: string | null; noAnswerStreak: number; lastContact: { outcome; channel; at } | null; openEvents: OpenEvent[] }`
  - `getClinicSnapshot(): Promise<{ clinic: { name; riskAtRiskDays; riskLostDays; waitingStartDays; wireOptions: string[]; applianceOptions: string[] }; rows: PatientRow[]; today: string }>` (cached per request with React `cache()`, demo branch unchanged in shape).
  - `daysOverdue(row: PatientRow, today: Date): number | null`, `followUpPriority(row: PatientRow): number` kept with the same meaning.
- Produces (`lib/demo-data.ts`): about 40 synthetic patients covering every phase and every follow-up state (due today, at risk, lost, retention check due, aligners running out, waiting to start, completed, discontinued), at least two siblings sharing a guardian phone, at least one minor turning 18 within 30 days; store operations `addDemoPatient(input, caseInput)`, `recordDemoVisit(caseId, visit)`, `updateDemoPatient(id, changes)`, `saveDemoCase(id, changes)`, `openDemoCase(patientId, caseInput)`, `markDemoCareEventDone(id, value)`, each applying the same rules as the database functions through Task 1's functions.
- `scripts/seed.mjs`: seeds the same synthetic dataset into a project through the secret key; refuses to run unless `DANTSEVA_SEED_CONFIRM=1`.

- [ ] **Step 1: Write failing tests**: `lib/demo-data.test.ts` asserts at least 38 patients, at least one patient in each phase, at least one row per Today section when built with Task 7's builder (until then, per state: `risk === "lost"`, `risk === "at_risk"`, an aligners-running-out case, a waiting-to-start case, a due retention event), two patients with equal `guardianPhone` and different person ids, and no name, phone or address matching a real-data pattern (phones all start `90000`). `lib/snapshot.test.ts` covers `daysOverdue` and `followUpPriority` ordering.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement** the snapshot query against the new tables and views, the demo dataset (dates relative to `todayInClinicTimezone()` so the demo never goes stale) and the store operations, and the seed script.
- [ ] **Step 4: Run** tests and the cutover typecheck rule. Expected: PASS; `lib/snapshot.ts` and `lib/demo-data.ts` have no `tsc` errors.
- [ ] **Step 5: Commit** `feat(data): orthodontic snapshot and synthetic demo practice`.

### Task 5: Patients (list, registration, edit)

**Files:**
- Modify: `app/(app)/patients/page.tsx`, `app/(app)/patients/new/page.tsx`, `app/(app)/patients/actions.ts`, `components/PatientTable.tsx`, `components/EditPatientModal.tsx`, `components/EditPatientModalBody.tsx`, `lib/i18n/messages/patients.ts`
- Create: `app/(app)/patients/actions.test.ts`

**Interfaces:**
- Consumes: `validatePatientInput`, `defaultRecallWeeks`, `generateCaseSchedule`, `getClinicSnapshot`, demo store ops.
- Produces: `createPatient(_prev, formData): Promise<ActionResult>` (form fields: patient fields from `PatientInput`, plus first-case fields `phase` (default `consultation`), `applianceType`, `consultationDate`, `startDate`, `recallWeeks`, `alignerBrand`, `alignerTotalTrays`, `trayChangeDays`); `PatientFilter = "all" | "due" | "overdue" | "at_risk" | "lost" | "active" | "retention" | "waiting" | "closed"`.

Screen design (Operate): the registration form is one white panel in two groups, "Patient" (name, date of birth with the age shown beside it, sex as a three-pill segmented control, phone, clinic number, referred by) and "Parent or guardian" (shown and required when the date of birth makes the patient a minor, collapsed and optional otherwise), then "Case" (phase, appliance from the clinic list, dates; aligner fields only for clear aligners; recall weeks prefilled from the appliance). The list keeps `PatientTable`'s structure with phase pills instead of trimesters, the contact number column, and the status dot plus label.

- [ ] **Step 1: Write failing tests** in `actions.test.ts` (demo mode, as other action tests do): a minor without guardian returns field errors `guardianName` and `guardianPhone`; a valid adult creates a patient with one open case in the chosen phase; a case created as `active` with a start date gets the `progress_records` care event.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the action (Supabase branch calls `create_patient_with_case`; demo branch `addDemoPatient`), the form, the list filters and the edit modal (`update_patient`, maps `stale_patient` to the existing stale message).
- [ ] **Step 4: Run** tests and the cutover typecheck rule; screenshot `/patients` and `/patients/new` at 1440x900 and 390x844 (demo sign-in) and fix what they show.
- [ ] **Step 5: Commit** `feat(patients): orthodontic registration, list and edit`.

### Task 6: Case page and visit form

**Files:**
- Modify: `app/(app)/patients/[id]/page.tsx`, `app/(app)/patients/[id]/actions.ts`, `components/VisitForm.tsx`, `components/SplitScreenVisitWorkspace.tsx`, `components/offlineActions.ts`, `lib/offlineQueue.ts` (visit payload keys), `lib/offlineQueue.test.ts`, `app/(app)/patients/[id]/report/page.tsx`, `components/OnePagePatientReport.tsx`, `lib/i18n/messages/patientDetail.ts`, `lib/i18n/messages/visits.ts`, `lib/i18n/messages/reports.ts`
- Create: `components/case/CaseSummary.tsx`, `components/case/CaseEditor.tsx`, `components/case/VisitHistory.tsx`, `components/case/CaseSchedule.tsx`, `app/(app)/patients/[id]/actions.test.ts`
- Delete: `components/PregnancyTimeline.tsx`

**Interfaces:**
- Consumes: Tasks 1 and 4.
- Produces: `recordVisit(patientId: string, caseId: string, formData: FormData): Promise<ActionResult>`, `saveCase(caseId: string, expectedUpdatedAt: string, formData: FormData): Promise<ActionResult>`, `openCase(patientId: string, formData: FormData): Promise<ActionResult>`, `setCareEventCompletion(...)` kept. Error codes `next_visit_required`, `case_already_open`, `stale_case` map to translated messages.

Screen design (Operate): header with the patient's name, age, contact number with WhatsApp and Call, and the follow-up status (dot plus label). Below it, the open case as one white panel: phase as a large pill with the next action ("Next visit 20 Jan, in 6 weeks"), appliance, wire or tray reached ("Tray 14 of 30"), start date and months in treatment, diagnosis summary and plan collapsed under "Diagnosis and plan". The visit form sits beside the case on desktop (the existing split workspace) and below it on phones: visit type as pills, wires as two selects from the clinic list with free text allowed, elastics, brackets rebonded, aligner tray and trays given through (aligner cases only), hygiene and compliance as three-pill segmented controls, notes, next visit prefilled to visit date + recall weeks and marked required when `nextVisitRequired`. Visit history is a dense list, newest first. Scheduled items (progress and final records, retention checks) show with their status. Closed cases are listed under "Earlier cases". The print report becomes a one-page case summary.

- [ ] **Step 1: Write failing tests**: `actions.test.ts` (demo mode): a visit without next date on an active case returns `next_visit_required`; a `start` visit moves `awaiting_start` to `active` and sets the start date; a `debond` visit creates the retention events; `openCase` with a case still open returns `case_already_open`; the same `client_request_id` twice records one visit. `lib/offlineQueue.test.ts`: a queued visit payload carries `caseId` and the new fields and replays once.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the actions (Supabase: `record_visit`, `save_case`, `open_case`; demo store ops), the components and the page, the offline payload, the report.
- [ ] **Step 4: Run** tests and the cutover typecheck rule; screenshot a patient with an active braces case, an aligner case and a retention case at 1440x900 and 390x844; fix what they show.
- [ ] **Step 5: Commit** `feat(case): case page, visit form and case summary report`.

### Task 7: Today and calls

**Files:**
- Modify: `app/(app)/today/page.tsx`, `app/(app)/today/view-model.ts`, `app/(app)/today/page.test.ts`, `components/today/TodayWorklist.tsx`, `components/today/HeroCard.tsx`, `components/today/types.ts`, `app/(app)/calls/page.tsx`, `components/CallQueue.tsx`, `lib/i18n/messages/today.ts`, `lib/i18n/messages/calls.ts`
- Delete: `components/today/UpcomingDeliveries.tsx`

**Interfaces:**
- Consumes: `PatientRow`, `alignersRunningOut`, `waitingToStart`, `contactPhone`.
- Produces: `buildToday(rows: PatientRow[], today: Date, clinic: { waitingStartDays: number }): { dueToday: WorklistRow[]; overdue: WorklistRow[]; retentionDue: WorklistRow[]; alignersOut: WorklistRow[]; waiting: WorklistRow[] }`. Overdue ordering: `at_risk` before `lost`, then the oldest next visit first; rows with an open active case and no next visit appear in Overdue as `at_risk`. A patient appears in at most one section, in section order.

Screen design (Operate): the landing page's Today frame is the spec for this screen at full scale: date header, five sections in order with counts, each row the patient's name and age, the case line (appliance, wire or tray, phase), the status dot and label, and WhatsApp and Call buttons that log to the contact log as today. The hero card keeps its one ocean surface with the five counts. Empty sections collapse to one line ("Nobody due today").

- [ ] **Step 1: Write failing tests** in `page.test.ts` for `buildToday` with a fixture of eight rows covering each section, the ordering rule, the no-next-visit active case, and one-section-per-patient.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the view model, the page and components, and the calls queue (rows show contact phone and the case line; filters unchanged).
- [ ] **Step 4: Run** tests and the cutover typecheck rule; screenshot `/today` and `/calls` at 1440x900 and 390x844 in demo mode; fix what they show.
- [ ] **Step 5: Commit** `feat(today): orthodontic Today sections and calls queue`.

### Task 8: Settings

**Files:**
- Modify: `app/(app)/settings/page.tsx`, `app/(app)/settings/actions.ts`, `components/settings/ScheduleItemRow.tsx`, `components/settings/RiskThresholdsForm.tsx`, `lib/i18n/messages/settings.ts`
- Create: `components/settings/OptionListEditor.tsx`, `app/(app)/settings/actions.test.ts`

**Interfaces:**
- Produces: `updateScheduleItem(id, formData)` with fields `name`, `anchor`, `offsetStartDays`, `offsetEndDays`, `isCritical`; `updateRiskThresholds(formData)` adds `waitingStartDays`; `updateOptionList(kind: "wires" | "appliances", values: string[])` (doctor only, trims, removes duplicates and empties, max 40 values of 40 characters); `applyDefaultOrthoSchedule()` replaces `applyStandardFogsiSchedule`.

- [ ] **Step 1: Write failing tests**: `updateOptionList` trims and de-duplicates, rejects 41 values, rejects staff; `updateScheduleItem` rejects end before start; thresholds reject lost <= at risk.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**; the schedule editor shows each item as "Retainer check, 6 months: 175 to 196 days after debond, critical".
- [ ] **Step 4: Run** tests and the cutover typecheck rule; screenshot `/settings` at 1440x900 and 390x844; fix what it shows.
- [ ] **Step 5: Commit** `feat(settings): orthodontic schedule, thresholds, wire and appliance lists`.

### Task 9: Remove the pregnancy remains

**Files:**
- Delete: `lib/pregnancy.ts`, `lib/pregnancy.test.ts`, `lib/pregnancyValidation.test.ts`, `lib/clinical.ts`, `lib/clinical.test.ts`, `lib/clinicalProtocols.ts`, `components/ClinicalPrintSummary.tsx`, `components/ClinicalUnavailable.tsx`, `components/TrimesterBreakdown.tsx` and any other file left importing them, the deprecated `generateSchedule` wrapper
- Create: `lib/pregnancyTerms.test.ts`
- Modify: i18n message files (remove unused pregnancy keys), `e2e/*.spec.ts` and `e2e/helpers/*` (orthodontic fixtures), `lib/deadRoutes.test.ts` if its lists change

- [ ] **Step 1: Write the guard test** `lib/pregnancyTerms.test.ts` in the style of `lib/brand.test.ts` (spawnSync git grep, no shell): `git grep -n -i -E "\b(lmp|edd|trimester|gestation|gravida|antenatal|postnatal|newborn|fogsi|rh_negative)\b" -- app components lib scripts e2e ':!lib/pregnancyTerms.test.ts' ':!lib/deadRoutes.test.ts'` must print nothing.
- [ ] **Step 2: Run.** Expected: FAIL, listing the remains.
- [ ] **Step 3: Remove** every hit; update e2e specs to orthodontic flows (sign in with demo, Today shows the five sections, register a minor with a guardian, log an adjustment with the next visit, see the case page).
- [ ] **Step 4: Run** the full check. Expected: PASS. Run `DEMO_MODE=1 npm run test:e2e` and report the result.
- [ ] **Step 5: Commit** `chore: remove the pregnancy core`.

### Task 10: Real-project check and design finish (orchestrator with the user)

- [ ] **Step 1:** With the dev server on the real project (not demo), sign up by email, create the clinic, register a minor with a guardian and an adult aligner patient, log a visit for each, and confirm Today and the case pages. The user signs in with Google themselves; confirm the session lands on Today.
- [ ] **Step 2:** Impeccable finish review over Today, the case page, the visit form, patients and settings at 1440x900 and 390x844 (fresh reviewer with the screenshots, DESIGN.md and craft-floor); apply one fix batch; verdict.
- [ ] **Step 3:** Update `DESIGN.md` with any new components (case summary, segmented controls, option-list editor) through the documenter, merge mode.
- [ ] **Step 4:** Full check; code review of the whole branch by a separate reviewer; open the PR.
