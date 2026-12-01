# LUMEA Skincare

Next.js storefront + NestJS API for LUMEA Skincare.

```
lumea/
├── apps/
│   ├── web/   Next.js 16 · React 19 · Tailwind CSS 4 · English / Français / Kinyarwanda · light & dark · admin dashboard
│   └── api/   NestJS 11 · TypeORM · SQLite (development) / PostgreSQL (production) · Swagger docs
└── package.json   npm workspaces: run everything from this folder
```

## Run it (2 commands)

You only need **Node.js 20+** (22 recommended). No Docker, no database install.

```bash
npm install
npm run dev
```

- Website: **http://localhost:3000**
- API: http://localhost:4000/api (interactive docs: **http://localhost:4000/api/docs**)

On first start the API creates its database file (`apps/api/data/lumea.sqlite`) and loads the 12 sample products automatically.

Stop with **Ctrl + C**. Other useful commands:

```bash
npm run demo         # explore with 4 months of SAMPLE sales (separate demo database)
npm run dev:web      # only the website
npm run dev:api      # only the API
npm run seed         # re-apply apps/api/src/database/catalog.json (after you edit products)
npm run build        # production build of both apps
```

To start over with an empty database, stop the servers and delete `apps/api/data/`.

## Placing a test order (payments)

Payments run in **sandbox mode** by default (`PAYMENT_MODE=sandbox` in `apps/api/.env`):

1. Add products and/or build a coffret, then go to **Checkout**.
2. Choose **MTN MoMo** or **Airtel Money**, enter a phone number like `788 123 456`, and fill in the delivery details.
3. Promo code **`LUMEA15`** gives 15% off (codes are set in `PROMO_CODES`).
4. Click **Send MoMo Prompt**. The confirmation page shows *“Check your phone”* and, in sandbox mode, **Approve payment / Decline** buttons that simulate what the customer does on their phone.
5. *Decline* → *Send prompt again*. Card and cash-on-delivery work the same way.

**Going live:** implement `sendMobileMoneyPrompt()` and the webhook in `apps/api/src/payments/` with the MTN MoMo Collections API and Airtel Money API (or one aggregator such as Flutterwave or PawaPay), then set `PAYMENT_MODE=live`.

## Configuration (optional)

The apps work without any `.env` file. To change settings, copy the examples:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

| Setting | Where | Default |
|---|---|---|
| Database | `DB_TYPE`, `DB_PATH` / `DATABASE_URL` | SQLite file |
| Free delivery from / fee | `FREE_DELIVERY_THRESHOLD`, `DELIVERY_FEE` | 45,000 / 2,000 RWF |
| Promo codes | `PROMO_CODES` | `LUMEA15:15` |
| Payments | `PAYMENT_MODE` | `sandbox` |
| Login tokens | `JWT_SECRET` | dev value. **Change before launch** |

If you change the delivery numbers, update `apps/web/src/lib/config.ts` too.

### Using PostgreSQL in production

```env
DB_TYPE=postgres
DATABASE_URL=postgresql://user:password@host:5432/lumea
DB_SYNCHRONIZE=false   # use TypeORM migrations in production
```

## Pages

| Route | Figma screen |
|---|---|
| `/` | Home: hero, Shop by Category, promo, Best Sellers with price filters, “Beauty That Cares” |
| `/shop` | Shop: category pills, skin concern / botanical base / price filters, sort |
| `/products/[slug]` | Product detail |
| `/build-box` | Build Your Custom Beauty Box: 4 steps (rituals, skin tone, presentation, calligraphy note) |
| `/cart` | Shopping bag with free-delivery progress |
| `/checkout` | Checkout: MTN MoMo / Airtel / Apple Pay / Card pills, mobile money push, promo code |
| `/order/[number]` | Live payment status (waiting → paid / declined) |
| `/account`, `/wishlist`, `/about`, `/contact`, `/policies` | Supporting pages |
| `/admin` | Staff only: business dashboard, VAT summary, invoices, cash orders |

## Business dashboard: http://localhost:3000/admin

