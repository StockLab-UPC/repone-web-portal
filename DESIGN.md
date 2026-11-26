---
name: Repone
description: The business as a guide map. Flat land on cream water, one grotesk, capsule controls.
colors:
  water: "#f5f1e4"
  water-deep: "#ebe5d2"
  paper: "#fffdf6"
  ink: "#2c2e2a"
  ink-soft: "#5c5f57"
  ink-faint: "#8a8c84"
  line: "rgb(44 46 42 / 14%)"
  line-strong: "rgb(44 46 42 / 32%)"
  land: "#8ed462"
  land-deep: "#5fae3a"
  land-soft: "#dcf2cc"
  land-ink: "#2d5e14"
  pond: "#2ba0ff"
  pond-hover: "#1689ea"
  pond-soft: "#d4ebff"
  pond-ink: "#0a5a9e"
  sun: "#f5e211"
  sun-hover: "#e8d500"
  sun-soft: "#fbf3a8"
  sun-ink: "#6a5f00"
  coral: "#ff705d"
  coral-hover: "#f55a45"
  coral-soft: "#ffd9d2"
  coral-ink: "#a8301f"
  lilac: "#ebc1ff"
typography:
  display:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "60px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  figure:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "88px"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.035em"
    fontFeature: "\"pnum\""
  headline:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  title:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  lead:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "-0.01em"
  column-head:
    fontFamily: "'Schibsted Grotesk Variable', 'Schibsted Grotesk', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "0.06em"
rounded:
  capsule: "999px"
  round: "50%"
  field-area: "20px"
  menu: "24px"
  sheet: "28px"
  dialog: "32px"
  blob: "48% 52% 46% 54% / 56% 46% 54% 44%"
  lobe: "56px 72px 60px 84px / 64px 56px 80px 60px"
spacing:
  hairline: "6px"
  tight: "10px"
  row: "14px"
  gutter-mobile: "18px"
  sheet: "24px"
  section: "28px"
  column: "40px"
  page-bottom: "72px"
components:
  button-primary:
    backgroundColor: "{colors.land}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.land-deep}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 20px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.water-deep}"
  button-sun:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
  button-sun-hover:
    backgroundColor: "{colors.sun-hover}"
  button-coral:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
  button-coral-hover:
    backgroundColor: "{colors.coral-hover}"
  button-pond:
    backgroundColor: "{colors.pond}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
  button-pond-hover:
    backgroundColor: "{colors.pond-hover}"
  button-small:
    rounded: "{rounded.capsule}"
    padding: "0 14px"
    height: "34px"
  chip-dot:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    rounded: "{rounded.round}"
    size: "32px"
  nav-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 16px 0 6px"
    height: "42px"
  nav-pill-active-store:
    backgroundColor: "{colors.land}"
  nav-pill-active-distributor:
    backgroundColor: "{colors.pond}"
  input-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 18px"
    height: "46px"
  textarea:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.field-area}"
    padding: "12px 18px"
  filter-chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 16px"
    height: "36px"
  filter-chip-pressed:
    backgroundColor: "{colors.sun}"
  badge-risk:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "3px 11px"
  badge-ok:
    backgroundColor: "{colors.land}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "3px 11px"
  badge-sent:
    backgroundColor: "{colors.pond}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "3px 11px"
  badge-pending:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "3px 11px"
  badge-cancelled:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.capsule}"
    padding: "3px 11px"
  qty-suggested:
    backgroundColor: "{colors.land}"
    textColor: "{colors.ink}"
    rounded: "{rounded.blob}"
    height: "44px"
    width: "54px"
  qty-adjusted:
    backgroundColor: "{colors.lilac}"
    textColor: "{colors.ink}"
    rounded: "{rounded.blob}"
    height: "44px"
    width: "54px"
  qty-stock:
    backgroundColor: "{colors.water-deep}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.blob}"
    height: "44px"
    width: "54px"
  card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.sheet}"
    padding: "12px 24px 22px"
  dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    padding: "30px"
    width: "540px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    rounded: "{rounded.capsule}"
    padding: "12px 20px 12px 12px"
    width: "380px"
---

# Design System: Repone

## Overview

**Creative North Star: "The Guide Map"**

Every screen of Repone is an area of a zoo-and-gardens guide map. The ground is cream water; one flat lobe of land (green for the store, pond blue for the distributor) leaves the frame at the top right, and the screen's key figure is printed on that land like a map label. The coastline does the dividing, so the page carries almost no boxes: lists are ruled by thin ink lines, controls are capsules with an ink outline, and quantities sit in small hand-drawn blobs.

