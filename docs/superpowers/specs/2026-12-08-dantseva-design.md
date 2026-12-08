# Dantseva design

Date: 2026-12-08. Status: approved by the user on 2026-12-08.

## Intent

Dantseva is a sister product to Matruseva (MatruSetu), built for one orthodontist's practice in India. Matruseva keeps running for OB-GYN clinics. Dantseva does not replace it, and building Dantseva must not change Matruseva.

The orthodontist tracks patients mostly in Excel today. They treat with both braces and aligners, and see both kids and adults. Orthodontic cases are long: about 20 to 25 months of active treatment, then years of retention. Patients come every 4 to 8 weeks. When one stops coming, nobody notices until much later, and treatment stretches out.

Dantseva replaces the spreadsheet. Its two core jobs:

1. **Treatment plan tracking.** For every patient, the app shows where the case stands: its phase, its appliance, the wire or tray it has reached, and its start date.
2. **Recall tracking.** For every active patient, the app knows when the next visit is due. The Today screen shows who is due, who is overdue, and who has gone quiet, and reminders go out on WhatsApp.

This is Matruseva's follow-up engine pointed at orthodontics.

Research behind this design: `docs/research/2026-12-08-orthodontics.md`.

## Goals

- Every patient's case visible in one place: diagnosis summary, plan, appliance, phase, progress, visit history, photos and x-rays.
- A Today worklist the front desk works from every morning: due today, overdue, lost, retention checks due, aligner patients about to run out of trays.
- Each visit is quick to log and always books the next visit.
- Existing patients come in from the doctor's Excel sheet in one import, so the app is useful on day one.
- Fees per case: the agreed fee, every payment received, and the balance, so the doctor does not keep a spreadsheet open for money (user decision).
- WhatsApp reminders go to the patient, or to the parent when the patient is a child.
- English, Hindi and Marathi with the same coverage as Matruseva.
- The same security bar as Matruseva: clinic-scoped row-level security, atomic writes, idempotent offline submits, and audits passing in CI.

## Non-goals (v1)

- Changing Matruseva, or sharing code with it through a package or monorepo.
- Invoicing, GST, payment gateways and online payment. v1 records money the clinic has already received; it does not collect it.
- Planned instalment schedules with due dates (my call). v1 tracks the agreed fee, payments received and the balance.
- Ceph tracing, treatment simulation, or any image analysis.
- Online booking by patients and a calendar with time slots. The app tracks due dates, not a slot calendar, the same as Matruseva.
- Voice features carried over from Matruseva: dictation of vitals, the voice counsellor, the mother-facing listen page and consultation recording. The local AI plumbing can return later if there is a real orthodontic use for it.
- Multiple clinics or chains. The schema stays clinic-scoped like Matruseva, so it is not ruled out, but v1 is built and tested for one practice.
- Automatic WhatsApp sending (my call). Matruseva sends outbound messages as `wa.me` links that staff click, and only replies automatically to inbound messages. Dantseva does the same. Sending reminders automatically would need a Meta WhatsApp Business account with approved templates in three languages, a scheduler, a send log with retries, and recorded opt-in. That is a later project.
- Importing old visit history from Excel. The import brings in patients and their current case, not every past visit.

## Anti-goals

- A tool that needs more typing than the Excel sheet. If logging an adjustment visit takes longer than a spreadsheet row, the doctor will go back to Excel.
- Patients silently vanishing because no next visit was booked. Matruseva's engine only flags patients whose next visit date has passed. Dantseva must not let an active case exist without one.
- Real patient data in demo data, tests or seeds.

## Constraints

- **Same architecture as Matruseva (user decision):** Next.js 16 App Router, TypeScript, Tailwind v4, Supabase (Postgres, Auth, Storage, RLS), Serwist PWA, Vitest and Playwright, Vercel in region `bom1`.
- **Supabase only (user decision).** Firebase and Neon were considered and dropped. The user does not have a Supabase project yet, so one must be created, in the Mumbai region (`ap-south-1`) to match the Vercel region.
- The CI bar carries over: lint, typecheck, unit tests, `db:validate`, `npm audit --omit=dev --audit-level=high`, and a production build.
- Next.js 16 differs from older versions; read `node_modules/next/dist/docs/` before writing Next code, as Matruseva's `AGENTS.md` says.
- India's DPDP Act: the Rules phase in by about May 2027. Many patients are minors, and the Act requires verifiable parental consent for a child's data. v1 records who consented and when.

