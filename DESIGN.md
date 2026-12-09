---
name: Dantseva
description: A flat, bright clinic instrument in cyan, ice and white for orthodontic follow-up.
colors:
  cyan-action: "#1ec8e8"
  cyan-action-hover: "#12b3d3"
  deep-ocean: "#0b5f8a"
  deep-ocean-hover: "#084a6c"
  aqua-mist: "#c9f1f7"
  ice-canvas: "#e4f2f7"
  card-white: "#ffffff"
  deep-sea-ink: "#04222c"
  muted-ink: "#3d5a66"
  hairline: "#cfe3ea"
  control-border: "#5f8796"
  surface-1: "#f3f9fb"
  surface-2: "#e9f4f8"
  surface-3: "#dcedf3"
  surface-4: "#cbe3ec"
  status-overdue: "#9e211b"
  status-overdue-soft: "#f9e1de"
  status-due: "#874900"
  status-due-soft: "#fae8cc"
  status-on-track: "#2a644a"
  status-on-track-soft: "#dfeee5"
  status-info: "#30528a"
  status-info-soft: "#e1e8f5"
  overdue-dot-on-ocean: "#ff8a80"
  risk-dot-on-ocean: "#ffc266"
  chart-ocean: "#0b5f8a"
  chart-amber: "#b8752a"
typography:
  display:
    fontFamily: "Teko, Noto Sans Devanagari Variable, Nirmala UI, Mangal, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(60px, 8.3vw, 124px)"
    fontWeight: 600
    lineHeight: 0.95
    letterSpacing: "0.02em"
  page-title:
    fontFamily: "Teko, Noto Sans Devanagari Variable, Nirmala UI, Mangal, ui-sans-serif, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.02em"
  hero-figure:
    fontFamily: "Teko, Noto Sans Devanagari Variable, Nirmala UI, Mangal, ui-sans-serif, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 600
    lineHeight: 1
  title:
    fontFamily: "DM Sans Variable, Noto Sans Devanagari Variable, Nirmala UI, Mangal, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.015em"
  body:
    fontFamily: "DM Sans Variable, Noto Sans Devanagari Variable, Nirmala UI, Mangal, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "DM Sans Variable, Noto Sans Devanagari Variable, Nirmala UI, Mangal, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.5
  code:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
rounded:
  pill: "999px"
  card: "24px"
  panel: "40px"
  textarea: "20px"
  skeleton: "8px"
spacing:
  xs: "8px"
  sm: "14px"
  md: "16px"
  lg: "24px"
  page-x-mobile: "16px"
  page-x-desktop: "32px"
  touch-target: "44px"
components:
  button-primary:
    backgroundColor: "{colors.cyan-action}"
    textColor: "{colors.deep-sea-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.cyan-action-hover}"
  button-secondary:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.deep-sea-ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.aqua-mist}"
    textColor: "{colors.deep-sea-ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "44px"
  input:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.deep-sea-ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.card}"
  panel-ocean:
    backgroundColor: "{colors.deep-ocean}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.panel}"
    padding: "32px"
  tag-overdue:
    backgroundColor: "{colors.status-overdue-soft}"
    textColor: "{colors.status-overdue}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  nav-item-active:
    backgroundColor: "{colors.aqua-mist}"
    textColor: "{colors.deep-sea-ink}"
    rounded: "{rounded.pill}"
    height: "48px"
---

# Design System: Dantseva

## Overview

**Creative North Star: "The Bright Clinic Instrument"**

Dantseva is a flat, bright working tool for an orthodontic practice. Depth comes only from layering colour: white cards on an ice canvas, one deep-ocean panel as the single standout. Type is condensed and architectural for titles, plain and medium-weight for everything a person has to read quickly. Every control is a pill; every container is a large soft rectangle.

The structure comes from the Refero "Caldera" style (flat surfaces, condensed display type, pill controls, layering by colour), recoloured by the user to cyan, light blue and white. Only the structure is taken; its name, logo and artwork are not. The look replaces the earlier "Plum & Cream" app, and refuses its gradients, glass, dot texture and soft shadows.

