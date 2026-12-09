---
version: 1
slug: "app-globals-css"
primary_target: "app/globals.css"
related_targets: ["components/AppShell.tsx"]
---

# Surface: Dantseva app (Operate)

Scope: every signed-in screen (Today, patients, patient case page, visit form, calls, documents, settings, OPD) plus shared primitives and the shell (rail, top bar, mobile nav, modals). Mode: Operate. Used equally on a front-desk desktop and on phones/tablets beside the chair (PRODUCT.md).

Job: the front desk works the Today list and logs contacts; the doctor logs visits and books the next one. Success: scanning who is due/overdue is instant, logging is faster than an Excel row.

Constraints: en/hi/mr parity, Devanagari must match Latin hierarchy; status (overdue/due/on track/info) keeps red/amber/green/blue with text labels; no shadows; reduced-motion respected; print styles untouched.

## Direction contract

THESIS: A flat, bright clinic instrument: Caldera's structure (flat surfaces, condensed display titles, pill controls, colour-contrast layering) recoloured to cyan, ice and white. It refuses the soft cream-and-plum dashboard with gradients, glass and dot texture that it replaces.

OWN-WORLD: Ice canvas #e4f2f7, white cards #ffffff, deep-sea ink #04222c, muted #3d5a66, lines #cfe3ea. Cyan #1ec8e8 is the single action colour, always with deep-sea text. Deep ocean #0b5f8a for at most one standout surface per screen (the Today hero). Aqua mist #c9f1f7 for tags and selected states. Teko (condensed, Latin + Devanagari) for page titles only; DM Sans 500 body with Noto Sans Devanagari 500. Pill buttons, pill single-line inputs, 24px cards, 40px page panels. No shadows, no gradients.

STORY: Staff open Today, see counts and the worklist at a glance, act on a row (call, WhatsApp, log), and move to the patient case page to log a visit and book the next one.

FIRST VIEWPORT: Today: a deep-ocean hero panel (40px radius) with the date and due/overdue counts in Teko at 48-64px, cyan primary action "Log contact" pill; below it white worklist cards on the ice canvas, status pills with labels. Mobile: hero shrinks to counts row, bottom nav stays.

FORM: Caldera structure, pinned by the user. seed: none (pinned) "redesign frontend using https://styles.refero.design/style/fe8cdcf9-c850-4d52-be07-5ad269bf9ebf ... colors: cyan/light blue and white"

Signature interaction and motion: buttons and rows press to scale(0.97) in 160ms with ease-out cubic-bezier(0.23,1,0.32,1); modals and toasts enter with @starting-style (opacity + scale 0.96, 200ms), exit faster (150ms); hover effects only under (hover: hover) and (pointer: fine); no page-load choreography; prefers-reduced-motion keeps opacity only.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
