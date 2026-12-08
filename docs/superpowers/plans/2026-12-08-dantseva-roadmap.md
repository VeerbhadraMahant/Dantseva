# Dantseva build roadmap

Spec: `docs/superpowers/specs/2026-12-08-dantseva-design.md` (approved 2026-12-08).

The spec covers five parts that can each ship and be tested on their own. Each part gets its own detailed plan, written when the previous one has landed, so it is planned against the code as it actually is.

| # | Plan | Delivers | Depends on |
|---|------|----------|------------|
| 1 | Foundation (`2026-12-08-dantseva-foundation.md`) | Matruseva's code in this repo, renamed to Dantseva, with new Supabase key names and every pregnancy feature outside the follow-up core removed. Green CI. Runs against the demo store; not yet on the real Supabase project. | none |
| 2 | Orthodontic core | One fresh baseline migration (generic tables plus patients with guardian and consent fields, cases, orthodontic visits, schedule templates and care events, follow-up risk view with 7 and 30 day defaults). Applied to the new Supabase project; types regenerated. Rebuilds the pregnancy core for orthodontics: patient form, case page, visit form with required next visit, retention schedule, Today sections 1 to 5, calls, settings schedule editor, demo data and seed. Email and Google sign-in checked against the real project. | 1 |
| 3 | Fees | Agreed fee on the case, payments table (paise, idempotent), balance view, payments on the case page and from the visit form, balance on Today rows, balance filter, printable receipt, doctor-only edit and delete with an audit log. | 2 |
| 4 | Excel import | `.xlsx` and `.csv` upload, column mapping, preview with problems flagged, phase inference, batch import through a database function, duplicate match on name plus date of birth plus contact number, opening payment brought forward. | 2, 3 |
| 5 | WhatsApp, photos and consent | Contact number rule, orthodontic message templates and bot menu, sibling-safe bot writes, consent log and photo-upload gate, document types and stage tags, photos grouped by stage, turning-18 prompt, Hindi and Marathi copy pass, full landing page. | 2 |

Before Plan 2 can run, the user must provide:

- `SUPABASE_SECRET_KEY` in `.env` (the project's `sb_secret_` key). `.env` currently has the URL, the publishable key and a personal access token, but no secret key.
- Confirmation that Google is enabled under Supabase Authentication > Providers with the client ID and secret, and that the redirect URLs include the local and deployed sites.
