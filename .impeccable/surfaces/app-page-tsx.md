---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["components/auth/AuthShell.tsx","app/(auth)/login/page.tsx"]
---

# Surface: Dantseva landing and auth (Persuade)

Scope: app/page.tsx (public landing), components/landing, app/(auth) pages (login, signup, forgot-password, reset-password, onboarding) and components/auth. Mode: Persuade. Audience: the orthodontist and their front-desk staff deciding to use Dantseva and signing in. There are no customers, testimonials, photos or metrics; none may be invented (PRODUCT.md, Evidence on Hand). Every patient, date and figure shown is synthetic demonstration data.

Job: in seconds, a visitor understands that Dantseva is the recall list for an orthodontic practice (braces and aligners, children and adults, nobody silently drops out), sees the product at work, and signs in or creates the clinic account.

## Direction contract

THESIS: The product is the hero. The page opens on the Today worklist the front desk works from at 9 a.m., drawn as live HTML at true size, and refuses the stock hero-plus-three-feature-cards template and the decorative illustration that the previous landing leaned on.

OWN-WORLD: Ice canvas #e4f2f7, white cards, deep-sea ink #04222c, cyan #1ec8e8 actions with deep-sea text, one deep-ocean #0b5f8a field per screen holding the product frame, aqua mist #c9f1f7 tags, status as dot plus label (red, amber, green, blue). Teko for the h1 and the close headline only, DM Sans 500 everywhere else. 40px panels, 24px cards, pill controls, no shadows, gradients, glass or eyebrow labels.

STORY: The visitor sees tomorrow morning's list (who is due, who is overdue, retention checks, aligners running out, cases waiting to start), then how a visit is logged in seconds with the next visit booked, how one case runs from consultation to the last retainer check, how reminders reach the parent in English, Hindi or Marathi, and what else comes with it (fees and balance, Excel import, works on a phone and offline). They sign in, or create the clinic account.

FIRST VIEWPORT: Desktop, two columns at about 5:7. Left: the h1 "Every brace, every aligner, every next visit." in Teko at 88 to 120px, one DM Sans line naming the category and the buyer, cyan "Sign in" pill and white "Create your clinic account" pill. Right: the deep-ocean 40px panel holding a white Today app frame (date header, five sections with counts, three to four synthetic rows each with a status dot plus label and WhatsApp and call buttons), whole and readable, not cropped. Mobile: headline, line, both pills, then the ocean panel with the first two Today sections. The primary action (Sign in) sits inside the first viewport at every width.

FORM: Structure "The morning list", position 1 on the ordered list, dealt as the second card of the round and locked by the user. seed: fc8eb170dba1929f

Signature interaction and motion: on load the hero enters once (text then panel, transform and opacity, 60ms stagger, cubic-bezier(0.23,1,0.32,1)); the Today rows settle in one by one at 40ms. The one dealt moment is the case timeline in its own section, drawing its line from consultation to the 24-month retainer check once when it enters view. Buttons press to scale(0.97); linked cards lift 2px on hover; nothing else moves on scroll. Everything rests under reduced motion with nothing hidden.

Auth pages: same world. Split layout: the form in a white 24px card on the ice canvas, and one deep-ocean panel holding a compact live Today summary (the same synthetic component as the landing, smaller). On phones the ocean panel collapses to a slim band with the wordmark, so the form is first.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
