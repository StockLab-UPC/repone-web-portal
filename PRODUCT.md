# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Store owner (bodeguero/a)** of a bodega or minimarket in Lima, such as Rosa Quispe (Bodega Rosa, San Juan de Lurigancho). Uses the portal on a laptop or PC at the store or at home to manage the catalog, see what is running out, decide how much to buy, send purchase orders and confirm the goods that arrive. The Android app is their main tool for selling at the counter; the portal is where they plan.
- **Distributor executive**, such as Carla Mendoza (Distribuidora Lima Norte). Uses the portal at the office or on route to see how fast their products sell in the stores of their portfolio, by zone, which stores are about to run out, and to accept the purchase requests the stores send.

Both audiences matter equally (confirmed).

## Product Purpose

Repone, by the startup StockLab, tells a small store how much to buy, not only how much it has left. It turns the sales the store already registers into an explained purchase suggestion, builds one purchase order per supplier, sends it through the platform or WhatsApp and keeps the stock right when the goods arrive. For distributors it turns those same sales into rotation by zone and a list of stores about to run out.

Success: the store owner trusts the suggested quantity because it is explained in plain words, and the distributor plans its route from real rotation instead of visiting blindly.

## Positioning

The suggestion is explained, not magic: "Vende 42 por semana · le quedan 8". It is computed from the four complete weeks of sales before the current one; with fewer than four weeks the product shows as still learning. The same sale feeds the store's replenishment and the distributor's rotation panel, so both sides of the bodega–distributor relationship see the same truth.

## Operating Context

- Peruvian bodegas and minimarkets, informal retail, prices in soles (S/ 11.90), Spanish with "usted".
- Stores work with intermittent internet; selling must never stop (the mobile app sells offline). The portal is online-only.
- Suppliers may or may not use Repone: registered distributors receive orders in their panel, others receive them by WhatsApp.
- This is a university course project (UPC, Fundamentos de Arquitectura de Software). The portal will be seen mostly in the course report, the Sprint Review video and the presentation to the professor, so it must look professional and memorable while staying usable (confirmed).

## Capabilities and Constraints

- Store workspace: Inicio (sold today, products running out with days of cover, lots about to expire, alerts), catalog and inventory with Excel/CSV import, supplier per product and lots with expiration, Reposición (suggestions, LEARNING state, −/+ adjustments, settings), Pedidos (history, detail, send by platform or WhatsApp, partial receipts, cancel), Proveedores.
- Distributor workspace: Rotación por zona (zones, stores at risk with days of cover, products), Pedidos de bodegas (pending/accepted, accept).
- Quantity convention from the product spec: filled box = quantity suggested by Repone, outlined box = quantity changed by the user, grey box = current stock.
- Vue 3 + Vite + TypeScript, no UI library. Backend through the API gateway; errors carry `{code, message, correlationId}`.
- Must work at 390 px wide without horizontal page scroll.

## Brand Commitments

- Name: **Repone** (product), **StockLab** (startup). Only the name is binding; colors, type and style may change completely (confirmed).

## Evidence on Hand

- Demo data in the local seeds: Bodega Rosa and Minimarket Don Jorge, Distribuidora Lima Norte (on the platform) and Mayorista Don Pepe (WhatsApp), real Peruvian grocery products (Arroz Costeño, Aceite Primor, Inca Kola, Galletas Soda, Leche Gloria), six weeks of synthetic sales.
- No real customers, testimonials, metrics or logos exist; do not invent them.

## Product Principles

1. Explain every number: a quantity without its reason is not shown.
2. The store owner decides: suggestions can always be changed, and the change is visible.
3. Never hide what is pending: unsent orders, missing goods and unread alerts stay visible until resolved.
4. Plain Spanish for people who run a counter, not for analysts.

## Accessibility & Inclusion

Users are store owners with varied digital literacy, often on modest laptops and phones: large readable numbers, clear contrast, no meaning carried by color alone, motion that respects reduced-motion settings.