The density is operational, not decorative. Headings are heavy and tight (one grotesk, weight 800, leading 0.95), body text is a calm 15px, and figures are large and right-aligned against the rule. Colour is loud but flat: no gradients, no grain, no texture. The four saturated hues each have one job, and every state they mark is also drawn in line form (solid, dashed, struck) so colour never carries meaning alone.

The world explicitly replaces the previous white-card SaaS dashboard with a purple sidebar.

**Key Characteristics:**
- Cream water ground, flat saturated land lobes, ink outlines at 1.5px.
- One family, Schibsted Grotesk, from 12px labels to 88px figures.
- Capsules for every control; a round ink chip on the trailing edge of primary actions.
- Ruled lists instead of stat cards or card grids.
- Pressed things answer in 160ms; only the coast takes 400ms.

## Colors

A flat guide-map palette: cream and ink for the paper, four saturated poster hues for land, water, attention and risk, and lilac reserved for the owner's own changes.

### Primary
- **Land Green** (land): the store workspace's land lobe, the default primary capsule, the active store nav pill, the "suggested" quantity blob, the "ok" badge and the mark's fill. Hover deepens to **Land Deep** (land-deep); **Land Soft** tints stepper hovers; **Land Ink** is green text (ok).
- **Pond Blue** (pond): the distributor workspace's land, its active nav pill and mark, the "sent" badge, the rotation bars, and the small accent lobe in the store's corner. **Pond Soft** and **Pond Ink** form the info tag.

### Secondary
- **Sun Yellow** (sun): attention. Unread alerts, pending states (always with a dashed border), the pressed filter chip, expiring-lot medallions, the avatar disc and text selection. **Sun Ink** is the text tone for amber messages.
- **Coral** (coral): risk. Products running out, stores at risk, error borders, the risk medallion. **Coral Soft** fills error boxes and warn tags; **Coral Ink** is error text.

### Tertiary
- **Lilac** (lilac): one meaning only, "the owner changed this quantity": the adjusted blob and the "changed" reason capsule.

### Neutral
- **Cream Water** (water): page ground, focus-ring gap, text on ink surfaces.
- **Deep Water** (water-deep): stock blobs, skeletons, quiet hover fills, neutral tags.
- **Paper** (paper): sheets, dialogs, fields, nav pills, the order bar, menus.
- **Ink** (ink): all text, outlines, the 1.5px rule under list heads, chip dots, the toast body.
- **Soft Ink** (ink-soft): secondary text, column heads, meta lines.
- **Faint Ink** (ink-faint): placeholders and the "learning" blob only; never body copy.
- **Line** / **Strong Line** (line, line-strong): row rules between list items; resting field and chip outlines.

### Named Rules
**The One Job Rule.** Each hue means one thing: green is the store and "suggested", pond is the distributor and "sent", sun is attention or pending, coral is risk, lilac is the owner's change. Do not borrow a hue for decoration; the coast's accent lobe uses only land and pond.

**The Line Form Rule.** Every coloured state also has a line form: solid ink outline means settled, dashed means pending (and only pending), struck through means cancelled or not yet computed.

## Typography

**Display Font:** Schibsted Grotesk Variable (with Schibsted Grotesk, system-ui, sans-serif)
**Body Font:** the same family
**Label/Mono Font:** the same family; figures use proportional numerals, quantities and stat values tabular numerals.

**Character:** One sturdy news grotesk does everything. Weight carries the hierarchy: 800 for anything that is read first, 700 for labels and controls, 400 to 600 for reading text.

### Hierarchy
- **Figure** (800, 88px on the hero land, 72px on the rotation atlas, 60px on mobile; leading 0.9; -0.035em): the one key number of a screen, printed on the land.
- **Display** (800, 60px, 44px under 900px, 76px on sign in; leading 0.95; -0.04em): the greeting or screen statement on the water.
- **Headline** (800, 44px, 34px under 900px; leading 0.95): page titles in the page-top row. Dialog titles use 28px at weight 800, leading 1.
- **Title** (800, 21px, leading 1.1, -0.025em): list and section heads sitting on an ink rule.
- **Body** (400, 15px, leading 1.45): default text. Lead copy is 16px / 1.5 at max 60ch in soft ink.
- **Label** (700, 15px, -0.01em): buttons, nav, row names (16-17px in lists).
- **Column head** (700, 12px, uppercase, 0.06em, soft ink): table and ruled-list column headings only.

