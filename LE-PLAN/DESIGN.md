---
name: Kedai Kopi Board
description: A bar ticket rail and a rubber stamp, for a two-person coffee shop.
colors:
  paper: "#FCFAF5"
  ground: "#E2D5BC"
  ink: "#231A12"
  ink-soft: "#574430"
  ink-mute: "#6E5A45"
  rail: "#4A3623"
  line: "#D8C9B2"
  border: "#7A6249"
  stamp-vermilion: "#A83B1C"
  stamp-green: "#2C6446"
  stamp-brass: "#7A5410"
typography:
  display:
    fontFamily: "Fraunces, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(1.6rem, 4vw, 2.15rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Fraunces, Georgia, 'Times New Roman', serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.12em"
  figure:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 500
    lineHeight: 1.2
  small:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  sm: "3px"
  md: "4px"
  lg: "6px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "44px"
  ticket:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  stamp:
    backgroundColor: "transparent"
    textColor: "{colors.stamp-vermilion}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
---

# Design System: Kedai Kopi Board

## Overview

**Creative North Star: "The Ticket Rail"**

The board is a length of dark iron rail under the bar's pass, and every order is a paper ticket clipped to it. The rail is the only dark mass on the page; everything the staff reads is a cream ticket hanging on it. Status is a rubber stamp: slightly askew, ink slightly uneven, one colour per state, struck onto the ticket it belongs to. The world stays in type, palette, density and this one signature move (the hanging ticket plus its stamp); the layout, navigation and controls remain ordinary web ones that a cashier already knows.

The rail carries the day's accounting at the top, struck as a dark band with cream figures; below it the work happens on the warm kraft ground of the bar wall. Paper is never pure white and never glossy: a flat cream ticket with a hairline rule, a torn-edge feel at most from a dashed rule, and no shadow larger than the ticket's own weight. The cashier's screen uses the same rail as a section rule and the same stamps for category and "habis".

Density is that of a working pass: short labels, tabular rupiah figures, a ticket that can be read from an arm's length away. Motion is small and physical: a clipped ticket settles, a stamp lands with a 90 ms step and a two-degree settle, never a bounce.

**Key Characteristics:**
- One dark rail per screen; everything else is paper on kraft.
- Status is a stamp, not a colour chip on a rounded pill.
- Rupiah in tabular figures at the largest size a ticket allows.
- Ordinary web controls: buttons, inputs, links; the world never supplies a novelty control.

## Colors

A kraft ground, cream paper, espresso ink, and three stamp inks that carry meaning.