## Approaches

The user chose "same architecture as Matruseva". Three ways to get there were considered:

- **A. Copy Matruseva's code, then adapt it (chosen; my call within the user's direction).** Bring in Matruseva's tree at commit `b3b196a` as Dantseva's first real commit, without its git history. Then delete the pregnancy parts and rework the shared ones. This keeps every security fix, test and CI check Matruseva already earned, which is the main reason to choose it. The cost: some pregnancy-shaped code must be found and removed, and later fixes to shared parts have to be copied between the two repos by hand.
- **B. Fresh Next.js project, porting modules one at a time.** Cleaner, with nothing to strip out. But it is slower, and it is easy to drop a guard or a test without noticing. Matruseva's 28 migrations contain hard-won fixes (patient integrity, document identity guards, function grants) that a rewrite would have to rediscover.
- **C. Shared core package used by both apps.** It removes the double maintenance, but it means restructuring Matruseva, which the user wants left alone. Rejected.

For the database, migrations are not replayed one by one. Dantseva starts with a single fresh baseline migration that has the final shape of Matruseva's generic tables, functions and policies, plus the orthodontic tables. Matruseva's migration history is pregnancy-shaped at every step, and replaying it only to drop the pregnancy parts again adds noise.

## What carries over

From the module map of Matruseva:

- **As is:** auth (login, signup, onboarding, password reset, staff invite), the clinic and staff model, the app shell, navigation, command palette, offline queue and sync, the service worker, i18n infrastructure, documents (upload, storage, OCR, review, cleanup), the calls queue and contact log, `lib/supabase/*`, idempotency, paging, date-in-IST helpers, WhatsApp transport and webhook verification, tooling (`scripts/`, CI, ESLint, Vitest, Playwright config, `proxy.ts`, `next.config.ts`).
- **Adapted:** patients, visits, schedule templates and care events, the follow-up risk view and its TypeScript mirror (`lib/risk.ts`, `lib/schedule.ts`, `lib/snapshot.ts`), the Today view model, the patient page, the visit form, the print report, settings (schedule editor, risk thresholds), the WhatsApp bot menu, the demo seed, message templates and all user-facing copy.
- **Dropped:** everything about pregnancy, postnatal care, newborns, nutrition, obstetric questionnaires, lab-value extraction, voice vitals, the voice counsellor, the listen page and consultation recording, along with their tests, docs and e2e specs.
- **Renamed:** all Matruseva, MatruSetu and matrusetu strings (about 70 files), env names such as `MATRUSETU_DEMO_STORE_PATH`, the PWA manifest, email templates, logos and marketing screenshots.

## Orthodontic model

### Patients

Keep Matruseva's patient identity fields: name, phone, normalised phone digits, clinic patient number, status, person link. Pregnancy fields go. Add:

- date of birth and sex. Age decides whether the patient is a minor.
- guardian name, relation and phone. Required when the patient is under 18. Matruseva's ASHA contact fields become this.
- referred by (free text, optional)
- consent: who gave it (patient or guardian), when, and for what (treatment, records and photos, WhatsApp messages).

Phones (my calls):

- `phone` is the patient's own number and is optional for children. `guardian_phone` is separate.
- The contact number is derived: the guardian's phone while the patient is under 18, otherwise the patient's own, falling back to the guardian's. WhatsApp links, call actions and the bot all use it.
- Siblings often share a parent's number, so a phone number does not identify one patient. Duplicate matching (import and the person link) uses name plus date of birth plus contact number, not phone alone.

Consent (my calls):

- Any signed-in staff member can record consent. A scanned consent form can be attached as a document of type `consent_form`.
- Photo and x-ray upload is blocked until records-and-photos consent is recorded.
- Missing WhatsApp consent does not block sending, because staff send each message by hand, but the patient page and Today rows show "consent not recorded".
- When a patient turns 18, the patient page asks staff to record the patient's own consent. The contact number switches by the rule above without anyone acting.
- v1 keeps a consent log (who, when, what, recorded by), not a verifiable digital consent flow. The DPDP Rules apply from about May 2027, so stronger verification can follow before then.

### Cases