### Named Rules
**The Weight Ladder Rule.** Hierarchy comes from weight and size inside one family; never add a second face.

**The Tight Top Rule.** Anything at 34px or larger sets at leading 0.95 or tighter with negative tracking.

## Layout

Pages are a single-column grid (max 1360px, centred in the window, padding 8px 40px 72px, gap 28px) under a three-part top bar with the same centred width (mark, segmented capsule nav, place capsule). The hero splits 1fr / 0.9fr with min-height 380px (440px on Reposición so the list starts below the coast): title, date, state capsules and the primary capsule on the water; the figure on the land, inset 12%. Above 900px the coast is fitted in CSS pixels around the screen's key figure (`.hero-figure`, or `.atlas-label` on Rotación): it holds the figure with a margin, leaves the window on the top and right edges, never reaches below the hero or across the title column, and is re-fitted on resize and when content loads.

Below the hero, content sits in ruled columns (`repeat(auto-fit, minmax(320-340px, 1fr))`, gap 40px). Rows pad 12-14px vertically with 1px line rules and figures right-aligned. Reposición fixes per-product furniture in the same columns everywhere (name, stock, quantity, reset: `1fr 74px 172px 150px`).

Under 900px: page padding 4px 18px 120px; forms collapse to one column; the coast shrinks and shifts off the top-right corner; the hero figure gets its own land lobe (organic radius) instead of sitting on the coast; the capsule nav moves to a fixed bar at the thumb (12px from the edges). Under 520-640px, list rows re-grid so names take the full width. The portal must work at 390px with no horizontal page scroll; wide tables scroll inside their wrapper.

## Elevation & Depth

Flat by default: depth comes from the coast lying behind the content and from 1.5px ink outlines, not from shadow. Soft ambient shadows appear only on things that float above the map.

### Shadow Vocabulary
- **Dialog lift** (`box-shadow: 0 30px 70px rgb(44 46 42 / 22%)`): modal dialogs and the sign-in sheet (20%).
- **Menu lift** (`box-shadow: 0 18px 40px rgb(44 46 42 / 18%)`): the account menu.
- **Floating bar** (`box-shadow: 0 14px 34px rgb(44 46 42 / 16%)` / `0 12px 30px rgb(44 46 42 / 18%)`): the sticky order bar and the mobile nav bar.
- **Toast** (`box-shadow: 0 16px 36px rgb(44 46 42 / 26%)`).
- **Focus ring** (`box-shadow: 0 0 0 3px water, 0 0 0 5px ink`): every focus-visible element. Fields add a green halo instead (`0 0 0 4px rgb(142 212 98 / 45%)`) with an ink border.

### Named Rules
**The Only Floaters Cast Shadows Rule.** Sheets, cards, nav pills and badges lie flat on the map. Only dialogs, menus, toasts and the floating bars cast a shadow, always soft, ink-tinted and offset straight down.

## Shapes

Three silhouettes. **Capsules** (999px) for every control, field, badge, tag, stat, nav pill, toast and floating bar. **Circles** (50%) for chip dots, steppers, medallions and the avatar. **Organic blobs** for things that belong to the map: the coast lobes (eight-point closed Catmull-Rom curves), the quantity blob (`48% 52% 46% 54% / 56% 46% 54% 44%`) and the mobile land lobe (`56px 72px 60px 84px / 64px 56px 80px 60px`). Rectangles only appear as softly rounded sheets: cards 28px, menus 24px, dialogs 32px (26px mobile), multiline fields 20px. Outlines are 1.5px ink or line; rules under list heads are 1.5px ink, between rows 1px line.

The icon set is authored for Repone: 24px grid, 2px rounded stroke, one weight everywhere.

## Components