### Primary
- **Espresso Ink** (#231A12): body and display text on paper, the primary button, the rail band, the top bar rule.
- **Kraft Ground** (#E2D5BC): the page background behind the rail and the ticket surface; the bar wall.

### Secondary
- **Vermilion Stamp** (#A83B1C): the "baru" state, error messages, "habis" stamps, the active nav underline. The only red on the page; nothing decorative uses it.
- **Bottle Green Stamp** (#2C6446): the "siap" state and the success message after an order is sent.
- **Brass Stamp** (#7A5410): the "diseduh" state, ticket numbers, and the clip at the top of each ticket.

### Neutral
- **Paper** (#FCFAF5): every card, ticket, input, and panel.
- **Ink Soft** (#574430): secondary text, labels, prices, counts. 8.85:1 on paper.
- **Ink Mute** (#6E5A45): disabled text and the cheapest metadata. 6.27:1 on paper; never below 16px.
- **Border** (#7A6249): 1px rules around tickets, inputs, and the rail's lower edge.
- **Line** (#D8C9B2): internal dividers, the dashed rule that imitates a torn ticket edge.

**The One Ink Rule.** Only one stamp colour appears per ticket, and it is the ticket's own status. Vermilion never appears as decoration, and the three stamp inks never appear together outside the status legend.

## Typography

**Display Font:** Fraunces (self-hosted woff2, latin 600), fallback Georgia, serif.
**Body Font:** DM Sans (self-hosted woff2, latin 400/500/700), fallback system-ui.

**Character:** Fraunces carries the shop's hand — warm, slightly high-contrast, old-style figures fit a ledger — while DM Sans keeps every control and every rupiah figure unambiguous. Nothing else loads.

### Hierarchy
- **Display** (600, clamp 1.6–2.15rem, 1.1): page titles and the big ticket number on the board card.
- **Title** (600, 1.25rem, 1.25): item names in the cart and customer names on tickets.
- **Body** (400, 1rem, 1.55): menu item names, notes, helper text; measure 60–70ch in the summary and the cart panel.
- **Label** (700, 0.75rem, 0.12em, uppercase): column heads ("BARU", "DISEDUH", ...), category heads, stamp text, stat captions.
- **Figure** (DM Sans 500, 2rem, tabular-nums): the cart total, the summary's numbers, the ticket number.
- **Small** (DM Sans 400, 0.875rem, 1.45): error messages, helper text, counts; never for a rupiah total.

**The Figure Rule.** Any number a staff member reads as money or count uses `font-variant-numeric: tabular-nums` and never drops below 16px.

## Layout

One shell for both routes: a top bar (brand left, two route links right) at every width, then the page's own content in a container capped at 1180px with 16px side padding at 390 and 24px from 720 up.

- **Kasir (1440):** a two-column working area — menu at 2/3 width in a category-grouped grid of `minmax(150px, 1fr)` cards, and a sticky cart panel at 1/3 width (340–380px) that never scrolls away. Below 960px the cart becomes a bar fixed to the bottom edge with a line showing item count and total, opening the full cart panel upward; the menu scrolls behind it.
- **Kasir (390):** one card per menu row band; grid at two columns of at least 150px; the fixed cart bar is 72px tall plus the safe-area inset and the page gets matching bottom padding.
- **Barista (1440):** the summary rail runs full-bleed at the top, then four equal columns in one grid, 16px gutters, each column headed by its stamp and a count. Tickets stack newest-first within the column.
- **Barista (390):** the columns become a horizontal snap scroller of full-width-minus-24px columns, each column's head pinned to its top, with dots and a column-name strip above to show the position. The summary rail becomes a horizontally scrolling row of three figures, each at least 44px tall.

Spacing comes in steps of 4 with 8, 12, 16, 24 and 32 as the used rungs. The rhythm: group items at 8, separate groups at 24, put 32 of air above a page heading and 16 below it.

## Elevation & Depth

Flat by default, with one depth device: the ticket hangs. A ticket carries a 1px border and a 1px, zero-blur inset top highlight, and its clip (a 3px brass rule at its top edge, or a real clip glyph on the board) reads as the thing holding it to the rail. No drop shadows on cards, inputs or buttons. The only shadow in the system is under the fixed mobile cart bar: `0 -1px 0 #7A6249` and nothing else, so the bar separates from scrolling paper without floating.

## Shapes

Corners are cut paper, not rounded plastic: 3px on stamps and chips, 4px on tickets, cards, inputs and buttons, 6px only on the mobile cart bar's top corners. Dashed 1px rules (`1px dashed #D8C9B2`) mark the bottom of a ticket where it could be torn. The rail itself is square: a 10px full-bleed band with no radius.

## Components

### Buttons
- **Shape:** 4px radius, 1px border only on the secondary variant.
- **Primary:** espresso ink background, paper text, 48px tall on the cashier's send button, 44px elsewhere; label in DM Sans 500 at 15–16px, sentence case.
- **Secondary:** paper background, ink text, 1px border; used for quantity steppers and "Pesanan baru".
- **Hover / Focus:** primary lightens to #3A2C1E; focus visible as a 2px vermilion ring with 2px offset on every control, never removed.
- **Disabled:** line-coloured background with ink-mute text; the "Tambah" button on an unavailable item is disabled and its card carries the "HABIS" stamp.

### Stamps
- **Style:** 1.5px border, 3px radius, 0.75rem uppercase bold with 0.12em tracking, rotated -3deg, one colour per status: vermilion BARU, brass DISEDUH, green SIAP, ink-mute DIAMBIL, vermilion outline HABIS.
- **State:** the stamp is text plus border, never a filled pill, so it reads as ink on paper at any size; the rotation never exceeds 3 degrees and is removed under `prefers-reduced-motion`.

### Cards / Containers
- **Corner Style:** 4px.
- **Background:** paper on kraft.
- **Border:** 1px #7A6249; an unavailable card drops to paper at 60% opacity with an ink-mute name.
- **Internal Padding:** 12–14px on tickets, 16px on the cart panel, 14px on menu cards.

### Inputs / Fields
- **Style:** paper background, 1px border, 44px minimum height, 10px padding, DM Sans 16px (never smaller, so iOS does not zoom).
- **Focus:** vermilion border plus the standard focus ring.
- **Error:** vermilion border, 1px; the message sits directly below the field in vermilion at 14px and names the field and the fix.

### Navigation
The top bar: brand in Fraunces 600 at 20–22px, two links in DM Sans 500, each a 44px target, active link marked with a 2px vermilion underline and `aria-current="page"`. No burger menu; both labels stay visible at 390px.

### Ticket (signature)
The board's order card: brass clip at the top, a large tabular ticket number, customer name in Fraunces, items as a tight list with the quantity in tabular figures, optional note in quotes, and at the foot the one status-advancing button labelled with the next state ("Mulai seduh", "Tandai siap", "Sudah diambil"). Delivered tickets have no button and their stamp is DIAMBIL in ink-mute.

## Do's and Don'ts

### Do:
- **Do** keep one dark rail per screen; the rest is paper on kraft.
- **Do** use the stamp as the only status marker, one ink per ticket.
- **Do** set every rupiah figure in tabular figures, at least 16px.
- **Do** keep the send button and the total the most prominent pair on the kasir screen.
- **Do** make every target at least 44px and every focus ring visible.

### Don't:
- **Don't** introduce a second accent hue, gradients, glass, or drop shadows.
- **Don't** round tickets past 4px or use pill-shaped status chips.
- **Don't** use emoji or icon fonts; icons are inline SVG in a single 1.6px stroke.
- **Don't** hide the route links at small widths; no burger menu.
- **Don't** use a cream page background at `rgb` ≥ 237 lightness; this world's kraft ground is #E2D5BC, and #FCFAF5 is paper only.
- **Don't** animate anything longer than 180ms or add an entrance animation to tickets on every poll.
