# Repone Web Portal

Web portal of **Repone** (StockLab) built with Vue 3, TypeScript and Vite. It talks only to the
API Gateway of `repone-web-services` and follows the contracts in
`repone-web-services/docs/integration-contracts.md`.

## Workspaces

After signing in, the user picks a workspace: one of the stores where it has a membership or one
of the distributors it works for. A user with both sees a chooser; a distributor executive with a
single distributor goes straight to its panel.

### Store owner

| Section | Route | User stories |
|---|---|---|
| Nueva venta | `/sales` | US04 online, US05 búsqueda y lector USB con Enter |
| Inicio | `/home` | US06 daily sales summary, US10 products running out and low stock alerts, US11 lots that expire in the next 30 days |
| Catálogo e inventario | `/inventory` | US01 load products from Excel or CSV with errors per row, US02 register a product, US03 stock with low stock badge, US05 search, supplier of each product, lots with expiry date |
| Reposición | `/replenishment` | US07 weekly rate or "Aprendiendo", US08 suggested quantity with its explanation, US09 adjust with − / +, US13 build one order per supplier, coverage and safety settings |
| Pedidos | `/orders`, `/orders/:orderId` | US14 send through Repone or share by WhatsApp, US15 order history, US16 register what arrived (partial receipts allowed) |
| Proveedores | `/suppliers` | US12 register a supplier or add a distributor that uses Repone |

Quantity boxes follow this convention: filled is the quantity suggested by
Repone, outlined is a quantity changed by the store owner and gray is the current stock.

### Distributor executive

| Section | Route | User stories |
|---|---|---|
| Rotación por zona | `/distributor/rotation` | US17 rotation of the distributor's products by zone and stores about to run out |
| Pedidos de bodegas | `/distributor/requests` | US18 orders sent by the stores of its portfolio, with acceptance |

## Run locally

```bash
cp .env.example .env.local   # GATEWAY_URL points to the API Gateway (default http://localhost:8080)
npm install
npm run dev                  # http://localhost:5173
```

The dev server forwards `/api` to the gateway, so the backend from `repone-web-services` must be
running with `docker compose up`. Demo users (password `Repone2026!` for all of them):

| User | Workspace |
|---|---|
| `rosa.quispe@repone.pe` | Bodega Rosa (San Juan de Lurigancho) |
| `jorge.huaman@repone.pe` | Minimarket Don Jorge (Comas) |
| `carla.mendoza@limanorte.pe` | Distribuidora Lima Norte |

## Design notes

Each section loads its data on its own, so a stopped service only empties its own card and shows
the backend message with its tracking code. Motion follows short, interruptible transitions
(`--ease-out`, 150 to 200 ms), press feedback on buttons, no animation on frequent keyboard
actions and reduced motion when the system asks for it. Layouts stay usable at 390 px.

## Conventions

Code in English, interface text in Peruvian Spanish. GitFlow with `feature/web-<description>`
branches and Conventional Commits (`feat(web): ...`).

## Final web-only scope

The web portal is the sole client. Sales require an internet connection; uncertain HTTP responses can be retried with the same clientSaleId (per-tab attempt, not an offline queue). Barcode scanners must act as keyboard input and send Enter; camera scanning is not required. Alerts are in the portal. Receipts display PENDING until the inventory service confirms stock via RabbitMQ.