A new table. A patient can have more than one case over the years: a growing child may have an early phase 1 and a later phase 2, and an adult may need retreatment. One open case per patient at a time, enforced by a partial unique index. "Open" means any phase except `completed` and `discontinued`, so a case in retention is open. Starting a phase 2 or a retreatment means completing the retention case first (my call).

A case holds:

- **Diagnosis summary:** Angle class (I, II div 1, II div 2, III), overjet and overbite in mm, and a short problem list (crowding, crossbite, open bite, deep bite, spacing and similar) as checkboxes plus free text. Teeth are referred to in FDI numbering.
- **Plan:** appliance type (metal braces, ceramic braces, self-ligating, lingual, clear aligners, functional or removable appliance, expander), aligner brand and total trays where relevant, extractions planned (FDI tooth list), estimated duration in months, and free-text plan notes.
- **Dates:** consultation, start (bonding or first aligners), debond, and closed.
- **Phase:** `consultation`, `records`, `awaiting_start`, `active`, `retention`, `completed`, `discontinued`.
- **Recall interval:** the default weeks between visits, prefilled by appliance (6 for braces, 8 for aligners) and editable.
- **Aligner tray change interval:** days per tray, default 14 and editable (my call; research gives 7 to 14).
- **Retention plan:** upper and lower retainer type (fixed bonded, clear, Hawley) and wear instructions.
- **Discontinued reason:** free text when a case is closed early.

### Visits

Matruseva's visits table, attached to a case, with the pregnancy vitals replaced by:

- visit type: consultation, records, bonding or aligner start, adjustment, aligner check, emergency or repair, debond, retainer check
- upper wire and lower wire (pick from a list the doctor can extend, free text allowed)
- elastics (free text, such as "Class II 3/16 medium, both sides")
- brackets rebonded (FDI teeth)
- aligner tray reached, for example 14 of 30
- oral hygiene and compliance, each rated good, fair or poor
- notes
- **next visit date: required whenever the case is in `active`, `records` or `awaiting_start`.** It is prefilled from the case's recall interval. This closes the gap where a patient without a booked visit never shows as overdue. In `retention`, the scheduled retention checks drive follow-up instead, so the field is optional there (my call).

The `client_request_id` idempotency key stays, so offline submits cannot double-log.

### Scheduled items

Matruseva's schedule templates and care events carry over for orthodontic milestones that follow from a fixed date rather than from the rolling visit rhythm:

- retention checks at 1, 3, 6, 12 and 24 months after debond (default template; the doctor can edit it, since the research could not confirm a standard schedule). After the last check, staff mark the case completed (my call).
- progress records (photos and an OPG) around mid-treatment
- final records at debond

The anchor date changes from LMP to the case start date or the debond date, depending on the item. The `rh_negative` style conditions are removed.

### Follow-up status

The rules stay the same shape as Matruseva's `patient_followup_risk` view and `lib/risk.ts`:

- Closed cases (completed or discontinued) count as on track.
- **Lost:** the next visit date is more than the clinic's lost threshold in the past.
- **At risk:** the next visit date is more than the at-risk threshold in the past, or a critical scheduled item (such as a retention check) is overdue, or the last two contacts were no answer or wrong number.
- Otherwise on track.

Default thresholds change from 7 and 21 days to 7 and 30 days, because orthodontic visits are spaced weeks apart. Both stay editable in settings, and so does the 30-day threshold for "cases waiting to start" below (my call).

### Today worklist

Sections, in order:

1. Due today
2. Overdue: at risk, then lost, oldest first
3. Retention checks due
4. Aligners running out: the estimated current tray is the tray reached at the last visit plus the days since then divided by the tray change interval. The case is flagged when the patient will reach the last tray in hand before the next visit date. Trays are not updated between visits; the estimate is enough for a warning (my call).
5. Cases waiting to start: consultation or records done, not yet started for more than 30 days

Every row links to the patient and offers WhatsApp and call actions that log to the contact log, as in Matruseva.

### Fees and payments

The user decided v1 tracks fees. Orthodontic fees run from about Rs 25k to 4 lakh and are usually paid over the course of treatment.

