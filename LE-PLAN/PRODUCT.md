# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Delegated: Node.js 22 + TypeScript + Express 5 backend with SQLite (better-sqlite3); frontend served by the same server as plain HTML/CSS/JS with no build step; tests with node:test; fonts self-hosted from @fontsource through a postinstall copy.

## Users
Two people in one small coffee shop, each on their own browser tab: a cashier (kasir) taking walk-in orders at the counter, and a barista working the bar. Each may be at a desktop at the counter or holding a phone.

## Product Purpose
A single-repo app for a small coffee shop: the cashier builds an order from the menu and sends it, the barista moves the order through the bar (baru -> diseduh -> siap -> diambil), and a summary strip shows today's order count, revenue in rupiah, and the best-selling item. Success means an order goes from the counter to the cup without a paper ticket and without a mistaken status.

## Positioning
A deliberately tiny two-surface tool: one cashier screen and one barista board, both read from the same local SQLite file, no accounts, no payments, no integrations.

## Operating Context
Loud, busy, hands wet or floury. The barista glances at the board between drinks and needs today's tickets to be legible at arm's length. The cashier works with a customer standing in front, so adding items must be fast and the total must be unmistakable.

## Capabilities and Constraints
Menu of 12 seeded items in three categories (kopi, non-kopi, makanan), priced in whole rupiah; two seeded items start unavailable. Orders carry a customer name, items with quantities, and an optional note. Status advances exactly one step at a time. The board refreshes by polling every 5 seconds. "Today" is the Asia/Jakarta calendar day. No login, no admin UI, no payment, no printing.

## Brand Commitments
Indonesian-language interface. Warm coffee-shop mood; light mode only; the cashier and the board share one visual world. Bar-ticket and rubber-stamp world.

## Evidence on Hand
No logo, no photographs, and no customer data exist. Icons are authored inline SVG. Fonts are Fraunces (display) and DM Sans (text), self-hosted from npm packages.

## Product Principles
- The total and the next action are the most prominent thing on each screen.
- The board is a working queue, not a dashboard: status is legible before anything else.
- Every control works one-handed on a phone at 390px.
- Every status change is a single deliberate action, never an accidental drag.

## Accessibility & Inclusion
Body text at least 16px, contrast at least 4.5:1 (large text 3:1), visible keyboard focus, tap targets at least 44px, interface language `id`.
