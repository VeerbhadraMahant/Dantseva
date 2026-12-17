# Multispecialty dental care implementation plan

**Goal** Support simultaneous treatments with separate visits, tooth selections and follow-ups under one patient.

**Architecture** Extend existing cases with specialty, treatment and FDI numbers. Keep patient identity, documents and contacts shared. Existing cases default to orthodontics. The approved design allows simultaneous cases because a single open case would block concurrent treatment by different departments.

**Tech stack** Next.js App Router, TypeScript, Supabase, local demo store, Vitest and Playwright.

## Global constraints

Preserve clinic isolation, existing records and the English, Hindi and Marathi interfaces. Use forward migrations. Keep changes local.

## Review focus

Check legacy orthodontic records, mixed dentition, two treatments on the same tooth, clinic availability changes during treatment and distinct follow-up dates on one patient.

## Tasks

- [x] Extend Supabase cases, demo records and snapshot worklists. Check per-case risk and visits with SQL and demo tests.
- [x] Add a translated catalog and interactive primary and permanent chart. Validate tooth numbers, specialty pairs and availability in patient actions. Test invalid combinations and a new concurrent case.
- [x] Connect new patient, case editor, visit workspace, history and reports to the selected case. Check case switching and closure in a browser.
- [x] Connect Today, calls and the patient directory to treatment rows. Verify each appointment opens its own case and patient identity stays unique.
- [x] Add doctor configuration and update the public dental clinic copy. Run lint, typecheck, unit tests, migration validation and a production build.