Sign in on the normal login page (**/account**) with the admin account set by `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `apps/api/.env`. The API creates that account on startup (and updates its password if you change it). Once signed in, a dashboard icon appears in the header. Only this one account can open the dashboard. The **Dashboard** tab shows, for any period (last 7 / 30 / 90 days, this year, or your own dates):

- **Key figures:** sales incl. VAT, paid orders, average order, products sold, customers and VAT collected, each compared with the previous period of the same length
- **Sales per day** (or per month for long periods): hover a bar for the exact numbers, or switch to the table view
- **Best-selling products:** units sold and revenue (products inside coffrets count too)
- **Sales by category** and **how customers pay** (MTN MoMo, Airtel Money, card, cash)
- **Latest invoices** with PDF download, plus a reminder when orders are waiting for payment

Only **paid** orders are counted, dated in Kigali time, so the dashboard always matches your invoices and the VAT summary.

### Trying it with sample data

```bash
npm run demo
```

This runs the site on a **separate database** (`apps/api/data/demo.sqlite`) filled with about 4 months of realistic sample sales, so you can see the dashboard working. Your real data (`npm run dev`, `apps/api/data/lumea.sqlite`) is never touched, and the demo script refuses to write anywhere else. Delete `apps/api/data/demo.sqlite` to regenerate it.

## Invoices & tax records

Every paid order gets an **invoice** automatically:

- **Numbering:** `LUM-2026-00001`, `LUM-2026-00002`… with no gaps, restarting each year. Invoices are never edited after they're issued.
- **VAT:** shop prices **include 18% VAT**, so each invoice shows *Total excl. VAT*, *VAT 18% (tax band B)* and *Total incl. VAT* (VAT = total × 18 / 118). Discounts and delivery are listed as lines.
- **When it's issued:** Mobile Money and card invoices are created the moment the payment is confirmed. Cash-on-delivery invoices are created when someone marks the order **paid** on the admin page.
- **Business customers** can enter their **TIN** at checkout; it's printed on their invoice.
- **Customers** download their PDF from the order confirmation page, or from *My Account → Invoice*.
- **Dates follow Kigali time** (UTC+2), whatever the server's time zone.

Your company details printed on invoices come from `apps/api/.env`: `COMPANY_NAME`, `COMPANY_TIN`, `COMPANY_ADDRESS`, `COMPANY_EMAIL`, `COMPANY_PHONE`, `VAT_RATE`, `INVOICE_PREFIX`.

### Admin tabs for tax

Next to the Dashboard, the admin page (admin account only; **use a strong `ADMIN_PASSWORD` before going live**) has three more tabs:

- **Tax summary:** sales excl. VAT, VAT to declare and sales incl. VAT, per month and per year, plus a yearly CSV.
- **Invoices:** filter by dates, download any PDF, **Export CSV for accountant** (opens in Excel / Google Sheets), and record the EBM receipt number.
- **Awaiting payment:** cash-on-delivery (and pending) orders. *Mark as paid* creates the invoice.

### ⚠️ RRA EBM receipts

In Rwanda, VAT-registered businesses must give customers an **official EBM receipt** from an RRA-certified system for every sale. These website invoices are your sales records and customer documents; they are **not** a replacement for the EBM receipt. Two ways to handle it:

1. **Now (manual):** issue the receipt in your EBM software as usual, then type its number into the *EBM receipt* column on the admin page. It's printed on the PDF and included in the CSV.
2. **Later (automatic):** connect RRA's VSDC API (or a certified EBM provider) in `apps/api/src/invoices/invoices.service.ts` (see the `TODO (EBM)` comment) so every invoice is declared automatically.

Please confirm the setup with your accountant or tax adviser.


## Comfort & accessibility

The person icon (header and floating button, bottom-right) opens a panel where visitors can choose:

- light, dark or automatic theme
- three text sizes
- an easy-to-read font (Atkinson Hyperlegible)
- higher contrast
- reduced motion
- underlined links

Choices are saved in the browser and applied before the page paints, so there's no flash. Also built in: a skip-to-content link, keyboard focus outlines, labelled buttons, live regions for cart updates, and `prefers-reduced-motion` support.

## Languages

The globe icon switches between **English, Français and Kinyarwanda**. Texts live in `apps/web/src/i18n/messages/` (`en.ts` is the source; TypeScript flags any missing key in the other two). Product names and descriptions come from the database and are not translated yet.

> ⚠️ Please have a native speaker review the Kinyarwanda texts (`rw.ts`) before launch.

## Adding your real images

Until you have photos, the site draws placeholder bottles in LUMEA colours. To use real photos:

1. Put square photos (≥ 800×800) in `apps/web/public/images/products/`, e.g. `radiance-nectar-serum.jpg`.
2. Add `"imageUrl": "/images/products/radiance-nectar-serum.jpg"` to that product in `apps/api/src/database/catalog.json`, then run `npm run seed`.

Other placeholders to replace: the logo (`components/ui/LotusIcon.tsx` + `app/icon.svg`), the hero picture (`components/home/HeroVisual.tsx`), the coffret picture (`components/shop/CoffretVisual.tsx`) and the About page picture.

## Design tokens

Colours, fonts and radii from the Figma file are in `apps/web/src/app/globals.css`. Each colour has a light and a dark value, so use the token classes (`bg-card`, `bg-surface`, `text-ink`, `text-muted`, `text-accent`, `bg-primary`, `border-line`…) rather than fixed colours, and dark mode keeps working.

## Still to do

- Connect real MTN MoMo / Airtel Money / card payments (see above)
- Connect RRA EBM (VSDC) so official receipts are issued automatically
- Credit notes for refunds / cancelled paid orders
- Emails (order confirmation, contact form notifications)
- Product management in the admin page (it has the dashboard, invoices, tax and cash orders for now)
- Staff accounts with roles for the admin page (there is one admin account today)
- Move the login token to an httpOnly cookie before launch
- Translate product content; native-speaker review of Kinyarwanda
#   L u m e a  
 