The product is used equally on a front-desk desktop and on a phone or tablet beside the chair, in English, Hindi and Marathi at the same visual weight. Status is always readable without colour.

**Key Characteristics:**
- Flat: no shadows, no gradients, no texture, no blur.
- One action colour (cyan) always carrying deep-sea ink text, never white.
- At most one deep-ocean surface per screen.
- Pill controls, 24px cards, 40px panels.
- Teko for page titles and the landing display headline only.
- Devanagari given taller leading and no negative tracking.

## Colors

A cold, clean palette: cyan for action, ocean for emphasis, ice and white for ground, deep-sea ink for text.

### Primary
- **Action Cyan** (#1ec8e8): the only action colour: primary buttons and the landing CTA. Text on it is always Deep-Sea Ink (#04222c). White on cyan fails contrast. Hover is #12b3d3.
- **Deep Ocean** (#0b5f8a): one standout surface per screen (the Today hero, the auth side panel, the landing arch panel). Also link text, focus ring and input focus border on light surfaces (7.0:1 on white). White text on it is 7.0:1. Pressed or hover variant #084a6c.

### Secondary
- **Aqua Mist** (#c9f1f7): tags, count badges, selected chips, the active nav item, avatar discs, text selection. Ink text on it only.

### Neutral
- **Ice Canvas** (#e4f2f7): the page background, and the browser theme colour.
- **Card White** (#ffffff): cards, panels, inputs, secondary buttons.
- **Deep-Sea Ink** (#04222c): all primary text (16.5:1 on white).
- **Muted Ink** (#3d5a66): secondary text (7.4:1 on white).
- **Hairline** (#cfe3ea): card and divider borders.
- **Control Border** (#5f8796): boundaries of form controls (3.9:1 on white).
- **Surface ladder** (#f3f9fb, #e9f4f8, #dcedf3, #cbe3ec): ascending tonal layers for table headers, skeletons, wells. Muted text stays above 5.5:1 on each.

### Status
Red, amber, green and blue pairs, each a text colour on a soft fill, always shown with a dot and a text label: Overdue (#9e211b on #f9e1de), Due or at risk (#874900 on #fae8cc), On track (#2a644a on #dfeee5), Info (#30528a on #e1e8f5). On the ocean hero the dots use lighter values: #ff8a80 (overdue) and #ffc266 (at risk).

Charts use two series, ocean (#0b5f8a) and amber (#b8752a), distinct in hue and lightness for colour-blind readers.

### Named Rules
**The One Action Colour Rule.** Cyan means "do this". Every primary action is cyan with ink text; nothing else is cyan except decorative dots on the ocean panel.
**The One Ocean Rule.** At most one deep-ocean surface per screen. Two competing standouts make neither one stand out.
**The Status Is Never Colour Alone Rule.** Overdue, due, on-track and info always carry a text label and a dot.

## Typography

**Display Font:** Teko (500 and 600, Latin and Devanagari), falling back to Noto Sans Devanagari Variable, Nirmala UI, Mangal.
**Body Font:** DM Sans Variable with Noto Sans Devanagari Variable, Nirmala UI, Mangal.
**Mono:** IBM Plex Mono, for codes only. Figures use the body face with tabular numerals (`.num`).

**Character:** a condensed, poster-like title face against a calm, medium-weight sans. All fonts are self-hosted through @fontsource.

### Hierarchy
- **Display** (Teko 600, clamp(60px, 8.3vw, 124px) Latin, clamp(48px, 7.5vw, 104px) Devanagari, line-height 0.95 Latin and 1.2 Devanagari): the landing headline only.
- **Page title** (Teko 600, 40px mobile and 44px desktop, line-height 1, tracking 0.02em): the one h1 of each app page.
- **Hero figure** (Teko 600, 48px; 32px for sub-stats): the counts inside the ocean hero. The wordmark (34px) and the auth title (40px) are also Teko.
- **Title** (DM Sans 600, 15px, tracking -0.015em): panel and section headings (h2 to h4).
- **Body** (DM Sans 500, 14px, line-height 1.5): all running text; secondary text 13px in Muted Ink.
- **Label** (DM Sans 600 or 500, 12 to 13px, no uppercase, no letter-spacing): field labels, tags, table headers.

### Named Rules
**The Teko Is For Titles Rule.** Teko appears only on page h1 titles in the app and the display headline on the landing, with the wordmark, auth titles and hero counts as the shipped exceptions. Never for body, labels, buttons or section headings.
**The Devanagari Room Rule.** In Hindi and Marathi: body line-height 1.65, h2 to h4 1.5, Teko h1 1.2 with a little top padding, any `leading-*` utility forced to 1.6, and letter-spacing 0 everywhere. Matras clip under tight leading and negative tracking collides conjuncts. Devanagari titles use the same Teko face and hierarchy as Latin, not a smaller or lighter fallback.

## Layout

Content sits in a centred column of max 72rem (6xl) with 16px side padding on mobile and 32px on desktop; page body uses 20px vertical rhythm between blocks. The desktop app has a fixed left sidebar (16rem, collapsible to 4rem) with a top bar; below 768px it becomes a top bar plus a bottom tab bar that respects the safe-area inset. The landing is a two-column grid (1.55fr headline, 1fr arch panel) that stacks on mobile, then a white band, then a footer, in a 1440px maximum width. Sign-in is a 38% ocean side panel (hidden below 768px) beside a centred white panel, 16px apart.

Every interactive target is at least 44px tall (48px on nav and auth). Spacing is a plain 8, 14, 16, 24 rhythm.

## Elevation & Depth

Flat. There are no shadows, gradients, blur or texture anywhere in the UI. Depth is conveyed only by colour layering: white card on ice canvas, surface ladder tints for wells, and one deep-ocean panel as the heaviest layer. Borders are 1px Hairline.

The one near-exception is the input focus state, a 3px Aqua Mist ring that reads as a colour halo, not a shadow. Print pages (clinical A4 report) are separate, white and flat.

### Named Rules
**The No Shadow Rule.** Never add `box-shadow`, `drop-shadow`, gradients or backdrop blur to make something lift. Change the surface colour instead.

## Shapes

Pill everything small: buttons, inputs, selects, chips, tags, nav items, avatars (999px). Multi-line textareas are 20px. Cards are 24px. Page-level panels (the ocean hero, auth panels, landing panels) are 40px. Skeleton bars are 8 to 10px. Borders are hairlines; strong control borders (#5f8796) only on form fields and secondary hover.

## Components

### Buttons
- **Shape:** full pill (999px), minimum 44px tall.
- **Primary:** Action Cyan fill, Deep-Sea Ink 14px semibold text, 20px horizontal padding. Hover darkens to #12b3d3, only under (hover: hover) and (pointer: fine).
- **Secondary:** white fill, Hairline border, ink text; hover moves the border to Control Border.
- **Press:** scale(0.97) over 160ms with the ease-out curve; none under reduced motion.
- **Focus:** see the focus rule below.

### Chips and Tags
- **Filter chip:** 44px pill; selected is Aqua Mist with ink text and semibold; unselected is white with Hairline border. Count badge inside is a mist or white pill.
- **Status tag:** 12px medium pill, soft fill, status-colour text, a 6px dot, and always a text label.

### Cards / Containers
- 24px radius, white, 1px Hairline border, no shadow. Panels have a 48px title row with a 15px semibold heading and an optional mist count badge. Tables use a surface-1 sticky header.

### Inputs / Fields
- **Style:** 44px pill (48px on auth), white, 1px Control Border, 15px text. Textarea 20px radius.
- **Focus:** border becomes Deep Ocean with a 3px Aqua Mist halo; the global outline is suppressed here.
- **Labels:** 13px, above the field, Muted Ink.

### Navigation
- Sidebar and bottom bar are white with a Hairline edge. Items are 48px pills; the active one is Aqua Mist with semibold ink text. The mobile bottom bar marks the active tab with a mist pill behind the icon. Overlay scrim is ink at 40%. Drawer slides in 200ms.

### Ocean Hero (signature)
The Today hero: a 40px Deep Ocean panel, white text, a Teko count at 48px beside a 16px semibold title, a divider at 20% white, sub-stat rows with a status dot and Teko figure, and one cyan primary pill. It is the screen's single ocean surface.

### Dot Arch (signature, landing and auth)
A cyan halftone dental arch of 14 teeth as SVG dots on the ocean panel, with a few small synthetic next-visit labels (one in overdue red tint). Teeth fill in once, staggered 40ms, 320ms each, translateY 8px to 0 with opacity. Skipped under reduced motion. Synthetic data only.

### Motion
- **Curves:** ease-out `cubic-bezier(0.23, 1, 0.32, 1)`; ease-in-out `cubic-bezier(0.77, 0, 0.175, 1)`.
- **Durations:** press 160ms; colour and border 150ms; entrance (`pc-rise`, `ds-pop`, `ds-toast`) 200ms; sidebar width and drawer 200ms; dot arch 320ms; skeleton pulse 1.2 to 1.4s.
- **Entrances:** `pc-rise` rises 6px with opacity; `ds-pop` enters from opacity 0 and scale 0.96 for dialogs and menus; `ds-toast` rises from the bottom edge. Exits are immediate, which reads faster than the entry.
- **Hover:** only inside `(hover: hover) and (pointer: fine)`.
- **Reduced motion:** all transition and animation durations collapse to 0.01ms, press scale is off, entrances keep opacity only.

### Focus Ring
A 2px solid outline with 2px offset. On light surfaces the colour is Deep Ocean (7.0:1 on white; cyan fails 3:1 as a ring). Inside any `.on-ocean` container the ring switches to Aqua Mist (6.7:1 on ocean). Every new ocean surface must carry the `on-ocean` class.

## Do's and Don'ts

### Do:
- **Do** use Action Cyan (#1ec8e8) with Deep-Sea Ink (#04222c) text for every primary action.
- **Do** keep to at most one Deep Ocean (#0b5f8a) surface per screen and add `on-ocean` to it.
- **Do** make status readable without colour: dot plus label, red/amber/green/blue.
- **Do** use pills (999px) for controls, 24px for cards and 40px for page panels.
- **Do** layer by colour: white on ice canvas, surface ladder tints, ocean as the top layer.
- **Do** give Hindi and Marathi the Devanagari rules: taller leading, zero tracking, the same Teko title hierarchy.
- **Do** keep hover effects inside `(hover: hover) and (pointer: fine)` and honour reduced motion.
- **Do** use Teko only for the page h1 in the app and the display headline on the landing.

### Don't:
- **Don't** add shadows, gradients, glass, blur or dot texture to surfaces.
- **Don't** put white text on cyan, or use cyan as a text or ring colour on light surfaces.
- **Don't** add eyebrow labels, kickers, uppercase letter-spaced captions or section numbers.
- **Don't** use Teko for body copy, buttons, labels or section headings.
- **Don't** use a second ocean surface or a second action colour on one screen.
- **Don't** use status colour as the only signal.
- **Don't** invent clinics, doctors, testimonials or statistics; all demo data stays synthetic.

### Known drift (recorded, not canonised)
Several legacy components still carry small uppercase letter-spaced labels (`OnePagePatientReport.tsx`, about 20 uses), non-pill `rounded-xl` and `rounded-lg` corners (sidebar buttons, `PatientTable.tsx` search), and the dark `--color-rail` tokens (used only by `SplitScreenVisitWorkspace.tsx`). These predate the redesign and are not part of the system; new screens must not copy them.