- **On the case:** the agreed total fee, and an optional note on the payment arrangement (such as "Rs 10k down, Rs 3k per visit").
- **Payments table:** case, amount, date received, mode (cash, UPI, card, bank transfer, cheque), reference number, note, recorded by, and a `client_request_id` so an offline submit cannot record a payment twice. Store money as an integer number of paise to avoid rounding errors (my call).
- **Balance** is the agreed fee minus the sum of payments, computed in a security-invoker view rather than stored.
- **Where it shows:** the case page has a payments section with the balance. A payment can be recorded on its own or from the visit form, since most clinics collect at the visit. Today rows show the balance next to a patient who is due, so the front desk can mention it. The patient list can filter to cases with a balance.
- **Receipt:** a printable receipt for each payment, built like Matruseva's print report, with the clinic's details.
- **Who can do what:** staff and doctor can record payments, because the front desk usually collects. Only the doctor can edit or delete a payment, following Matruseva's rule that deletes are doctor-only. Edits and deletes are logged with who and when.
- **Excel import:** the total fee and the amount paid so far can be mapped. The amount paid becomes one opening payment marked "brought forward from Excel".

### Photos and records

Documents carry over, with orthodontic document types: intraoral photo, extraoral photo, OPG, lateral ceph, CBCT, model scan, consent form, other. Each document can be tagged with a stage (pre-treatment, progress, final, retention). The case page shows photos grouped by stage, so before and after can be compared. OCR stays available for scanned paper records.

### Excel import

The doctor uploads `.xlsx` or `.csv`. The app shows the columns, the doctor maps each one to a Dantseva field or skips it, previews the first rows with any problems flagged (bad dates, missing phone, duplicate patient), and imports.

Mappable fields (my call): patient name, date of birth or age, sex, phone, guardian name and phone, clinic patient number, appliance type, phase, start date, debond date, last visit date, next visit date, wire or tray reached, total trays, and notes. Each row creates a patient and one case:

- When the sheet has a phase column, values map to Dantseva phases in the mapping step.
- When it has none: a row with a debond date becomes `retention`; a row with a start date becomes `active`; any other row becomes `consultation`.
- Finished patients are imported as `completed`, so they stay searchable but are not followed up.
- An open case with no next visit date gets one default date that the doctor picks in the import screen, so no one starts out invisible.
- The last visit date, wire and tray reached become one summary visit, so the case page and the aligner rule have a starting point.
- Imported patients start with consent "not recorded", which blocks photo upload until staff record it.

The import runs in one transaction per batch through a database function, in the style of `create_patient_with_schedule`. Re-running the same file must not duplicate patients: match on name plus date of birth plus contact number.

The actual column headings in the doctor's sheet are not known yet. The mapping step lets the import work whatever they are.

### WhatsApp

This works as it does in Matruseva. Staff send messages by clicking a WhatsApp link that opens a prefilled message, and the webhook only answers messages patients send in. Messages go to the contact number. Message templates cover a visit reminder, a missed visit, a retention check due, and an aligner tray reminder.

The bot menu offers numbered choices: confirm the visit, ask to reschedule, report a broken bracket or poking wire, and report a lost aligner or retainer. Matruseva's rule stays: only numbered choices may write records. Reports of a broken bracket or a lost aligner land in the calls queue.

When the sender's number matches more than one patient (siblings on a parent's phone), the bot writes nothing. It sends the message to the calls queue for staff to sort out (my call).

### Settings

Carry over clinic details, staff, message templates and risk thresholds. Adapt the schedule editor to the orthodontic templates. Add editable lists for wires and appliance types.

Roles stay as in Matruseva: doctor and staff (my call). Staff can do everything except deletes and template edits, the same split Matruseva's RLS uses.

### Other calls

- OCR keeps Matruseva's in-browser Tesseract path. The local Ollama OCR only works on a machine running it, not on Vercel.
- Hindi and Marathi orthodontic terms need a review by a native speaker who knows the clinic's usage before launch.

## Left to the builder

- Exact table and column names, enum spellings and index choices, following Matruseva's conventions (`private` schema helpers with `search_path = ''`, forced RLS, `clinic_id` filled by trigger, security-invoker views).
- Which Excel parsing library to use. It must pass `npm audit --audit-level=high`; the npm `xlsx` package is known to fail audits.
- Layout of the case page and the visit form within Matruseva's existing component patterns.
- The order of build steps and how to split them into pull requests.
- Synthetic demo data: about 40 orthodontic patients spread across phases and follow-up states, with no real data.

## Open for the user

- **The Excel sheet's column headings,** or one row of made-up values. The mapping step means the import works without them, but they would tune the import and the visit form to what the doctor actually records.
