# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **The orthodontist**: one doctor running a private practice in India. Reviews each case, logs wires, elastics and aligner trays at adjustment visits, decides phases, and records fees.
- **Front-desk staff**: work the Today list every morning, call or WhatsApp patients who are due or overdue, book next visits, record payments.
- **Patients and parents** never log in. They meet Dantseva only through WhatsApp messages and printed receipts or summaries. Many patients are children, so most messages reach a parent.

Used equally on a front-desk desktop or laptop and on phones or tablets in the operatory (confirmed). Both must be first-class.

## Product Purpose

Dantseva replaces the orthodontist's Excel sheet. It tracks braces and aligner cases for kids and adults, makes sure every active case has a booked next visit, flags overdue and lost patients on a Today worklist, tracks the agreed fee, payments and balance per case, and helps staff send WhatsApp reminders in English, Hindi and Marathi (confirmed).

Success: no active patient silently drops out of treatment, logging a visit is faster than adding a spreadsheet row, and the doctor stops keeping Excel open for anything.

## Positioning

A follow-up engine for orthodontics, not general dental practice software. Cases run 20 to 25 months of active treatment and then years of retention, with visits every 4 to 8 weeks. Dantseva is built around that rhythm and around catching the patients who drift out of it. It is a sister product to Matruseva (MatruSetu), the same team's follow-up app for OB-GYN clinics, and shares its architecture.

## Operating Context

- A single orthodontic practice, a doctor plus front-desk staff (roles: doctor, staff).
- Daily ritual: the front desk opens Today, works the due, overdue, retention-check and aligner-running-out lists, and logs each call or WhatsApp contact.
- Adjustment visits are short; the visit form is filled during or right after the appointment, often on a phone or tablet beside the chair.
- Existing patients arrive from the doctor's Excel sheet through a one-time import.
- Records include intraoral and extraoral photos, OPG, lateral ceph, CBCT and model scans, grouped by stage (pre-treatment, progress, final, retention).
- Clinics have patchy connectivity; visit and contact logging queue offline and sync later.

## Capabilities and Constraints

- Next.js 16 App Router, TypeScript, Tailwind v4, Supabase (Postgres, Auth, Storage, RLS), Serwist PWA, deployed on Vercel in Mumbai (`bom1`).
- Languages: English, Hindi, Marathi, kept in parity. Hindi and Marathi use Devanagari script.
- Teeth are numbered in FDI notation. Money is in Indian rupees.
- WhatsApp messages are sent by staff clicking a prefilled link; no automatic sending in v1.
- Approved spec: `docs/superpowers/specs/2026-12-08-dantseva-design.md`. Research: `docs/research/2026-12-08-orthodontics.md`.
- Undecided: the real logo (a placeholder "D" mark is in use); the doctor's Excel column headings.

## Brand Commitments

- Name: **Dantseva** ("dant" is tooth, "seva" is care).
- Visual direction the user set for the redesign (binding): structurally modelled on the Refero "Caldera" style (flat, no shadows, heavy condensed display headings, medium-weight sans body, large rounded cards, pill buttons), recoloured to **cyan / light blue and white**. Take the structure only, never Caldera's name, logo or artwork.

## Evidence on Hand

- No real patient data, testimonials, customer names, clinic photos or metrics exist. Demo and seed data are synthetic and must stay that way. Do not invent clinics, doctors, reviews or statistics.

## Product Principles

1. Never let a patient vanish: every open case shows when it is next due, and overdue is impossible to miss.
2. Faster than the spreadsheet: the common action (log a visit, book the next one) takes fewer steps than an Excel row.
3. The front desk works from one list: Today is the start of every day.
4. Parents are the audience for children's messages, and consent is recorded before photos.
5. Same calm, trustworthy clinic tool in all three languages.

## Accessibility & Inclusion

- Hindi and Marathi must render in a proper Devanagari face with the same hierarchy as English, never a fallback system font that breaks the look.
- Readable on small phone screens in a bright clinic; touch targets sized for use beside the chair.