### Buttons
Capsules that press back.
- **Shape:** full capsule (999px), 1.5px border, min-height 44px, padding 0 20px; small 34px / 0 14px; icon-only 40px round.
- **Primary:** land fill, ink text, weight 700. A round ink **chip dot** (32px, 24px small) with a water-coloured icon rides the trailing edge with -14px margin.
- **Hover / Focus:** fill deepens (land-deep, or the hue's hover value) in 150ms; the chip dot nudges 2px right; hover only on fine pointers. Focus is the water/ink double ring. Pressed scales to 0.97 in 160ms ease-out (off under reduced motion). Disabled is 50% opacity.
- **Ghost:** transparent with ink outline, water-deep on hover. **Quiet:** no outline, 12px inline padding. **Sun / Coral / Pond:** state capsules for attention, risk and distributor actions.

### Chips
- **Style:** 36px capsules, transparent with a strong-line outline, weight 700 at 14px.
- **State:** pressed (`aria-pressed`) fills sun with an ink outline; hover sharpens the outline to ink.

### Badges and Tags
- **Badges:** 13px/700 capsules with a 1.5px ink outline: coral = low, land = ok, pond = sent, sun = attention, sun dashed = pending, transparent struck soft ink = cancelled.
- **Tags:** quieter 12px capsules without outline in water-deep, pond-soft or coral-soft.

### Quantity Blobs
The product's convention, in the same column on every screen: filled land = suggested by Repone, lilac with ink outline = changed by the owner, water-deep = current stock, faint and struck = still learning. 54x44px, weight 800 at 17px, tabular numerals; mini 26x22px. Paired with 36px round ink-outline steppers.

### Cards / Containers
- **Corner Style:** 28px.
- **Background:** paper on water.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1.5px line.
- **Internal Padding:** head 22px 24px 6px, body 12px 24px 22px.
Used sparingly (settings, sign-in); most content is ruled lists, not cards.

### Ruled Lists and Tables
A 21px/800 title over a 1.5px ink rule, then rows divided by 1px line, names left and figures right. Tables use 12px uppercase column heads over an ink rule, 14px 18px cells, and a translucent water hover on fine pointers.

### Inputs / Fields
- **Style:** paper capsule, 46px, 1.5px strong-line border, 0 18px padding; 700 label above at 14px with 7px gap; 13px soft-ink help text.
- **Focus:** ink border plus a 4px green halo, 150ms.
- **Error:** coral-soft box with coral outline and coral-ink text, 20px radius.

### Navigation
One segmented paper capsule with an ink outline holds every section (40px items, 30px icon chip on the leading edge, weight 700 at 15px, inactive text ink-soft). Active: the item fills land (pond in the distributor workspace) and the chip turns solid ink with a water icon. Hover tints the item with water. The place capsule on the right holds store name, zone and a sun avatar disc, and opens a 24px-radius paper menu. Under 900px the nav becomes a fixed paper capsule bar at the bottom, items stacked icon-over-short-label at 11px.

### Dialogs and Toast
Dialogs: paper, 1.5px ink outline, 32px radius, 30px padding, 540px (760px wide), 28px titles, right-aligned capsule buttons, over a 38% ink scrim; enter 200ms rising 10px from 0.96 scale, leave 150ms. Toast: an ink capsule bottom-right (above the mobile nav), water text, a 34px land circle with the icon, sliding up on enter.

### The Coast (signature)
One SVG lobe per screen, eight points joined by cubic curves so the browser can morph one into another: navigating redraws the coast in 400ms on an overshoot curve (`cubic-bezier(0.34, 1.18, 0.64, 1)`); under reduced motion only the fill changes. Main tone is land for the store and pond for the distributor, with a small opposite-tone accent lobe at the right edge, shown only when the window leaves more than 150px beside the content. Sign-in and workspace choice use a fixed backdrop of land, a pond lobe and a coral cape. The distributor's Rotación draws zones as ink-outlined lobes sized by weekly units, with stores at risk as capsule pins on their coast.

### Motion
Pressed and toggled things answer in 160ms with `cubic-bezier(0.23, 1, 0.32, 1)`; colour changes 150ms; enters 200ms ease-out, leaves faster (150ms); page changes fade with a 4px lift and no exit. Sign in staggers a 420ms rise once. Every transform is removed under `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** put the screen's one key figure on the land at figure size, and the title and actions on the water.
- **Do** draw every state twice: hue plus line form (solid, dashed for pending only, struck for cancelled).
- **Do** use capsules (999px) with 1.5px outlines for every new control, and a trailing ink chip dot for the single primary action of a view.
- **Do** keep per-product furniture (stock blob, weekly sales, cover, quantity) in the same column on every screen.
- **Do** rule lists with a 1.5px ink line under the head and 1px line between rows, with figures right-aligned.
- **Do** keep presses at 160ms ease-out and remove transforms under reduced motion.

### Don't:
- **Don't** return to the white-card SaaS dashboard with a purple sidebar this world replaced.
- **Don't** render a row of stat cards; show inline figures as outlined capsules.
- **Don't** use gradients, grain or texture; fills are flat.
- **Don't** use lilac for anything but the owner's own changes, or a dashed border for anything but pending.
- **Don't** set body copy in faint ink; it is for placeholders and the learning state only.
- **Don't** add a second typeface or a borrowed icon set; extend the authored 24px, 2px-stroke icons.
