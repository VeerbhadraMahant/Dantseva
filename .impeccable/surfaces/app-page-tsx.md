---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["components/auth/AuthShell.tsx"]
---

# Surface: Dantseva landing and sign-in (Persuade)

Scope: app/page.tsx (public landing), components/marketing, components/auth (AuthShell, sign-in, password reset). Mode: Persuade. Audience: the orthodontist and their staff deciding to use Dantseva; there are no customers, testimonials or metrics yet, so none may be invented (PRODUCT.md, Evidence on Hand).

Job: in seconds, a visitor understands Dantseva is the follow-up engine for an orthodontic practice (braces and aligners, kids and adults, never lose a patient) and signs in.

## Direction contract

THESIS: Caldera at full scale in cyan and white: architectural condensed type and a dot-matrix dental arch carry the page, instead of the stock hero-plus-three-feature-cards template.

OWN-WORLD: Ice canvas #e4f2f7, white panels, deep-sea ink #04222c, cyan #1ec8e8 actions with deep-sea text, one deep-ocean #0b5f8a field holding the signature image, aqua mist #c9f1f7 tags. Teko at 96-160px for the headline (Latin + Devanagari), DM Sans 500 body. 40px panels, pill buttons and tags, no shadows, no gradients.

STORY: The visitor reads what Dantseva does, sees the follow-up rhythm dramatized (every case has a next visit; overdue never hides), and signs in with Google.

FIRST VIEWPORT: Left: headline in Teko at architectural scale ("Every brace, every aligner, every next visit." or the en/hi/mr equivalent from the landing messages), one line of DM Sans, cyan "Sign in" pill. Right (stacks below on mobile): a deep-ocean 40px panel with a cyan halftone dot pattern forming an upper dental arch of 14 teeth, drawn as SVG dots, with small synthetic labels showing next-visit dates. Clearly synthetic, no real patient data.

FORM: Caldera structure, pinned by the user. seed: none (pinned) "redesign frontend using https://styles.refero.design/style/fe8cdcf9-c850-4d52-be07-5ad269bf9ebf ... colors: cyan/light blue and white"

Signature interaction and motion: the dot arch fills in tooth by tooth once on load (staggered 40ms, transform/opacity only, skipped under reduced motion); sections below reveal once on scroll; buttons press to scale(0.97).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
