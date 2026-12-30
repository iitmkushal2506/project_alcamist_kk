# Alcamist — Two-App DTC E-Commerce Monorepo

Minimalist clean-beauty DTC e-commerce platform for **Alcamist** (alum / phitkari-based personal care for the Indian market), structured as an **npm workspaces monorepo** with two completely separated Next.js apps sharing one Supabase PostgreSQL database.

## Architecture

```
alcamist/
├── apps/
│   ├── storefront/   # Customer site (alcamist.in) — catalog, cart, checkout, webhooks, /track-order
│   └── admin/        # Operations app (admin.alcamist.in) — login, products, promotions, Shiprocket AWB/labels
├── packages/
│   └── shared/       # Shared DB types, Zod validation, money/shipping/status logic, provider interfaces
└── supabase/
    ├── migrations/   # PostgreSQL schema, constraints, triggers, RPCs, RLS & storage policies
    └── seed.sql      # Clearly labelled placeholder catalog, promotions, reviews & guides
```

### App Separation Rules
- `apps/storefront` has **no** admin pages, admin APIs, admin components, or links to the admin site.
- `apps/admin` has its own auth login, layout, `noindex, nofollow` metadata, `robots.txt` disallowing all crawlers, and server-side admin role verification on every page and action.
- Payment webhooks (`/api/webhooks/razorpay`), courier webhooks (`/api/webhooks/courier`), checkout, and `/track-order` live **only** in `apps/storefront`.
- Shiprocket AWB generation, label creation, manual AWB sync, catalog/promotion management, and review moderation live **only** in `apps/admin`.
- `packages/shared` separates browser-safe exports (`@alcamist/shared`) from server-only env helpers (`@alcamist/shared/server`) so server secrets are never bundled into browser code.

---

## Key Business & Technical Decisions
- **Brand:** Alcamist (alum / phitkari-based personal care)
- **Initial catalog (placeholder pricing/copy):**
  - Crystal Roll-On Stick: Natural, Aloe Vera, Turmeric, Charcoal
  - Alum Body Deo Bar: Single, Pack of 3
  - Alum Mouth Paste: Single, Pack of 2
- **Audience & aesthetic:** Urban Indian Gen Z & Millennials (20–40), ₹500–₹700 typical order value; warm earth & cream minimalist editorial design, bold serif + sans-serif typography, ingredient badges, subtle `transform`/`opacity` micro-animations.
- **GST:** Not registered. Tax is **disabled** (`store_settings.tax_enabled = false`) and is not charged or mentioned on the storefront. Schema columns remain ready to switch on later.
- **No email for now:** Guest checkout only; **phone number required**, email not collected. Tracking link is shown on the order success page and `/track-order` uses **order number + phone**. Optional Telegram alert is behind a `NotificationProvider` interface so email/SMS can be added later.
- **Payments:** Razorpay only (test mode first), **prepaid only (no COD)**, behind a `PaymentGateway` interface so Cashfree can be added later.
- **Shipping:** Free above ₹699 (`69900` paise), otherwise ₹60 (`6000` paise) — stored in `store_settings` and editable in the admin app.
- **Claims & legal:** Product claims (natural, chemical-free, 24-hour protection, brightening, tan removal) are flagged `needs_verification` and must not be displayed as proven. Legal/business details are clearly labelled placeholders pending legal review.
- **Money:** All monetary values are stored as integer paise (`BIGINT`).

---

## Prerequisites
- Node.js `>= 22` (verified on `v24.14.1`)
- npm `>= 10` (verified on `11.11.0`)
- Supabase project (for live database, Auth, and Storage)
- Razorpay account (test mode keys first)
- Shiprocket account (for AWB/label generation in `apps/admin`)
- Two Vercel projects (one per app)

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (separate per app):**
   - Copy `apps/storefront/.env.example` → `apps/storefront/.env.local`
   - Copy `apps/admin/.env.example` → `apps/admin/.env.local`
   - Never commit `.env.local` files or place server secrets under `NEXT_PUBLIC_*`.

3. **Apply Supabase migrations & seed data:**
   Run the SQL files in order in the Supabase SQL Editor (or via Supabase CLI if installed):
   1. `supabase/migrations/20261221000001_initial_schema.sql`
   2. `supabase/migrations/20261221000002_rls_and_storage.sql`
   3. `supabase/seed.sql` (optional starter data — all placeholder entries are clearly marked)

4. **Create the first Admin user (manual):**
   1. In Supabase Dashboard → Authentication → Users, create your admin email + password account.
   2. In SQL Editor, grant the `admin` role using that user's UUID:
      ```sql
      INSERT INTO public.user_roles (user_id, role)
      VALUES ('<ADMIN_USER_UUID>', 'admin')
      ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
      ```

5. **Run apps locally:**
   ```bash
   npm run dev:storefront   # http://localhost:3000
   npm run dev:admin        # http://localhost:3001
   ```

6. **Verify checks:**
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

## Separate Vercel Deployment
Create **two** Vercel projects pointing to the same Git repository:

| Project | Root Directory | Domain | Key Server Secrets |
| --- | --- | --- | --- |
| `alcamist-storefront` | `apps/storefront` | `alcamist.in` | `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `COURIER_WEBHOOK_TOKEN`, optional `TELEGRAM_*` |
| `alcamist-admin` | `apps/admin` | `admin.alcamist.in` | `SUPABASE_SERVICE_ROLE_KEY`, `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION` |

Configure webhooks after deployment:
- **Razorpay Dashboard webhook URL:** `https://alcamist.in/api/webhooks/razorpay` (events: `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`)
- **Shiprocket webhook URL:** `https://alcamist.in/api/webhooks/courier` (send shared token configured in `COURIER_WEBHOOK_TOKEN`)

## Ingredient Photography — Download Checklist & Licences

Real isolated transparent WebP photos for the hero could **not** be fetched automatically (`pexels.com` and `pixabay.com` returned `403 Forbidden`, and the 3 downloadable Unsplash photos inspected visually were dense full-frame piles/textures rather than isolated subjects). **The hero ingredient photo replacement is NOT yet complete.**

To finish it in 2 minutes:
1. Download high-resolution isolated photos (preferably on solid white or transparent backgrounds, free commercial license — avoid *Unsplash+* paid items) using the search links below:
   - **Aloe Vera:** [Unsplash Aloe Vera](https://unsplash.com/s/photos/aloe-vera) · [Pexels Aloe Slice](https://www.pexels.com/search/aloe%20vera%20slice/) · [Pixabay Aloe](https://pixabay.com/images/search/aloe%20vera%20slice/)
   - **Turmeric:** [Unsplash Turmeric](https://unsplash.com/s/photos/turmeric) · [Pexels Turmeric Root](https://www.pexels.com/search/turmeric%20root/) · [Pixabay Turmeric](https://pixabay.com/images/search/turmeric/)
   - **Alum / White Crystals:** [Unsplash White Crystal](https://unsplash.com/s/photos/white-crystal) · [Pexels Alum Stone](https://www.pexels.com/search/alum%20stone/) · [Pixabay Crystal](https://pixabay.com/images/search/quartz%20crystal/)
   - **Charcoal:** [Unsplash Charcoal](https://unsplash.com/s/photos/charcoal) · [Pexels Charcoal](https://www.pexels.com/search/black%20charcoal/) · [Pixabay Charcoal](https://pixabay.com/images/search/charcoal/)
2. Save them into **`scripts/ingredients-raw/`** using these exact base names (`.png`, `.webp`, `.jpg`, or `.jpeg`):
   - `aloe-leaf-a`, `aloe-leaf-b`, `aloe-slice`
   - `turmeric-root`, `turmeric-slice`, `turmeric-powder`
   - `crystal-shard-a`, `crystal-shard-b`
   - `charcoal-chunk-a`, `charcoal-chunk-b`
3. Run the optimizer (uses `sharp`, already installed):
   - If files are **already transparent PNG/WebP cutouts:** `npm run prepare:ingredients`
   - If files are **on a clean solid white background:** `npm run prepare:ingredients -- --cutout-white`
   *(Outputs trimmed, edge-defringed, mobile-sized transparent WebP files into `apps/storefront/public/ingredients/` and automatically updates `apps/storefront/src/lib/ingredient-photos.ts`.)*
4. Record each chosen photo's exact source URL and licence in the table below:

| Slot | Output File | Source URL | Photographer | Licence (commercial OK?) |
| --- | --- | --- | --- | --- |
| `aloe-leaf-a` | `/ingredients/aloe-leaf-a.webp` | *Pending user download* | — | — |
| `aloe-leaf-b` | `/ingredients/aloe-leaf-b.webp` | *Pending user download* | — | — |
| `aloe-slice` | `/ingredients/aloe-slice.webp` | *Pending user download* | — | — |
| `turmeric-root` | `/ingredients/turmeric-root.webp` | *Pending user download* | — | — |
| `turmeric-slice` | `/ingredients/turmeric-slice.webp` | *Pending user download* | — | — |
| `turmeric-powder` | `/ingredients/turmeric-powder.webp` | *Pending user download* | — | — |
| `crystal-shard-a` | `/ingredients/crystal-shard-a.webp` | *Pending user download* | — | — |
| `crystal-shard-b` | `/ingredients/crystal-shard-b.webp` | *Pending user download* | — | — |
| `charcoal-chunk-a` | `/ingredients/charcoal-chunk-a.webp` | *Pending user download* | — | — |
| `charcoal-chunk-b` | `/ingredients/charcoal-chunk-b.webp` | *Pending user download* | — | — |

## Go-Live Checklist
*(Will be expanded in Phase 5.)*
- [ ] Replace all `[PLACEHOLDER]` legal/seller/grievance details in `store_settings` and policy pages (legal review required)
- [ ] Verify or remove every product claim marked `needs_verification`
- [ ] Replace placeholder product photography in `product-images` bucket
- [ ] Remove/replace placeholder reviews and placeholder articles
- [ ] Switch Razorpay from test keys to live keys and verify webhook HMAC signature
- [ ] Configure Shiprocket pickup address, webhook token, and confirm live AWB creation
- [ ] Verify `apps/admin` returns `noindex, nofollow` and blocks non-admin accounts
- [ ] Verify RLS policies on the live Supabase project

---

## Build Log

> Entries are strictly chronological (oldest first) and append-only. Earlier entries are never rewritten or deleted.

### Step 1 — 2026-12-21 — Phase 1: Architecture decision & tooling check
- **What was done:** Confirmed empty workspace, checked installed CLI versions, verified current stable npm package versions and Next.js 16 / Tailwind v4 conventions (`proxy.ts` replacing `middleware.ts`, async `params`/`cookies`/`headers`, `@import "tailwindcss";` with `@tailwindcss/postcss`). Recorded the approved business context and architectural change to a **two-app npm workspaces monorepo**.
- **Files created or changed:** `README.md` (created).
- **Commands run:**
  - `Get-ChildItem -Force -Path "c:\Users\kusha\Desktop\ANTIGRAVITY\alcamist"` (confirmed empty)
  - `node -v; npm -v; pnpm -v; supabase --version; docker --version` (Node `v24.14.1`, npm `11.11.0`, pnpm `11.9.0`; `supabase` and `docker` not installed locally)
  - `npm view ...` for `next` (`16.5.3`), `react` (`19.3.1`), `tailwindcss` (`4.3.5`), `@supabase/supabase-js` (`2.120.1`), `@supabase/ssr` (`0.12.7`), `zod` (`4.6.7`), `vitest` (`5.1.2`), `@electric-sql/pglite` (`0.6.3`), `eslint` (`10.17.0`), `eslint-config-next@16.5.3` peerDeps (`typescript >=4.8.4 <6.1.0`), `typescript@5.9.3`, `framer-motion` (`15.0.3`), `zustand` (`5.1.0`), `lucide-react` (`1.94.0`).
- **Decisions made and why:**
  - Split into two separate apps (`apps/storefront` and `apps/admin`) with `packages/shared` and `supabase/` in one npm workspaces repo (no prior code existed, so no restructuring was required). This isolates admin attack surface, credentials, and SEO indexing from the customer storefront.
  - Pin `typescript` to `~5.9.3` because `npm view` showed latest `typescript` is `7.1.2`, which violates `eslint-config-next@16.5.3` peer dependency `<6.1.0`.
  - Use **PGlite** inside Vitest to execute real PostgreSQL migrations, triggers, transactional RPCs, and RLS policies locally since neither Docker nor Supabase CLI is installed.
  - Disable GST (`tax_enabled = false`) while keeping tax columns in `store_settings`; remove email collection/sending for now (guest phone-only checkout, tracking link on success page, optional Telegram alert behind `NotificationProvider`).
  - Prepaid Razorpay only (behind `PaymentGateway` interface); shipping free above ₹699, ₹60 below (editable in admin); all product claims marked `needs_verification`.
- **Test, lint and build results:** Not yet run (project scaffolding pending).
- **What you need to do manually:** Nothing yet for Step 1. (Later: create Supabase project, Razorpay test account, Shiprocket account, and two Vercel projects.)
- **What comes next:** Create root monorepo config, Supabase migrations/RLS/seed SQL, `packages/shared`, Phase 1 scaffolds for `apps/storefront` and `apps/admin`, and run Phase 1 automated tests + build.

### Step 2 — 2026-12-21 — Phase 1: Monorepo config, Supabase schema, RLS & seed SQL
- **What was done:** Created root npm workspaces configuration, strict TypeScript base config, Vitest config, `.gitignore`, PostgreSQL migrations (initial schema, constraints, triggers, atomic RPCs, RLS policies, guarded `product-images` storage bucket), and clearly labelled placeholder seed data for Alcamist's alum personal care catalog.
- **Files created or changed:**
  - `package.json`, `tsconfig.base.json`, `.gitignore`, `vitest.config.ts`
  - `supabase/migrations/20261221000001_initial_schema.sql`
  - `supabase/migrations/20261221000002_rls_and_storage.sql`
  - `supabase/seed.sql`
- **Commands run:** File writes only (install and tests executed in Step 4).
- **Decisions made and why:**
  - Kept `store_settings` as a singleton row (`id = 1`) holding editable shipping threshold (`69900` paise), flat shipping fee (`6000` paise), dormant tax settings (`tax_enabled = false`), and `[PLACEHOLDER]` India seller/grievance fields.
  - Enforced `stock_qty >= 0`, uppercase `order_number`, normalized 10-digit Indian mobile (`^[6-9][0-9]{9}$`), 6-digit PIN code (`^[1-9][0-9]{5}$`), and append-only `order_events` via `BEFORE UPDATE/DELETE` triggers.
  - Locked payment capture (`process_order_payment`), failure/refund handlers, monotonic courier scan ingestion (`record_courier_event`), and rate limiting (`check_rate_limit`) inside `SECURITY DEFINER` RPCs granted exclusively to `service_role`.
  - Guarded `storage.buckets` / `storage.objects` DDL inside an `IF EXISTS` check so migrations execute cleanly on both live Supabase and local PGlite test databases.
  - Flagged every seeded product claim (`Natural origin`, `Chemical-free`, `24-hour protection`, `Tan removal`, `Brightening`) as `needs_verification` and marked seeded reviews and guides as `is_placeholder = true`.
- **Test, lint and build results:** Verified in Step 4.
- **What you need to do manually:** Apply `20261221000001_initial_schema.sql`, `20261221000002_rls_and_storage.sql`, and optionally `seed.sql` to your Supabase project when ready; create your admin Auth user and insert its UUID into `public.user_roles` with `role = 'admin'`.
- **What comes next:** Implement `@alcamist/shared` and scaffold both Next.js apps (`apps/storefront` and `apps/admin`).

### Step 3 — 2026-12-21 — Phase 1: Shared package & two separate Next.js 16 apps
- **What was done:** Built `@alcamist/shared` with strictly separated browser-safe (`@alcamist/shared`) and server-only (`@alcamist/shared/server`) entrypoints. Scaffolded `apps/storefront` (warm earth/cream editorial theme tokens, Cormorant Garamond + DM Sans fonts, zero admin routes/links) and `apps/admin` (isolated private layout, `robots.txt` disallow all, `X-Robots-Tag: noindex, nofollow, noarchive` headers in both `next.config.ts` and Next.js 16 `src/proxy.ts`). Created separate `.env.example` files ensuring Razorpay/webhook secrets live only in storefront and Shiprocket secrets live only in admin.
- **Files created or changed:**
  - `packages/shared/`: `package.json`, `tsconfig.json`, `src/index.ts`, `src/constants.ts`, `src/money.ts`, `src/order-status.ts`, `src/validation.ts`, `src/types/database.ts`, `src/contracts/payment.ts`, `src/contracts/notification.ts`, `src/contracts/shipping.ts`, `src/server/index.ts`
  - `apps/storefront/`: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/api/health/route.ts`
  - `apps/admin/`: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/robots.ts`, `src/proxy.ts`, `src/app/api/health/route.ts`
  - `tests/shared.test.ts`, `tests/db-schema-rls.test.ts`
- **Commands run:**
  - `npm install` (added 441 packages, 0 vulnerabilities; transitive warning for `eslint@9.39.5`)
- **Decisions made and why:**
  - Removed unused `_request` parameter from `apps/admin/src/proxy.ts` to keep ESLint clean.
  - Added an automated test (`tests/shared.test.ts`) verifying zero server secret names, `process.env`, or `node:crypto` imports exist in any browser-safe file of `@alcamist/shared`.
- **Test, lint and build results:** See Step 4.
- **What you need to do manually:** Copy `apps/storefront/.env.example` and `apps/admin/.env.example` to `.env.local` inside each app once you have your Supabase project credentials.
- **What comes next:** Run full Phase 1 verification (typecheck, lint, tests, builds) and await approval for Phase 2.

### Step 4 — 2026-12-21 — Phase 1: Verification, import fix & build pass
- **What was done:** Executed typecheck, lint, automated Vitest + PGlite test suite, and production builds across all three workspaces. Caught and fixed a relative import typo in `packages/shared/src/money.ts` (`../types/database` → `./types/database`).
- **Files created or changed:** `packages/shared/src/money.ts` (fixed import path), `README.md` (appended Steps 2–4).
- **Commands run:**
  - Initial `npm run typecheck; npm run lint; npm test` → **typecheck exit 2, lint exit 2** (import path error in `packages/shared/src/money.ts`), **test exit 0** (`20 passed (20)` in `3.41s`; minor Vite warning on `vitest.config.ts` ESM syntax).
  - Re-run after fix: `npm run typecheck; npm run lint; npm run build` → **all exit 0**.
- **Decisions made and why:** Kept verification honest by documenting the initial TS2307 failure and re-run fix. Noted clearly that live Supabase Auth/Storage, Razorpay test mode, Shiprocket API, and Telegram alerts are not yet connected and will be wired in Phases 3–4.
- **Test, lint and build results:**
  - `npm test`: **PASS** — 2 test files, 20 tests passed (11 shared unit/security-boundary tests + 9 real PGlite PostgreSQL schema/RLS/atomic-payment/courier/rate-limit tests).
  - `npm run typecheck`: **PASS** (`@alcamist/shared`, `@alcamist/storefront`, `@alcamist/admin`).
  - `npm run lint`: **PASS** (zero errors, zero warnings).
  - `npm run build`: **PASS** (`@alcamist/shared`, `@alcamist/storefront`, `@alcamist/admin` built with Next.js 16.5.3 Turbopack; `apps/admin` generated `/robots.txt` and `Proxy (Middleware)`).
- **What you need to do manually:** Review Phase 1 architecture, schema, and placeholder seed data; optionally create your Supabase project and apply the SQL files before Phase 2/3 live integration. Confirm approval to proceed to **Phase 2 (Storefront & Cart)**.
- **What comes next:** Phase 2 — build the complete mobile-first Alcamist storefront (`apps/storefront`): DB-driven announcement bar, minimalist warm earth & cream editorial homepage, product cards with quick add & micro-animations, product detail pages with animated variant switching & claim verification labels, persisted Zustand slide-over cart with ₹699 free-shipping nudge, trust sections (Day 1–21 placeholder timeline, UGC/review cards, founder story placeholder, press strip placeholder, guides), and draft India policy pages.

### Step 5 — 2026-12-21 — Phase 2: Storefront catalog, PDP, persisted cart & policy drafts
- **What was done:** Built the mobile-first Alcamist storefront in `apps/storefront` using warm earth & cream editorial tokens, `Cormorant Garamond` + `DM Sans`, original inline SVG placeholder product artwork for every variant, DB-driven announcement bar, sticky header + mobile nav, animated Framer Motion slide-over cart (`transform`/`opacity` only, `MotionConfig reducedMotion="user"`), persisted Zustand cart with ₹699 free-shipping progress bar and multi-pack nudges, product pages with animated variant switching and `Needs verification` badges, Day 1–21 placeholder timeline, UGC/review proof cards, founder story & press strip placeholders, SEO guides with `Article` JSON-LD, `Product` JSON-LD, and draft India policy + grievance pages. Zero GST mentioned anywhere; zero links or references to `admin.alcamist.in`.
- **Files created or changed:**
  - `apps/storefront/src/lib/`: `supabase/server.ts`, `placeholder-data.ts`, `catalog.ts`, `cart-store.ts`, `use-hydrated.ts`
  - `apps/storefront/src/components/`: `MotionShell.tsx`, `ProductArtwork.tsx`, `AnnouncementBar.tsx`, `SiteHeader.tsx`, `CartDrawer.tsx`, `ProductCard.tsx`, `ProductDetailClient.tsx`, `HomeSections.tsx`, `SiteFooter.tsx`, `PolicyPageShell.tsx`
  - `apps/storefront/src/app/`: `layout.tsx`, `page.tsx`, `products/[slug]/page.tsx`, `guides/page.tsx`, `guides/[slug]/page.tsx`, `policies/privacy/page.tsx`, `policies/terms/page.tsx`, `policies/refunds/page.tsx`, `policies/shipping/page.tsx`, `contact/page.tsx`
- **Commands run:**
  - Initial `npm run typecheck; npm run lint; npm test; npm run build` → `typecheck` exit 0, `test` exit 0 (20/20), `build` exit 0 (15 SSG/static routes), **`lint` exit 1** (`react-hooks/set-state-in-effect` in `CartDrawer.tsx` and `SiteHeader.tsx`).
  - Added React 19 `useSyncExternalStore`-based `useHydrated()` hook and updated both components.
  - Re-run `npm run lint; npm run typecheck; npm run build:storefront` → **all exit 0**.
- **Decisions made and why:**
  - Used `useSyncExternalStore` instead of `useEffect(() => setHydrated(true))` to comply cleanly with React 19 / Next.js 16 lint rules and avoid cascading renders.
  - Kept Supabase read queries live-first with graceful typed fallback to clearly labelled placeholder catalog data only when `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are unset (so local preview and SSG builds succeed without fake credentials).
  - Used original minimalist SVG illustrations for all 8 variants until real photography is uploaded to Supabase Storage `product-images`.
- **Test, lint and build results:**
  - `npm run lint`: **PASS** (0 errors, 0 warnings).
  - `npm run typecheck`: **PASS** across all 3 workspaces.
  - `npm test`: **PASS** (20/20 tests passed).
  - `npm run build:storefront`: **PASS** (15 static/SSG routes generated).
- **What you need to do manually:** Add Supabase keys to `apps/storefront/.env.local` to switch catalog reads from preview fallback to your live database; upload real product photography to `product-images`.
- **What comes next:** Phase 3 — checkout, Razorpay payment gateway, HMAC webhooks, optional Telegram notifications, courier webhook (`/api/webhooks/courier`), and `/track-order`.

### Step 6 — 2026-12-21 — Phase 3: Checkout, Razorpay, webhooks, Telegram & order tracking
- **What was done:** Implemented server-authoritative guest checkout (phone required, no email collected, prepaid Razorpay only, tax off), Razorpay `PaymentGateway` adapter (official `POST https://api.razorpay.com/v1/orders` + HMAC-SHA256 verification), raw-body idempotent Razorpay webhook (`/api/webhooks/razorpay` calling `process_order_payment`, `mark_order_payment_failed`, `mark_order_refunded`), optional non-blocking Telegram `NotificationProvider`, shared-token courier webhook (`/api/webhooks/courier` — no "shiprocket" in URL), rate-limited `/api/orders/track` (order number + phone with privacy-safe projection), `/api/reviews` moderation submission, and `/checkout`, `/order-success`, and `/track-order` pages. Added `tests/payments-and-webhooks.test.ts` testing forged signatures, tampered checkout callbacks, mocked Razorpay order creation, silent Telegram degradation, and webhook auth guards.
- **Files created or changed:**
  - `apps/storefront/src/lib/`: `payments/razorpay.ts`, `notifications/telegram.ts`, `rate-limit.ts`
  - `apps/storefront/src/app/api/`: `checkout/create-order/route.ts`, `checkout/verify/route.ts`, `webhooks/razorpay/route.ts`, `webhooks/courier/route.ts`, `orders/track/route.ts`, `reviews/route.ts`
  - `apps/storefront/src/components/`: `CheckoutClient.tsx`, `TrackOrderClient.tsx`
  - `apps/storefront/src/app/`: `checkout/page.tsx`, `order-success/page.tsx`, `track-order/page.tsx`
  - `tests/payments-and-webhooks.test.ts`, `vitest.config.ts`
- **Commands run:**
  - Initial `npm run typecheck; npm run lint; npm test; npm run build:storefront` → `typecheck` exit 0, `lint` exit 0, `build:storefront` exit 0 (24 routes), **`test` exit 1** (Vitest lacked `@` path alias for `apps/storefront/src`).
  - Added `@` alias in `vitest.config.ts` and re-ran `npm test` → **exit 0 (27 passed)**.
- **Decisions made and why:**
  - API routes return explicit `503` JSON errors when Supabase service-role, Razorpay, or courier webhook env vars are absent — never silently faking payment verification.
  - Telegram alerts run inside `try/catch` after DB commit so a failed notification never rolls back a paid order.
  - `/api/orders/track` returns only minimal safe fields (no street address, raw phone, or internal notes).
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS**.
  - `npm run lint`: **PASS** (0 errors, 0 warnings).
  - `npm test`: **PASS** — 3 test files, **27/27 tests passed**.
  - `npm run build:storefront`: **PASS** (24 routes compiled cleanly).
- **What you need to do manually:** Add Supabase + Razorpay test-mode keys and a random `COURIER_WEBHOOK_TOKEN` to `apps/storefront/.env.local` (and optionally `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID`) to test live transactions.
- **What comes next:** Phase 4 — build the separate `apps/admin` operations dashboard with Supabase Auth login, server-verified admin role checks on every page/action, product/variant/inventory/image CRUD, promotions & shipping/tax settings, review moderation, fulfillment queue, and **clearly labelled Mock Shiprocket mode** alongside the real Shiprocket REST adapter.

### Step 7 — 2026-12-21 — Phase 4: Separate Admin App & Clearly Labelled Mock Shiprocket Mode
- **What was done:** Built the isolated `apps/admin` operations console with its own Supabase Auth login (`/login`, no public sign-up), server-verified admin role checks (`requireAdminPage` / `requireAdminOrThrow` reading `supabase.auth.getUser()` + `public.user_roles`), operations overview (`/`), fulfillment queue (`/orders` with AWB creation, manual sync, and mark delivered), products/variants/inventory + `product-images` bucket upload (`/products`), promotions & announcement bar manager (`/promotions`), review moderation queue (`/reviews`), and editable shipping threshold/fee + dormant GST tax settings + legal placeholders (`/settings`). Implemented `ShiprocketProvider` (official REST endpoints) alongside clearly labelled `MockShiprocketProvider` (`SHIPROCKET_MODE=mock`, default) so AWB & tracking flows can be exercised safely until Shiprocket credentials are ready. Added `tests/shipping-mock.test.ts`.
- **Files created or changed:**
  - `apps/admin/.env.example` (added `SHIPROCKET_MODE=mock`)
  - `apps/admin/src/lib/`: `auth.ts`, `shipping/shiprocket.ts`
  - `apps/admin/src/components/`: `AdminShell.tsx`, `LoginForm.tsx`
  - `apps/admin/src/app/`: `actions.ts`, `login/page.tsx`, `page.tsx`, `orders/page.tsx`, `products/page.tsx`, `promotions/page.tsx`, `reviews/page.tsx`, `settings/page.tsx`
  - `tests/shipping-mock.test.ts`
- **Commands run:**
  - `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**.
- **Decisions made and why:**
  - Defaulted `SHIPROCKET_MODE=mock` so the app visibly renders a **Mock Shiprocket Mode** banner and tags every simulated AWB (`MOCK-AWB-...`) and tracking event (`[MOCK]`).
  - Kept Razorpay secrets strictly out of `apps/admin` and Shiprocket credentials strictly out of `apps/storefront`.
  - When Supabase env vars are missing, `/login` shows a clean setup notice and protected routes redirect to `/login?reason=unconfigured` — auth is never bypassed.
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS**.
  - `npm run lint`: **PASS** (0 errors, 0 warnings).
  - `npm test`: **PASS** — 4 test files, **29/29 tests passed**.
  - `npm run build`: **PASS** — `apps/storefront` (24 routes) and `apps/admin` (9 routes + `/robots.txt` + `Proxy`).
- **What you need to do manually:** Add Supabase keys to `apps/admin/.env.local`, create your admin account in Supabase Auth, grant `role = 'admin'` in `public.user_roles`, and set `SHIPROCKET_MODE=live` + Shiprocket API credentials when ready.
- **What comes next:** Phase 5 — storefront SEO (`sitemap.ts`, `robots.ts`), two-app isolation & compliance audit tests, final build verification, and live local browser screenshots of both apps.

### Step 8 — 2026-12-21 — Phase 5: SEO, isolation audit & production server startup
- **What was done:** Added storefront `sitemap.xml` (`src/app/sitemap.ts`) and `robots.txt` (`src/app/robots.ts`) disallowing `/api/`, `/checkout`, and `/order-success`. Added `tests/storefront-isolation-audit.test.ts` automating checks that `apps/storefront` contains zero `/admin` routes/links, zero Shiprocket secrets, zero `GST` mentions, and zero email inputs on checkout/tracking, and that `apps/admin` disallows indexing and excludes Razorpay secrets. Verified full monorepo checks and launched both production servers locally (`http://localhost:3000` and `http://localhost:3001`) for live visual QA.
- **Files created or changed:**
  - `apps/storefront/src/app/sitemap.ts`, `apps/storefront/src/app/robots.ts`
  - `tests/storefront-isolation-audit.test.ts`
- **Commands run:**
  - `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**.
  - `npm run start --workspace=@alcamist/storefront` (daemon on `:3000`, ready in 511ms).
  - `npm run start --workspace=@alcamist/admin` (daemon on `:3001`, ready in 465ms).
- **Decisions made and why:**
  - Automated the two-app isolation, GST-off, and no-email constraints in Vitest so future edits cannot accidentally regress them.
  - Note: Core Web Vitals (LCP/CLS/INP) were designed for (inline SVG artwork, `next/font` `display: swap`, `transform`/`opacity`-only animations, static/SSG catalog pages), but live mobile Lighthouse scores are not yet measured on a deployed domain.
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS** across all 3 workspaces.
  - `npm run lint`: **PASS** (0 errors, 0 warnings).
  - `npm test`: **PASS** — 5 test files, **32/32 tests passed**.
  - `npm run build`: **PASS** — `apps/storefront` (26 routes incl. `/robots.txt` & `/sitemap.xml`) and `apps/admin` (9 routes + `/robots.txt` + `Proxy`).
- **What you need to do manually:** Configure `.env.local` in both apps, run the Supabase SQL migrations/seed, create your admin Auth user, run a Razorpay test-mode purchase end-to-end, deploy both Vercel projects, and verify mobile Lighthouse before go-live.
- **What comes next:** Review live local QA screenshots and complete the Go-Live Checklist before deploying.

### Step 9 — 2026-12-21 — Phase 5: Browser QA attempt & honest handoff
- **What was done:** Attempted browser QA and screenshot capture on `http://localhost:3000` and `http://localhost:3001` via the browser subagent. Connection failed because Chrome remote debugging is not active (`DevToolsActivePort` not found). Both production servers remain running locally for immediate manual inspection or re-running browser QA once Chrome remote debugging is enabled.
- **Files created or changed:** `README.md` (appended Step 9).
- **Commands run:** Browser subagent invocation (blocked before visiting any page; zero screenshots captured).
- **Decisions made and why:** Did not fake screenshots or attempt to bypass browser connection controls. Documented clearly what was tested for real, what was mocked, and what remains untested.
- **Test, lint and build results:** Unchanged from Step 8 (`typecheck` PASS, `lint` PASS, `32/32` tests PASS, both builds PASS).
- **What you need to do manually:** Enable remote debugging in Chrome (`chrome://inspect/#remote-debugging`) if you want automated screenshots captured, or open `http://localhost:3000` and `http://localhost:3001` directly. Complete `.env.local` setup and Supabase migrations for live end-to-end testing.
- **What comes next:** Capture screenshots once Chrome debugging is enabled, or proceed to live Supabase + Razorpay test-mode verification and Vercel deployment.

### Step 10 — 2026-12-21 — Visual Redesign Exploration: Two Apothecary Homepage Previews
- **What was done:** Built two distinct working homepage preview pages under `/preview/concept-a` (**Herbarium Monograph**) and `/preview/concept-b` (**Nocturnal Alembic**) exploring *"The Alchemist's Apothecary — from raw stone to skin"* while leaving the existing `/`, PDPs, cart, checkout, data, security, and admin logic unchanged. Both concepts include a scroll-driven raw phitkari crystal → roll-on morph (`useScroll`/`useTransform`, animating only `transform` and `opacity` with `prefers-reduced-motion` fallback), interactive `Nt`/`Al`/`Tu`/`Ch` periodic-table element tiles changing accent colour and ingredient monograph, numbered specimen catalog entries, chapters (`Stone`, `Formula`, `Ritual`, `Proof`), swipeable Day 01 → Day 21 Ritual Journal, and an interactive **Build your ritual** apothecary tray wired to the existing Zustand cart. Preview routes are disallowed in `robots.ts` and `metadata.robots`.
- **Files created or changed:**
  - `apps/storefront/src/components/apothecary/`: `elements.ts`, `CrystalArtwork.tsx`, `CrystalMorphStage.tsx`, `ElementTiles.tsx`, `RitualJournal.tsx`, `RitualTrayBuilder.tsx`, `ConceptSwitcher.tsx`, `ConceptA.tsx`, `ConceptB.tsx`
  - `apps/storefront/src/app/preview/`: `layout.tsx`, `concept-a/page.tsx`, `concept-b/page.tsx`
  - `apps/storefront/src/app/globals.css`, `apps/storefront/src/app/robots.ts`
- **Commands run:**
  - `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0** (`32/32` tests passed, 28 routes built).
  - Fixed `--font-mono` self-reference in `globals.css` by renaming the `IBM_Plex_Mono` CSS variable to `--font-plex-mono` and rebuilt storefront.
- **Decisions made and why:**
  - Scoped preview typography and routes under `/preview/*` (excluded from indexing) so the user can compare both concepts live before applying the winning direction site-wide.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`32/32`), `build:storefront` PASS (28 routes).
- **What you need to do manually:** Review `http://localhost:3000/preview/concept-a` and `http://localhost:3000/preview/concept-b` and choose which concept (or blend) to roll out to the rest of the storefront.
- **What comes next:** Apply the chosen concept across `/`, product pages, cart drawer, guides, checkout, tracking, and footer pages.

### Step 11 — 2026-12-21 — Storefront Redesign: Bright & Bold System (Site-Wide)
- **What was done:** Replaced all earlier muted/parchment styling and Concept A/B previews across `apps/storefront` with the vivid **bright and bold** colour system — Aloe `#00875A` (white text), Turmeric `#FF8A00` (black text), Natural `#1F5BFF` (white text), Charcoal `#6B2BD9` (white text), Body Deo Bar `#FF4D5A` (black text), Mouth Paste `#00C2B8` (black text), Lime promo accent `#B6F000` (black text), clean white `#FFFFFF`, and near-black `#0B0B0F`. Kept checkout, data, security, and admin logic unchanged. Removed `/preview/concept-a`, `/preview/concept-b`, and `src/components/apothecary/` cleanly. Rebuilt `ProductArtwork` with clean white cutout packaging on vivid gradient fields with soft ambient glows and realistic drop shadows (never white-on-white). Built full-screen scroll-morph `BoldHero` (crystal → roll-on with dynamic variant backdrop), big colour-blocked `ProductCard`s with **Quick Add + Buy Now** pills and gentle hover lift/tilt, DB-driven **lime promo marquee** (renders nothing when no admin promo is active), `Day 1–21` journey, founder story & press placeholders, reviews, guides, and matching PDP & Cart Drawer while keeping `/checkout` calm and distraction-free.
- **Files created or changed:**
  - Removed: `apps/storefront/src/app/preview/`, `apps/storefront/src/components/apothecary/`
  - Added: `apps/storefront/src/lib/brand-theme.ts`, `apps/storefront/src/components/BoldHero.tsx`
  - Updated: `globals.css`, `layout.tsx`, `page.tsx`, `robots.ts`, `AnnouncementBar.tsx`, `ProductArtwork.tsx`, `ProductCard.tsx`, `ProductDetailClient.tsx`, `HomeSections.tsx`, `SiteHeader.tsx`, `SiteFooter.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `TrackOrderClient.tsx`, `PolicyPageShell.tsx`, `order-success/page.tsx`, `guides/page.tsx`, `guides/[slug]/page.tsx`, `contact/page.tsx`, `policies/{privacy,refunds,shipping,terms}/page.tsx`
- **Commands run:**
  - Removed preview directories + scanned `apps/storefront/src` confirming zero leftover muted/beige classes (`espresso`, `terracotta`, `bg-cream`, `bg-sand`, etc.).
  - `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**.
  - Restarted storefront production server (`http://localhost:3000`).
- **Decisions made and why:**
  - Switched display typography to `Bricolage Grotesque` paired with `DM Sans` for bold modern contrast on vivid backdrops.
  - Restricted all animations strictly to `transform` and `opacity` with `prefers-reduced-motion` honoured everywhere (including pausing the lime marquee).
  - Kept `/checkout` deliberately calm (clean white + `#0B0B0F` + `#F4F5F7` summary) to preserve buyer trust and focus.
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS**.
  - `npm run lint`: **PASS** (0 errors, 0 warnings).
  - `npm test`: **PASS** — 5 test files, **32/32 tests passed**.
  - `npm run build`: **PASS** — `apps/storefront` (26 routes, no `/preview/*`) and `apps/admin` (9 routes + `/robots.txt` + `Proxy`).
- **What you need to do manually:** Inspect the live redesigned site at `http://localhost:3000`. Replace inline placeholder cutouts with final white-packaging studio cutouts when photography is ready, and configure `.env.local` for live Supabase + Razorpay testing.
- **What comes next:** Connect live credentials and complete the Go-Live Checklist before deploying both Vercel projects.

### Step 12 — 2026-12-21 — Full Responsive Audit & Mobile UX Hardening (Both Apps)
- **What was done:** Kept colours, fonts, and design unchanged while making both `apps/storefront` and `apps/admin` fully responsive across small phones through ultra-wide desktops (`320px`–`1920px`) plus short phone landscape viewports. Added `viewportFit: 'cover'` and `env(safe-area-inset-*)` padding in both apps, `overflow-x: clip` (preserving `position: sticky`) and `scroll-padding-top` so sticky headers never cover anchored headings. Made `BoldHero` compact and non-clipping on phones & landscape via `.hero-scroll-shell` / `.hero-sticky-frame`. Updated `CartDrawer` to `h-[100dvh]` with safe-area bottom padding so the Checkout button is always reachable. Enforced `>= 44px` touch targets across nav/menu buttons, variant pills, cart steppers, product card CTAs (stacking cleanly below `360px`), PDP actions, and admin actions. Upgraded every form input/select in both apps to `text-base` (`16px` — prevents iOS auto-zoom) with proper mobile keyboards (`inputMode="numeric"`, `autoComplete`, `autoCapitalize`, `pattern`). Scoped hover lift/tilt strictly to hover-capable devices (`[@media(hover:hover)]`). Added a mobile collapsible drawer (`AdminNav.tsx`) inside `apps/admin` so mobile/tablet admins can navigate and **Sign Out** (previously hidden below `lg`), plus wrapping/overflow fixes on admin orders, SKUs, AWBs, and file inputs. Added `tests/responsive-audit.test.ts`.
- **Files created or changed:**
  - Storefront: `layout.tsx`, `globals.css`, `SiteHeader.tsx`, `SiteFooter.tsx`, `BoldHero.tsx`, `CartDrawer.tsx`, `ProductCard.tsx`, `ProductDetailClient.tsx`, `CheckoutClient.tsx`, `TrackOrderClient.tsx`, `HomeSections.tsx`
  - Admin: `layout.tsx`, `globals.css`, `AdminNav.tsx` (new), `AdminShell.tsx`, `LoginForm.tsx`, `orders/page.tsx`, `products/page.tsx`, `promotions/page.tsx`, `reviews/page.tsx`, `settings/page.tsx`
  - Tests: `tests/responsive-audit.test.ts`
- **Commands run:**
  - `playwright` / Chrome `DevToolsActivePort` check → `playwright=False`, `DevToolsActivePort=False` (no browser automation attached for live pixel screenshots across widths).
  - `npm run typecheck; npm run lint; npm test; npm run build` → `typecheck` exit 0, `lint` exit 0, `build` exit 0, initial `test` exit 1 (over-broad regex in `responsive-audit.test.ts` matched `<label className="text-sm">`).
  - Tightened input regex to `/<input[^>]*text-sm/` and re-ran `npm test` → **exit 0 (38/38 tests passed)**.
  - Restarted both local servers (`http://localhost:3000` and `http://localhost:3001`).
- **Decisions made and why:** Used `overflow-x: clip` instead of `overflow-x: hidden` because `hidden` breaks `position: sticky` inside the desktop hero morph. Used `100dvh` instead of `100vh` for the cart drawer so mobile address bars never conceal the Checkout CTA.
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS** (all 3 workspaces).
  - `npm run lint`: **PASS** (0 errors, 0 warnings).
  - `npm test`: **PASS** — 6 test files, **38/38 tests passed**.
  - `npm run build`: **PASS** — `apps/storefront` (26 routes) and `apps/admin` (9 routes + `/robots.txt` + `Proxy`).
- **What you need to do manually:** Enable Chrome remote debugging (`chrome://inspect/#remote-debugging`) or install Playwright if you want automated multi-viewport screenshots captured; otherwise spot-check `http://localhost:3000` and `http://localhost:3001` in Chrome DevTools responsive mode across `320px`–`1920px` and phone landscape.
- **What comes next:** Visual spot-check on real mobile devices, `.env.local` live credential wiring, and Go-Live Checklist completion.

### Step 13 — 2026-12-21 — Hero Variant Ingredient Visuals
- **What was done:** Added animated ingredient visuals around the hero crystal and roll-on without altering any other page, colour, layout, or logic. Created `HeroIngredients.tsx` with clean original inline SVG illustrations for all four variants: **Aloe Vera** (fresh aloe leaves & gel slices), **Turmeric** (roots, cut slices & powder mound), **Natural** (small raw phitkari crystal shards), and **Charcoal** (textured charcoal chunks). Old pieces fade and drift out while new pieces slide and scale in from the sides with a slight stagger and then float gently. Layered pieces both behind (`z-0`) and in front (`z-20`, `pointer-events-none`) along the outer perimeter of the product stage so they never cover the product label, hero copy (`z-20`), or buttons. Secondary pieces hide on phones (`hidden sm:block`) with smaller sizing. Animates only `transform` and `opacity` and honours `prefers-reduced-motion`. Because SVGs are inline, there is zero image network flicker; documented the drop-in swap point for future supplied transparent PNG/WebP images + preloading.
- **Files created or changed:**
  - `apps/storefront/src/components/HeroIngredients.tsx` (new)
  - `apps/storefront/src/components/BoldHero.tsx` (mounted back/front ingredient layers & reinforced stacking order)
- **Commands run:**
  - `npm run typecheck; npm run lint; npm test; npm run build:storefront` → **all exit 0**.
  - Restarted storefront production server (`http://localhost:3000`).
- **Decisions made and why:** Used inline original SVG illustrations instead of external stock URLs so assets render instantaneously without flicker, licensing risk, or broken links while staying ready for transparent PNG/WebP replacements.
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS** (all 3 workspaces).
  - `npm run lint`: **PASS** (0 errors, 0 warnings).
  - `npm test`: **PASS** — 6 test files, **38/38 tests passed**.
  - `npm run build:storefront`: **PASS** (26 routes).
- **What you need to do manually:** Live browser testing across phone, tablet, and laptop viewports remains unexecuted here because neither Playwright nor Chrome remote debugging is available (`playwright=False`, `DevToolsActivePort=False`). Spot-check variant switching at `http://localhost:3000` on phone, tablet, and desktop widths; optionally supply transparent PNG/WebP ingredient cutouts later.
- **What comes next:** Final device QA, live `.env.local` credential setup, and Vercel deployment.

### Step 14 — 2026-12-21 — Real Ingredient Photo Pipeline (Blocked on Stock Downloads)
- **What was done:** Attempted to source and download real licensed ingredient photographs from Unsplash, Pexels, and Pixabay. `pexels.com` and `pixabay.com` returned `403 Forbidden` (bot protection — not bypassed). Downloaded 3 candidate Unsplash photos (`photo-1666818398897-381dd5eb9139`, `photo-1560713269-4e9527797b8f`, `photo-1632734825563-e180215f0c90`) into scratch and inspected all 3 visually: rejected all 3 because they are dense full-frame piles/textures/cliffs rather than isolated roots, slices, powder, or charcoal chunks suitable for fringe-free cutouts. Cleaned up the rejected scratch files. Built the complete drop-in pipeline instead: `apps/storefront/public/ingredients/`, `scripts/ingredients-raw/`, `scripts/prepare-ingredients.mjs` (using installed `sharp` to trim, optionally flood-fill/defringe solid white backgrounds, resize to max `640px`, output transparent WebP, and auto-update `src/lib/ingredient-photos.ts`), and updated `HeroIngredients.tsx` to preload and render real WebP photos automatically once present.
- **Files created or changed:**
  - `apps/storefront/public/ingredients/README.txt`
  - `apps/storefront/src/lib/ingredient-photos.ts`
  - `scripts/prepare-ingredients.mjs`
  - `package.json` (added `prepare:ingredients` script)
  - `apps/storefront/src/components/HeroIngredients.tsx`
  - `README.md` (added Ingredient Photography download checklist + licence table + Step 14)
- **Commands run:**
  - `Invoke-WebRequest` probe → Pexels `403`, Pixabay `403`, Unsplash CDN reachable.
  - Downloaded and visually inspected 3 Unsplash candidates → rejected and removed.
  - `typecheck`, `lint`, `test`, `build:storefront` run next.
- **Decisions made and why:** Did **not** substitute drawings and claim the photo replacement was done; marked every entry in `INGREDIENT_PHOTO_PATHS` as `null` and documented the exact download checklist and licences table so the user can supply real commercial-licensed photos cleanly.
- **Test, lint and build results:**
  - `npm run prepare:ingredients`: **PASS** (`0/10 real photos configured`, awaiting user downloads).
  - `npm run typecheck --workspace=@alcamist/storefront`: **PASS**.
  - `npm run lint --workspace=@alcamist/storefront`: **PASS** (0 errors, 0 warnings).
  - `npm test`: **PASS** — 6 test files, **38/38 tests passed**.
  - `npm run build:storefront`: **PASS** (26 routes).
- **What you need to do manually:** Download the 10 isolated ingredient photos into `scripts/ingredients-raw/`, run `npm run prepare:ingredients` (or with `-- --cutout-white`), and fill in the source URLs/licences in `README.md`.
- **What comes next:** Run final checks after wiring the loader and wait for the real ingredient photographs to be added.

### Step 15 — 2026-12-21 — Live Performance Audit & Mobile Speed Optimization
- **What was done:** Benchmarked the live Vercel deployment (`https://project-alcamist-store-kk.vercel.app/`) over HTTPS (brotli, IPv4) before touching code. Identified 4 real bottlenecks: (1) `framer-motion` (`164.6 KB` raw / `60.1 KB` brotli) bundled eagerly on every page, (2) `zod` (`108.6 KB` raw / `33.0 KB` brotli) leaked into `/` via the `@alcamist/shared` barrel export, (3) Vercel serverless functions executing in `iad1` (US East) instead of `bom1` (Mumbai), and (4) `/checkout` prerendered as cacheable instead of `no-store`. Fixed all 4 without changing design or features: added zero-zod subpath exports (`@alcamist/shared/money`, `/constants`, `/order-status`), replaced `framer-motion` in the storefront with GPU-composited pure CSS `transform`/`opacity` animations (`prefers-reduced-motion` respected) + zero-re-render `rAF` scroll morph in `BoldHero`, made `HomeSections` and `ProductCard` Server-Rendered (tiny `ProductCardActions` island), lazy-loaded `CartDrawer` only when opened (`CartDrawerLoader`), deferred secondary ingredient photo preloads (`600ms`), trimmed `next/font` weights (`Bricolage Grotesque`: `700, 800`; `DM Sans`: `400, 500, 700`), wrapped `catalog.ts` reads in React `cache()` with lean `.select()` columns and `revalidate = 300`, added `images.formats: ['image/avif', 'image/webp']`, enforced `force-dynamic` + `private, no-store` headers on `/checkout`, `/order-success`, `/track-order`, and `/api/*`, and pinned both apps to `"regions": ["bom1"]` via `vercel.json`.
- **Files created or changed:**
  - `packages/shared/package.json`, `vitest.config.ts`
  - `apps/storefront/vercel.json` (new), `apps/admin/vercel.json` (new), `apps/storefront/next.config.ts`
  - `apps/storefront/src/app/`: `globals.css`, `layout.tsx`, `page.tsx`, `checkout/page.tsx`, `products/[slug]/page.tsx`, `guides/page.tsx`, `guides/[slug]/page.tsx`
  - `apps/storefront/src/lib/catalog.ts`
  - `apps/storefront/src/components/`: `CartDrawerLoader.tsx` (new), `ProductCardActions.tsx` (new), `CartDrawer.tsx`, `BoldHero.tsx`, `HeroIngredients.tsx`, `HomeSections.tsx`, `ProductCard.tsx`, `ProductDetailClient.tsx`, `SiteHeader.tsx`, `TrackOrderClient.tsx`; deleted `MotionShell.tsx`
- **Commands run:**
  - Live baseline benchmark (`bench.mjs` via IPv4) → `293.7 KB` brotli JS (`897.6 KB` raw), `bom1::iad1`, `/checkout` `PRERENDER`.
  - Chunk inspection → confirmed `framer-motion` (`164.6 KB` raw) and `zod` (`108.6 KB` raw).
  - `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0** (`38/38` tests passed).
  - `git commit` (`d6c75de`) + `git push origin main` → Vercel auto-redeployed.
  - Re-ran `bench.mjs` + warm TTFB probe against live site.
- **Decisions made and why:** Kept Razorpay script loading strictly inside `CheckoutClient.tsx` on submit (already zero bytes on `/` and PDPs). Left `framer-motion` out of all client bundles (Turbopack tree-shakes unused packages cleanly).
- **Test, lint and build results (Before vs After live):**
  - JS wire weight on `/`: `293.7 KB` → **`194.3 KB` (`-34%`, 12 → 9 files)**
  - JS raw weight on `/`: `897.6 KB` → **`609.5 KB` (`-32%`)**
  - Total static assets on `/`: `377.6 KB` → **`278.5 KB` (`-26%`)**
  - Origin/function region: `bom1::iad1` → **`bom1::bom1` (Mumbai)**
  - Warm TTFB `/guides`: `352 ms` → **`84 ms`**
  - Warm TTFB `/products/crystal-roll-on-stick`: `90 ms (STALE)` → **`90 ms (HIT)`**
  - `/checkout`: `509 ms (PRERENDER)` → **`115 ms (bom1::bom1, private, no-store)`**
  - `/track-order`: `305 ms (iad1, no-store)` → **`103 ms (bom1::bom1, private, no-store)`**
  - `typecheck`, `lint`, `test` (`38/38`), `build`: **PASS**.
- **What you need to do manually:** Confirm your Supabase project region is also **Mumbai (`ap-south-1`)** in Supabase Dashboard → Settings → General. Run PageSpeed Insights / Lighthouse on mobile to measure actual LCP, INP, and CLS scores (not directly measurable here without Chrome/Playwright). Optionally uninstall unused `framer-motion` from `apps/storefront/package.json` later.
- **What comes next:** Run PageSpeed Insights on mobile and complete Supabase env + real ingredient photo setup.

### Step 16 — 2026-12-21 — Fix Mobile Animations (Scroll Morph, Ingredients & Scroll Reveals)
- **What was done:** Diagnosed why animations showed on laptop but not on phones and fixed every root cause without re-adding `framer-motion`:
  1. **Scroll morph disabled on `< 1024px`:** `BoldHero.tsx` bailed out when `window.innerWidth < 1024`, the crystal wrapper had `hidden lg:flex`, and `globals.css` turned `.hero-scroll-shell` / `.hero-sticky-frame` into static blocks below `1024px`. Enabled the sticky scroll morph on all portrait phones and tablets (`128svh` compact track; collapses sticky only on ultra-short landscape `max-height: 500px`).
  2. **Mobile address-bar jump:** Switched `scrollable` calculation from `window.innerHeight` to `hero.offsetHeight - frame.offsetHeight` (`svh`) so URL-bar collapse on iPhone Safari / Android Chrome doesn't jump the morph.
  3. **iOS Safari `@keyframes` `calc()` issue:** Replaced `rotate(calc(var(--ing-rot) - 6deg))` with explicit `--ing-from-rot` and `--ing-to-rot` variables in `HeroIngredients.tsx` and `globals.css`, plus `will-change: transform, opacity`.
  4. **Missing scroll reveals:** Added tiny zero-dependency `ScrollReveal.tsx` (`IntersectionObserver`, `transform`+`opacity` only, instant visible fallback under `prefers-reduced-motion`) wrapping `ProductCard` and `HomeSections` journey/review blocks.
  5. **Touch feedback:** Added `:active` press scale feedback on cards, variant pills, and buttons so interactions respond on touch screens.
- **Files created or changed:**
  - `apps/storefront/src/components/ScrollReveal.tsx` (new)
  - `apps/storefront/src/components/`: `BoldHero.tsx`, `HeroIngredients.tsx`, `ProductCard.tsx`, `ProductCardActions.tsx`, `HomeSections.tsx`
  - `apps/storefront/src/app/globals.css`
- **Commands run:**
  - `npm run typecheck; npm run lint; npm test; npm run build:storefront` → **all exit 0** (`38/38` tests passed).
  - Committed and pushed to `origin main` to redeploy on Vercel.
- **Decisions made and why:** Kept hero artwork compact on phones (`185px`–`215px` wide, tighter padding) so headline, swatches, buttons, and crystal→roll-on morph fit comfortably inside one portrait viewport (`360–430px`).
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`38/38`), `build:storefront` PASS (25 routes).
- **What you need to do manually:** Re-open `https://project-alcamist-store-kk.vercel.app/` on iPhone Safari / Android Chrome after Vercel finishes deploying (hard-refresh if cached). Note that iOS "Reduce Motion" / Low Power Mode intentionally disables CSS animations (we honour `prefers-reduced-motion`). Physical device verification at `360–430px` could not be performed here because Chrome remote debugging / Playwright is not installed.
- **What comes next:** Confirm mobile animations on your phone and add real ingredient photos + Supabase env vars when ready.

### Step 17 — 2026-12-23 — Brand Rename: Alcamist → ALUMIST
- **What was done:** Renamed all customer- and admin-facing brand labels from `Alcamist` / `ALCAMIST` to **`ALUMIST`** across `@alcamist/shared` (`BRAND_NAME`), `apps/storefront` (header/footer via `BRAND_NAME`, all 5 product packaging SVG labels in `ProductArtwork.tsx`, metadata, Product/Article JSON-LD, policy drafts, contact/track-order copy, Razorpay checkout modal name, Telegram alert header, placeholder catalog/SEO strings), `apps/admin` (login heading, overview subtitle, uploaded image default alt text), and `supabase/` (`store_settings.brand_name` default + `seed.sql`). Kept internal workspace scopes (`@alcamist/*`), CSS class prefixes, GitHub repo name (`project_alcamist_kk`), localStorage cart key, and fallback URLs unchanged to avoid breaking imports or deployments.
- **Files created or changed:**
  - `packages/shared/src/constants.ts`
  - `apps/storefront/src/`: `components/{ProductArtwork,CheckoutClient,TrackOrderClient,HomeSections,PolicyPageShell}.tsx`, `lib/{placeholder-data,notifications/telegram}.ts`, `app/{track-order,contact,guides,guides/[slug],products/[slug],policies/privacy,policies/refunds,policies/shipping,policies/terms}/page.tsx`
  - `apps/admin/src/`: `components/LoginForm.tsx`, `app/{page.tsx,actions.ts}`
  - `supabase/migrations/20261221000001_initial_schema.sql`, `supabase/seed.sql`
- **Commands run:**
  - `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0** (`38/38` tests passed).
  - Committed and pushed to `origin main`; restarted local servers (`:3000` and `:3001`).
- **Decisions made and why:** Left internal `@alcamist/*` workspace names and fallback domains untouched so no monorepo, Vercel, or cart-persistence links break.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`38/38`), `build` PASS (`storefront` 25 routes, `admin` 9 routes + `/robots.txt` + `Proxy`).
- **What you need to do manually:** If your live Supabase database already ran migration 1, run `UPDATE public.store_settings SET brand_name = 'ALUMIST' WHERE id = 1;` in SQL Editor (and update product/article SEO titles if seeded). Update Vercel custom domain / project display names whenever you're ready.
- **What comes next:** Confirm live `ALUMIST` redeploy on Vercel and continue with Supabase env vars + real ingredient photos.

### Step 18 — 2026-12-23 — Separate Care Guides (Blogs) Section from Footer
- **What was done:** Fixed the visual merge where the dark `#0B0B0F` **Care Guides** section sat flush on top of the dark `#0B0B0F` footer. Switched the Care Guides section to crisp white (`bg-white text-[#0B0B0F]`) with a subtle hairline divider above it (`border-t border-black/10`, separating it cleanly from Reviews), updated the eyebrow pill (`bg-[#B6F000]`) and `All Guides` button (`bg-[#0B0B0F] text-white`) for strong contrast, and added a crisp lime top border (`border-t-4 border-[#B6F000]`) to `SiteFooter.tsx` so the footer boundary stands out sharply on every page.
- **Files created or changed:** `apps/storefront/src/components/HomeSections.tsx`, `apps/storefront/src/components/SiteFooter.tsx`.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm run build:storefront` → **all exit 0**. Committed and pushed to `origin main`; restarted local storefront (`http://localhost:3000`).
- **Decisions made and why:** Kept all approved brand colours unchanged while breaking up the two adjacent dark blocks.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `build:storefront` PASS (25 routes).
- **What you need to do manually:** Hard-refresh `http://localhost:3000` to confirm the separated bands.
- **What comes next:** Continue adding real ingredient cutouts and Supabase env vars when ready.

### Step 19 — 2026-12-23 — Instagram Reels & YouTube Shorts in Reviews Section
- **What was done:** Added a click-to-play vertical `9:16` **Reels & YouTube Shorts** strip inside the **Reviews** section right above the written review cards. Supports parsing YouTube Shorts (`youtube.com/shorts/...`, `youtu.be/...`, `watch?v=...`) into privacy-friendly `youtube-nocookie.com` embeds + lightweight `i.ytimg.com` thumbnails, and Instagram Reels (`instagram.com/reel/...`) into official embed URLs. Uses a facade pattern so **zero iframes load on initial page paint** (protects mobile speed/LCP). Swipeable horizontal snap row on phones/tablets → 4-column grid on desktop. Seeded with 4 clearly labelled **Placeholder** slots (no fabricated creators or reviews). Added unit tests in `tests/social-videos.test.ts`.
- **Files created or changed:**
  - `apps/storefront/src/lib/social-videos.ts` (new)
  - `apps/storefront/src/components/SocialVideoReviews.tsx` (new)
  - `apps/storefront/src/components/HomeSections.tsx`
  - `tests/social-videos.test.ts` (new)
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. Committed and pushed to `origin main`; restarted local storefront (`http://localhost:3000`).
- **Decisions made and why:** Kept the video list in `social-videos.ts` so zero breaking Supabase migration is needed right now; easy to move into a `social_videos` DB table managed in Admin later if desired.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 test files), `build:storefront` PASS (25 routes).
- **What you need to do manually:** Paste your real published Instagram Reel / YouTube Shorts URLs into `apps/storefront/src/lib/social-videos.ts` (replacing `url: ''`, `creatorHandle`, `caption`, and setting `isPlaceholder: false`).
- **What comes next:** Drop in real creator Reels/Shorts URLs and ingredient photos when ready.

### Step 20 — 2026-12-23 — Independent Carousels for Reels/Shorts & Written Reviews
- **What was done:** Turned both **Reels & YouTube Shorts** (`SocialVideoReviews.tsx`) and **Written Reviews** (`WrittenReviewsCarousel.tsx`, new) into independent scroll-snap carousels inside the **Reviews** section so visitors can toggle through all videos and all written reviews separately. Removed the 3-review display cap (`slice(0, 3)`) so every approved review is reachable. Each carousel has its own `44px` Prev/Next buttons, live slide counter (`X of N`), clickable dot indicators, wrap-around navigation, ARIA carousel roles, touch swipe, and `prefers-reduced-motion` instant scroll. Advancing the video carousel automatically stops any playing embed so off-screen audio doesn't linger.
- **Files created or changed:**
  - `apps/storefront/src/components/WrittenReviewsCarousel.tsx` (new)
  - `apps/storefront/src/components/SocialVideoReviews.tsx`
  - `apps/storefront/src/components/HomeSections.tsx`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. Committed and pushed to `origin main`; restarted local storefront (`http://localhost:3000`; admin stays stopped as requested).
- **Decisions made and why:** Used native horizontal scroll-snap + `scrollTo` instead of a carousel library to keep mobile JS tiny and smooth on touch devices.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 test files), `build:storefront` PASS (25 routes).
- **What you need to do manually:** Refresh `http://localhost:3000` and try both carousels independently.
- **What comes next:** Add real Reel/Short URLs, ingredient cutout photos, and live Supabase/Razorpay credentials when ready.

### Step 21 — 2026-12-23 — Reorder Reviews Directly Below Product Lineup
- **What was done:** Moved the **Reviews** section (both independent carousels: Reels/YouTube Shorts + Written Reviews) directly below the **Product Lineup** section with a crisp `border-t border-black/10` divider, ahead of **Day 1–21 Journey**, **Founder Story**, and **Care Guides**. New visual band rhythm: Hero → Product Lineup (white) → Reviews (white, hairline separated) → Day 1–21 (`#0B0B0F`) → Founder Story (`#FF4D5A`) → Care Guides (white) → Footer (`#0B0B0F`, lime top border).
- **Files created or changed:** `apps/storefront/src/components/HomeSections.tsx`.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm run build:storefront` → **all exit 0**. Committed and pushed to `origin main`; restarted local storefront (`http://localhost:3000`).
- **Decisions made and why:** Placing social proof right beneath the product lineup puts Reels/Shorts and reviews directly in the buyer decision flow while alternating light/dark/coral bands cleanly below.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `build:storefront` PASS (25 routes).
- **What you need to do manually:** Refresh `http://localhost:3000` to inspect the updated section order.
- **What comes next:** Paste real creator Reel/Short links, add real ingredient photos, and connect live Supabase/Razorpay keys.

### Step 22 — 2026-12-23 — Remove All Placeholders, Add 7 Full Guides, FAQs & Hide Empty Social Sections
- **What was done:**
  - Replaced all placeholder copy across hero, all 3 products, and all 8 variants with factual, non-medical descriptions (`Potassium alum (phitkari)`, `Solid mineral stick`, `Contains natural alum salt`, `Rinse-out oral care`, `Made in India`), explicitly noting potassium alum **is** a mineral salt containing aluminium (zero `"chemical-free"`, `"aluminium-free"`, `"24-hour"`, `"tan removal"`, `"brightening"`, or cure claims).
  - Replaced `apps/storefront/src/lib/placeholder-data.ts` with `apps/storefront/src/lib/store-data.ts` and `apps/storefront/src/lib/articles-data.ts` (7 full editorial guides, **614–714 words each**), expanding both existing guides and adding 5 new ones (`potassium-alum-vs-antiperspirant`, `what-is-potassium-alum-phitkari`, `how-to-patch-test-mineral-care`, `alum-oral-care-safety-guide`, `building-a-minimal-daily-routine`). Upgraded `guides/[slug]/page.tsx` to render headings, bold/italic text, blockquotes, bullet lists, and numbered lists cleanly with zero extra dependencies.
  - Updated **Day 1–21 Routine** with practical daily steps, an explicit **7–10 day patch-test note**, and an explicit **"stop using immediately if irritation occurs"** line.
  - Replaced the placeholder Founder Story and `"SLOT 01–04"` Press box with an authentic **About ALUMIST** brand story and **What We Stand For** principles card (zero invented founder bio, quotes, or press logos).
  - Cleared `SOCIAL_REVIEW_VIDEOS` to `[]` and seeded `reviews` empty; filtered `getApprovedReviews()` to `.eq('is_placeholder', false)` and hid the entire homepage **Reviews** section, **Reels & Shorts** carousel, and PDP **Customer Reviews** section whenever zero real approved items exist.
  - Added an accessible zero-JS `<details>` FAQ accordion + Shipping & Returns summary on the homepage and a dedicated `/faq` route (added to footer and `sitemap.xml`).
  - Rewrote **Privacy Policy** (DPDP Act 2023 notice), **Terms of Service**, **Refund & Return Policy**, **Shipping Policy**, and **Contact & Grievance Details** (Consumer Protection E-Commerce Rules 2020 48-hour acknowledgement / 1-month redressal SLAs) with a calm lawyer-review note and zero `[PLACEHOLDER]` brackets. Missing seller/legal contact fields default to `''` and are omitted from display until provided by the merchant.
  - Updated `supabase/seed.sql` and added idempotent migration `supabase/migrations/20261223000001_remove_placeholders.sql` to clean existing Supabase databases without deleting real customer reviews. Disabled the legacy `FIRST10` sample promotion in seed/migration.
  - Added minor wording cleanup in `apps/admin/src/app/products/page.tsx` and `apps/admin/src/app/reviews/page.tsx`.
  - Updated `tests/db-schema-rls.test.ts` to run `20261223000001_remove_placeholders.sql`, verify zero prohibited/placeholder claims in seeded products, verify 7 published guides, and insert temporary approved/pending review rows inside the test suite to continue verifying RLS isolation.
- **Article & Compliance Sources (used for factual accuracy — zero text copied):**
  - PubChem (NIH), Potassium Alum / Aluminum Potassium Sulfate (`CID 24856` anhydrous; dodecahydrate `CAS 7784-24-9` / `CID 62667`) — https://pubchem.ncbi.nlm.nih.gov/compound/24856
  - DrugBank, Potassium Alum — https://go.drugbank.com/salts/DBSALT002630
  - American Academy of Dermatology (AAD), *How to test skin care products* (7–10 day forearm/elbow patch test) — https://www.aad.org/public/everyday-care/skin-care-secrets/routine/test-skin-care-products
  - MedlinePlus (NIH), Emergency/poisoning guidance context — https://medlineplus.gov/poisoning.html
  - NCBI / PMC references on potassium alum oral-care rinses & aluminium clearance considerations — https://pubmed.ncbi.nlm.nih.gov/
  - Ministry of Electronics and Information Technology (MeitY), *Digital Personal Data Protection Act, 2023* — https://www.meity.gov.in/
  - Department of Consumer Affairs, *Consumer Protection (E-Commerce) Rules, 2020* (Grievance Officer, 48-hour acknowledgement, 1-month redressal) — https://consumeraffairs.gov.in/
- **Files created or changed:**
  - `apps/storefront/src/lib/articles-data.ts` (new), `apps/storefront/src/lib/store-data.ts` (new), `apps/storefront/src/lib/placeholder-data.ts` (deleted)
  - `apps/storefront/src/lib/catalog.ts`, `apps/storefront/src/lib/social-videos.ts`
  - `apps/storefront/src/components/{BoldHero,HomeSections,ProductDetailClient,SiteFooter,PolicyPageShell,WrittenReviewsCarousel,SocialVideoReviews}.tsx`
  - `apps/storefront/src/app/{page,sitemap,contact/page,faq/page,guides/page,guides/[slug]/page}.tsx`
  - `apps/storefront/src/app/policies/{privacy,terms,refunds,shipping}/page.tsx`
  - `apps/admin/src/app/{products,reviews}/page.tsx`
  - `packages/shared/src/constants.ts`
  - `supabase/seed.sql`, `supabase/migrations/20261223000001_remove_placeholders.sql` (new)
  - `tests/db-schema-rls.test.ts`
  - `README.md`
- **Commands run:**
  - `git grep` audits across `apps/`, `packages/`, `supabase/` (zero leftover `[PLACEHOLDER]`, `SLOT 0`, `needs verification`, `24-hour`, `tan removal`, `brightening`, or draft tags in runtime code or `seed.sql`; historical migration `20261221000001_initial_schema.sql` overridden by `20261223000001_remove_placeholders.sql`).
  - `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**.
- **Decisions made and why:** Kept the approved **bright & bold** design system and zero-`framer-motion` architecture untouched. Left `seller_legal_name`, `seller_address`, `support_phone`, `grievance_officer_name`, and `grievance_officer_contact` empty rather than inventing details or leaving brackets, and requested those 5 values from the merchant in one consolidated message.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 test files, including PGlite schema + new migration + RLS checks), `build:storefront` PASS (31 routes/pages including `/faq` and 7 guides), `build:admin` PASS (9 routes + `/robots.txt` + `Proxy`). **Not verified locally against live Supabase** (no `.env.local` in workspace) or in a visual browser session (no Playwright/Chrome DevTools port available).
- **What you need to do manually:**
  1. Provide the 5 missing seller/legal values (legal entity name, registered business address, customer support phone + hours, Grievance Officer name, Grievance Officer contact) so they can be added to `store_settings`, `seed.sql`, and policy pages.
  2. Run `supabase/migrations/20261223000001_remove_placeholders.sql` in your live Supabase SQL Editor (and update `store_settings` via Admin → Settings once values are ready).
  3. Have a qualified Indian lawyer review the 4 policy pages and Contact/Grievance details before commercial launch.
  4. Add real published Reel/Short URLs to `apps/storefront/src/lib/social-videos.ts` and approve real customer reviews in Admin → Reviews when available (both sections stay completely hidden until then).
- **What comes next:** Insert your legal/seller details as soon as you reply, apply the Supabase migration to your live database, and drop in real ingredient photos/video reviews when ready.

### Step 23 — 2026-12-23 — Replace Third Product With Alum Spray Deo (Pack of 2)
- **What was done:** Kept **Crystal Roll-On Stick** and **Alum Body Deo Bar** unchanged, and replaced the third product (**Alum Mouth Paste**) with **Alum Spray Deo** (`/products/alum-spray-deo`, category `spray-deo`, default variant **`Pack of 2 (2 × 100ml)`** `ALC-SP-PK2-200`, plus `Single Bottle (100ml)` `ALC-SP-SGL-100`).
  - Added clean white cutout spray bottle SVG artwork (single bottle and overlapping Pack of 2) in `ProductArtwork.tsx`, reusing the approved turquoise (`#00C2B8`) theme in `brand-theme.ts`. Kept `'mouth-paste'` fallback support in `ProductCategory`, `brand-theme.ts`, and `ProductArtwork.tsx` strictly for backwards compatibility with any historical rows.
  - Updated `CartDrawer.tsx` empty-bag text and Pack of 2 upgrade nudge (`ALC-SP-SGL-100` → `/products/alum-spray-deo`).
  - Updated homepage intro, **Day 1–21 Routine**, **About ALUMIST**, **FAQs** (homepage + `/faq`), **Guides** listing, **Refund Policy**, and **Terms of Service** to describe **Alum Spray Deo** (external use, 2–3 mists from ~15 cm, avoid eyes/broken skin).
  - Replaced `alum-oral-care-safety-guide` with **`alum-spray-deo-vs-roll-on-stick`** (**645 words**), and updated `what-is-potassium-alum-phitkari`, `how-to-patch-test-mineral-care`, and `building-a-minimal-daily-routine` (all 7 guides **639–714 words**).
  - Updated `supabase/seed.sql` and added idempotent migration `supabase/migrations/20261223000002_replace_mouth_paste_with_spray_deo.sql` (expands `products_category_check`, updates product #3 + variants, deletes old oral-care guide slug, upserts updated 7 guides).
  - Updated `tests/db-schema-rls.test.ts` to apply all 3 migrations in order before seeding.
- **Files created or changed:**
  - `packages/shared/src/types/database.ts`
  - `apps/storefront/src/lib/{brand-theme,store-data,articles-data}.ts`
  - `apps/storefront/src/components/{ProductArtwork,CartDrawer,HomeSections}.tsx`
  - `apps/storefront/src/app/{page,faq/page,guides/page,policies/refunds/page,policies/terms/page}.tsx`
  - `supabase/seed.sql`, `supabase/migrations/20261223000002_replace_mouth_paste_with_spray_deo.sql` (new)
  - `tests/db-schema-rls.test.ts`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 files, including PGlite test of all 3 migrations + seed + RLS), `build:storefront` PASS (31 routes including `/products/alum-spray-deo` and `/guides/alum-spray-deo-vs-roll-on-stick`), `build:admin` PASS (9 routes + `/robots.txt` + `Proxy`).
- **What you need to do manually:** Run `supabase/migrations/20261223000002_replace_mouth_paste_with_spray_deo.sql` in your live Supabase SQL Editor (after `20261223000001_remove_placeholders.sql` if not yet run), and confirm actual net volume/pricing/ingredients for Alum Spray Deo.
- **What comes next:** Add seller/legal entity details once provided, confirm live Supabase sync, and add real product photos when ready.

### Step 24 — 2026-12-23 — Add Dedicated Day 1–21 Routine (`/routine`) and About (`/about`) Pages
- **What was done:**
  - Created dedicated **`/routine`** page (`apps/storefront/src/app/routine/page.tsx`) with all 21 individual days organized into 3 bright & bold weekly sections (`Week 1 · Days 1–7`, `Week 2 · Days 8–14`, `Week 3 · Days 15–21`), jump links, explicit 7–10 day patch-test banner, and explicit "stop using immediately if irritation occurs" line. Pure Server Component (zero client JS).
  - Created dedicated **`/about`** page (`apps/storefront/src/app/about/page.tsx`) covering why potassium alum (*phitkari*), how it works, our four principles (no `"chemical-free"` / `"aluminium-free"` or medical claims), the three-product lineup, and India origin/seller details when configured. Zero invented founder name, biography, quotes, or press logos.
  - Added **`Full Day 1–21 Guide →`** button in the homepage **Day 1–21 Routine** section and **`Read About ALUMIST →`** button in the **About ALUMIST** section (`HomeSections.tsx`), matching existing pill button styles and `>= 44px` touch targets.
  - Linked both `/routine` and `/about` in `SiteFooter.tsx` (`Explore`) and `apps/storefront/src/app/sitemap.ts`.
- **Files created or changed:**
  - `apps/storefront/src/app/routine/page.tsx` (new)
  - `apps/storefront/src/app/about/page.tsx` (new)
  - `apps/storefront/src/components/{HomeSections,SiteFooter}.tsx`
  - `apps/storefront/src/app/sitemap.ts`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**.
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 files), `build:storefront` PASS (33 routes including `/routine` and `/about`).
- **What you need to do manually:** Share your real founder name/bio if you would like personal founder details added to `/about` later, plus the 5 seller/legal details for footer/policies/`store_settings`.
- **What comes next:** Add founder/seller details once provided and confirm live Vercel deployment.

### Step 25 — 2026-12-23 — Unhide Empty Reviews Preview, Add Routine & Founder Photos, Replace Buy Now With Add to Cart (Uncommitted)
- **What was done:**
  - Unhid the **Reviews** section directly below **Product Lineup** using neutral empty preview carousels (`ReviewsPreviewCarousels.tsx`) when zero real videos/reviews exist—no invented names, handles, quotes, or star ratings. Real data automatically replaces the preview frames once added.
  - Generated 5 editorial photographs (`image-generator`), inspected visually, and optimized to WebP via `sharp` inside `apps/storefront/public/images/`:
    - `routine/day-01.webp` (960×720, 46 KB)
    - `routine/day-07.webp` (960×720, 29 KB)
    - `routine/day-14.webp` (960×720, 49 KB)
    - `routine/day-21.webp` (960×720, 23 KB)
    - `founder-preview.webp` (800×1067, 35 KB)
  - Wired all 4 routine photos into the homepage **Day 1–21 Routine** cards (`HomeSections.tsx`) and `/routine` milestone strip + weekly banners (`routine/page.tsx`) using `next/image`.
  - Added the founder photo preview frame (`Founder Photo · Preview`) to the **About ALUMIST** section (`HomeSections.tsx`) and `/about` hero (`about/page.tsx`) with zero invented founder name or biography.
  - Removed **`Buy Now` / `Buy ·`** buttons across `BoldHero.tsx`, `ProductCardActions.tsx`, and `ProductDetailClient.tsx` and replaced them with **`Add to Cart`** buttons.
- **Files created or changed:**
  - `apps/storefront/public/images/founder-preview.webp` (new)
  - `apps/storefront/public/images/routine/day-{01,07,14,21}.webp` (new)
  - `apps/storefront/src/components/ReviewsPreviewCarousels.tsx` (new)
  - `apps/storefront/src/components/{BoldHero,HomeSections,ProductCard,ProductCardActions,ProductDetailClient}.tsx`
  - `apps/storefront/src/app/{routine/page,about/page}.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 files), `build:storefront` PASS (33 routes).
- **What you need to do manually:** Review locally at `http://localhost:3000` (check `/`, `/routine`, `/about`, and product cards/PDPs), replace preview founder photo and empty Reviews frames when real assets/reviews are ready, and tell me explicitly when to commit.
- **What comes next:** Await user review and explicit commit approval.

### Step 26 — 2026-12-23 — Add Floating Back-to-Top Button (Uncommitted)
- **What was done:** Added `apps/storefront/src/components/BackToTopButton.tsx` and mounted it globally in `apps/storefront/src/app/layout.tsx`. Positioned in the bottom-right corner with mobile safe-area insets (`48×48px` touch target), lime `#B6F000` fill with `#0B0B0F` border (inverts on hover), fades/slides in using only `transform` and `opacity` once scrolled past `300px`, stays `pointer-events-none` when hidden, and respects `prefers-reduced-motion`.
- **Files created or changed:**
  - `apps/storefront/src/components/BackToTopButton.tsx` (new)
  - `apps/storefront/src/app/layout.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 files), `build:storefront` PASS (33 routes).
- **What you need to do manually:** Refresh `http://localhost:3000`, scroll down past `300px`, and test the bottom-right arrow button.
- **What comes next:** Await user review and explicit commit approval.

### Step 27 — 2026-12-24 — Remove Founder Photo & Remove Day 1–21 From Navbar (Uncommitted)
- **What was done:**
  - Removed the preview founder photo (`founder-preview.webp` + `Founder Photo · Preview` badge) from both the homepage **About ALUMIST** section (`HomeSections.tsx`) and `/about` (`about/page.tsx`), and deleted the unused image file. Both now keep strictly company, product, and principle content with a clean 2-column layout on `/` and full-width hero on `/about`.
  - Removed the **Day 1–21** navigation link from both desktop and mobile menus in `SiteHeader.tsx` (leaving `Shop`, `Guides`, and `Track Order`, plus `Contact & Grievance` on mobile). The `/routine` page and homepage section button remain intact.
- **Files created or changed:**
  - `apps/storefront/src/components/{HomeSections,SiteHeader}.tsx`
  - `apps/storefront/src/app/about/page.tsx`
  - `apps/storefront/public/images/founder-preview.webp` (deleted)
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`42/42` across 7 files), `build:storefront` PASS (33 routes).
- **What you need to do manually:** Refresh `http://localhost:3000` and `/about` to verify the updated header and About ALUMIST layout.
- **What comes next:** Await user review and explicit commit approval.

### Step 28 — 2026-12-25 — Switch Active Gateway to Cashfree, Add Single Contact Email, Remove Unused `framer-motion` (Uncommitted)
- **What was done:**
  - Implemented `CashfreeGateway` (`apps/storefront/src/lib/payments/cashfree.ts`) strictly from official Cashfree PG docs (`cashfree.com/docs`):
    - `POST {base}/orders` (`https://sandbox.cashfree.com/pg/orders` or `https://api.cashfree.com/pg/orders`) with headers `x-client-id`, `x-client-secret`, `x-api-version: 2025-01-01`
    - `GET {base}/orders/{order_id}/payments` for authoritative server-side payment reconciliation (never trusting browser redirect/modal alone)
    - Webhook signature verification: `Base64(HMAC-SHA256(x-webhook-timestamp + rawBody, CASHFREE_SECRET_KEY))` using constant-time compare against `x-webhook-signature`
    - Stores merchant `order_id` (`ALC-...`, 3–45 chars) in `orders.gateway_order_id` and Cashfree `cf_payment_id` in `orders.gateway_payment_id` (`cf_order_id` logged in `order_events.metadata`)
  - Kept Razorpay code (`razorpay.ts`, `/api/webhooks/razorpay`) dormant and switchable via `PAYMENT_GATEWAY=cashfree | razorpay` (`apps/storefront/src/lib/payments/index.ts`).
  - Added `/api/webhooks/cashfree` handling `PAYMENT_SUCCESS_WEBHOOK`, `PAYMENT_FAILED_WEBHOOK`, `PAYMENT_USER_DROPPED_WEBHOOK`, and `REFUND_STATUS_WEBHOOK`, calling the existing atomic PostgreSQL RPCs (`process_order_payment`, `mark_order_payment_failed`, `mark_order_refunded`).
  - Updated `CheckoutClient.tsx` to load Cashfree JS SDK v3 (`https://sdk.cashfree.com/js/v3/cashfree.js`) ONLY on `/checkout` (`redirectTarget: '_modal'`), handling return URL, closed window, failed, and pending states with server-side reconciliation via `/api/checkout/verify`.
  - Converted `/order-success` to `force-dynamic`, performing server-side status lookup and Cashfree payment reconciliation before rendering `Order Confirmed` / `Under Review` / `Checking Your Payment` / `Payment Not Completed`.
  - Added idempotent migration `supabase/migrations/20261225000001_cashfree_and_contact_email.sql` (adds `store_settings.support_email` defaulted to `'contactalumist@gmail.com'`, sets `orders.payment_gateway` default to `'cashfree'`, allows `order_events.source = 'cashfree_webhook'`, and updates all 3 payment RPCs).
  - Removed unused `framer-motion` from `apps/storefront/package.json`.
  - Wired single contact email `contactalumist@gmail.com` (`store_settings.support_email` with `NEXT_PUBLIC_CONTACT_EMAIL` fallback) as `mailto:` links across Footer, Contact page, and all 4 policy pages, plus editable field in Admin → Settings. Zero customer email collection or outbound emails added.
  - Replaced all `"Razorpay"` wording on public pages with `"secure online payment"` (and Cashfree Payments processor disclosure in policy pages).
  - Updated `apps/storefront/.env.example` separating public keys from server-only secrets.
  - Expanded tests to **47 passing tests** (added Cashfree signature, order creation, payment reconciliation, forged webhook `400`, PGlite Cashfree `pending → failed → paid → duplicate → refunded` lifecycle + `cashfree_webhook` event source + `support_email`, and public Razorpay-free wording audit).
- **Files created or changed:**
  - `packages/shared/src/{constants,validation,types/database,contracts/payment,server/index}.ts`
  - `apps/storefront/src/lib/payments/{cashfree,index,reconcile,razorpay}.ts`
  - `apps/storefront/src/app/api/webhooks/cashfree/route.ts` (new)
  - `apps/storefront/src/app/api/checkout/{create-order,verify}/route.ts`
  - `apps/storefront/src/app/{order-success,about,faq,contact,policies/{privacy,refunds,shipping,terms}}/page.tsx`
  - `apps/storefront/src/components/{CheckoutClient,CartDrawer,HomeSections,ProductDetailClient,SiteFooter}.tsx`
  - `apps/storefront/src/lib/{catalog,store-data}.ts`
  - `apps/storefront/package.json`, `apps/storefront/.env.example`
  - `apps/admin/src/app/{settings/page,actions}.ts`
  - `supabase/migrations/20261225000001_cashfree_and_contact_email.sql` (new)
  - `tests/{payments-and-webhooks,db-schema-rls,storefront-isolation-audit}.test.ts`
  - `README.md`
- **Commands run:** `npm uninstall framer-motion --workspace=@alcamist/storefront`; `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed** (per earlier instruction: wait for explicit user approval before committing/pushing).
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (`0 errors`, 1 minor warning cleaned in `cashfree.ts`), `test` PASS (`47/47` across 7 files), `build:storefront` PASS (33 routes including `/api/webhooks/cashfree`), `build:admin` PASS (9 routes + `/robots.txt` + `Proxy`).
- **What you need to do manually:** Follow the Cashfree sandbox setup & live testing walkthrough (run migration `20261225000001_cashfree_and_contact_email.sql` in Supabase, add Cashfree sandbox env vars in Vercel, register webhook URL `/api/webhooks/cashfree`, approve commit/push when ready).
- **What comes next:** Confirm whether to clean up the dormant `mouth-paste` fallback alias, approve commit/push, and walk through live Cashfree sandbox testing step by step.

### Step 29 — 2026-12-26 — Make Product Card Variant & Pack Chips Selectable (Uncommitted)
- **What was done:**
  - Added pure selection helpers in `apps/storefront/src/lib/product-card-selection.ts` (`getInitialVariant`, `resolveSelectedVariant`, `selectVariantById`, `getAdjacentInStockVariantId`, `getCardTags`, `buildProductHref`, `buildCartItemFromVariant`).
  - Kept `ProductCard.tsx` as a Server Component shell (`ScrollReveal`) wrapping a small client island `ProductCardInteractive.tsx` (zero `framer-motion`).
  - Made every variant/pack chip a real keyboard-accessible `<button role="radio">` (`role="radiogroup"`, `aria-checked`, `aria-disabled`, `disabled` for out-of-stock, `ArrowLeft`/`ArrowRight` navigation skipping out-of-stock items, `>= 44px` touch targets, colour swatch dots on Roll-On chips, visible focus ring).
  - Roll-On Stick chips cross-fade card backdrop colour (`alcamist-backdrop-out`, GPU `opacity` only, `prefers-reduced-motion` compliant), swap artwork & label (`alcamist-pdp-swap`, `transform` + `opacity` only) matching hero colours (`Natural` `#1F5BFF`, `Aloe Vera` `#00875A`, `Turmeric` `#FF8A00`, `Charcoal` `#6B2BD9`).
  - Body Deo Bar (`Single Bar`, `Pack of 3`) and Spray Deo (`Single`, `Pack of 2`) chips swap pack artwork, price, MRP, and `% Off` discount badge live.
  - Deduplicated ingredient tags and benefit pills case-insensitively (`getCardTags`) so `Potassium Alum (Phitkari)` renders **once, not twice**.
  - Wired both image and title links to `/products/[slug]?variant=<sku>`, and added `ProductDetailQueryWrapper.tsx` inside `<Suspense>` in `apps/storefront/src/app/products/[slug]/page.tsx` so PDP pre-selects the exact variant while staying SSG/ISR (`revalidate = 300`).
  - `Add to Cart` adds the currently selected variant (`qty: 1`); checkout pricing remains strictly server-verified.
  - Added 6 unit tests in `tests/product-card-selection.test.ts` (default selection, hero colour parity, variant/pack switching, out-of-stock blocking + keyboard arrow skipping, ingredient deduplication, cart item + PDP link builders).
- **Files created or changed:**
  - `apps/storefront/src/lib/product-card-selection.ts` (new)
  - `apps/storefront/src/components/{ProductCardInteractive,ProductDetailQueryWrapper}.tsx` (new)
  - `apps/storefront/src/components/{ProductCard,ProductDetailClient}.tsx`
  - `apps/storefront/src/app/{globals.css,products/[slug]/page.tsx}`
  - `tests/product-card-selection.test.ts` (new)
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (0 errors, 0 warnings), `test` PASS (`53/53` across 8 files), `build:storefront` PASS (33 routes; `/products/[slug]` remains SSG/ISR `5m`). **Not visually tested in a real browser viewport** (no Playwright/Chrome DevTools port in this environment); responsive audit tests + `min-h-[44px]`/`flex-wrap` rules verified in code.
- **What you need to do manually:** Test clicking/tapping chips across phone, tablet, and laptop widths at `http://localhost:3000`, verify clicking image/title opens the pre-selected variant on the PDP, and confirm Add to Cart shows the right variant in the bag drawer.
- **What comes next:** Await user review and explicit commit/push approval.

### Step 30 — 2026-12-27 — Align Storefront With Official 5-Variant Lineup Poster (Rename Natural → Crystal, Add Rose) (Uncommitted)
- **What was done:**
  - Saved and optimized the client's official 5-variant lineup poster at `apps/storefront/public/images/alumist-lineup-poster.webp` (`900×1200`, `157 KB` WebP) without altering packaging or labels, and rendered it via `next/image` on the homepage below the product cards.
  - Added the 5th Roll-On Stick variant: **Rose** (`22222222-2222-4222-8222-222222222209`, SKU `ALC-RO-ROS-60`, starting values `₹449` / MRP `₹549`, stock `35`, vivid rose `#D61F69` backdrop with white text, `sort_order: 4`).
  - Renamed **`Natural` → `Crystal`** to match the printed bottle label (`CRYSTAL`), keeping UUID `22222222-2222-4222-8222-222222222201` and SKU `ALC-RO-NAT-60` unchanged for foreign-key and order-history compatibility; shifted `Charcoal` to `sort_order: 5`.
  - Updated `brand-theme.ts` (`HERO_ROLL_ON_SWATCHES` now 5 swatches: `aloe`, `turmeric`, `crystal`, `rose`, `charcoal`; `natural` kept as fallback alias), `ingredient-photos.ts` (`rose-bloom`, `rose-petal`), `HeroIngredients.tsx` (added `crystal` / `rose` ingredient visuals), and `ProductArtwork.tsx` (tinted translucent crystal dome gradients over matte white base for all 5 variants).
  - Updated copy across `BoldHero.tsx`, `store-data.ts`, `articles-data.ts` (3 articles), `faq/page.tsx`, `about/page.tsx`, `routine/page.tsx`, and `supabase/seed.sql`.
  - Added idempotent migration `supabase/migrations/20261227000001_add_rose_rename_crystal.sql` to update the live database cleanly.
  - Updated `tests/product-card-selection.test.ts` (5 variants, `Crystal`, `Rose` `#D61F69`, keyboard OOS skip) and `tests/db-schema-rls.test.ts` (runs `20261226000001` and `20261227000001`, verifies all 9 variants and exact roll-on order).
- **Files created or changed:**
  - `apps/storefront/public/images/alumist-lineup-poster.webp` (new)
  - `supabase/migrations/20261227000001_add_rose_rename_crystal.sql` (new)
  - `apps/storefront/src/lib/{brand-theme,ingredient-photos,store-data,articles-data}.ts`
  - `apps/storefront/src/components/{BoldHero,HeroIngredients,ProductArtwork}.tsx`
  - `apps/storefront/src/app/{page,faq/page,about/page,routine/page}.tsx`
  - `supabase/seed.sql`
  - `tests/{product-card-selection,db-schema-rls}.test.ts`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS (all 3 workspaces), `lint` PASS (`0 errors`, 1 existing benign warning on `apps/admin/src/components/LoginForm.tsx:45`), `test` PASS (`54/54` across 8 files), `build:storefront` PASS (33 routes; `/` and `/products/[slug]` stay SSG/ISR `5m`). **Not visually tested in a real browser** (no Playwright/Chrome DevTools port in this environment).
- **What you need to do manually:**
  1. Run `supabase/migrations/20261227000001_add_rose_rename_crystal.sql` in the Supabase SQL Editor (`alumist-store1`).
  2. Confirm Rose's starting price (`₹449`), MRP (`₹549`), and stock (`35`)—adjust in Admin → Products & Stock if needed.
  3. Approve commit/push explicitly when ready.
- **What comes next:** Verify `/` locally on `http://localhost:3000`, apply the SQL migration, and await user confirmation on Rose pricing and next instructions.

### Step 31 — 2026-12-27 — Update Brief: Razorpay Active, Manual Local Delivery, PIN Codes, Resend Merchant Alerts, Telegram Removed (Uncommitted)
- **What was done:**
  1. **Payments (`PAYMENT_GATEWAY=razorpay` active, Cashfree dormant):**
     - Switched default active gateway in `apps/storefront/src/lib/payments/index.ts` to `'razorpay'`; kept Cashfree code intact and switchable via `PAYMENT_GATEWAY=cashfree`.
     - Added official Razorpay `GET https://api.razorpay.com/v1/orders/{order_id}/payments` reconciliation in `razorpay.ts` alongside `POST /v1/orders`, Basic Auth, checkout signature check (`HMAC-SHA256(order_id|payment_id, RAZORPAY_KEY_SECRET)`), and raw-body webhook HMAC (`X-Razorpay-Signature`).
     - Updated `/api/checkout/verify` and `/order-success` to verify signatures and reconcile server-side via the same idempotent atomic RPC (`process_order_payment`).
     - Updated `/api/webhooks/razorpay` (and dormant `/api/webhooks/cashfree`) to trigger send-once merchant email alerts on `paid`, `needs_review`, and `refunded` without affecting payment/stock/order state on email failure.
     - Loaded Razorpay script strictly on `/checkout`; public pages say `"secure online payment"` with zero gateway names.
  2. **Manual local delivery (`SHIPPING_MODE=manual`):**
     - Added `getShippingMode()` / `isManualShippingMode()` defaulting to `'manual'` in `apps/admin/src/lib/shipping/shiprocket.ts`; kept Shiprocket code present but inactive.
     - Added `confirmed` and `returned` statuses plus `delivery_person_name`, `delivery_person_phone`, `expected_delivery_time` columns and atomic monotonic RPC `record_manual_order_status` (never backwards after `delivered` / `returned`; `cancelled` can only move to `returned`).
     - Rebuilt `apps/admin/src/app/orders/page.tsx` with **Active Queue (paid)** vs **Pending & Failed** tabs, one-click status buttons + optional note, delivery person form (shown on `/track-order`), hidden AWB/label/"mock" UI in manual mode, **Printable Packing Slip** (`/orders/[id]/packing-slip`), and prefilled **"Send update on WhatsApp"** link.
  3. **Serviceable PIN codes:**
     - Added `serviceable_pincodes` table seeded with standard Delhi postal block (`110001`–`110097`), `/api/pincode/check` endpoint, cart drawer checker, checkout inline check blocking unserved PINs, server-side `422` enforcement in `/api/checkout/create-order`, and `/pincodes` admin CRUD page.
     - Unserved message is strictly `"We don't deliver to this PIN code yet"`. Zero city names on public pages; replaced `"ships across India"` with neutral wording (`"Free delivery above ₹699"`).
  4. **Alerts (Resend email + Admin panel; Telegram completely removed):**
     - Deleted `apps/storefront/src/lib/notifications/telegram.ts` and removed all Telegram env vars, docs refs, and tests from app/shared/test files.
     - Added provider-neutral `EmailProvider` interface, official Resend REST adapter (`POST https://api.resend.com/emails` with `Authorization: Bearer`, `User-Agent`, `Idempotency-Key`), and `notification_logs` table with unique `idempotency_key` for exact send-once alerts to `MERCHANT_ALERT_EMAIL` (default `contactalumist@gmail.com`). Alert emails omit full street addresses. Failures log cleanly and never block orders.
     - Added `/api/orders/summary` (admin-verified) polled every 30s by `AdminNav.tsx` for the live new-orders badge plus optional browser notification & Web Audio chime toggles, and added an **Alerts** panel on the Admin Overview showing paid, needs_review, refunded orders, and failed/skipped email notifications.
  5. **Customer success page & public copy:**
     - Added `OrderSuccessActions.tsx` with **Copy Order Number**, **Copy Tracking Link**, and **Share on WhatsApp** buttons.
     - Updated `BRAND_NAME` to `'Alumist'`, kept `contactalumist@gmail.com` in one place (`store_settings.support_email` / `DEFAULT_CONTACT_EMAIL`), and aligned all 4 policies, FAQ, About, and articles with manual delivery, serviceable PIN codes, prepaid-only, and zero gateway/city/Telegram wording.
- **Files created or changed:**
  - Migration: `supabase/migrations/20261227000002_update_brief_manual_razorpay_alerts.sql` (new), `supabase/seed.sql`
  - Shared: `packages/shared/src/{constants,order-status,validation,types/database,contracts/notification,server/index}.ts`
  - Storefront: `apps/storefront/src/lib/notifications/{email/resend,email/index,merchant-alerts}.ts` (new), deleted `telegram.ts`, `apps/storefront/src/lib/payments/{index,razorpay,reconcile}.ts`, `apps/storefront/src/app/api/{pincode/check,checkout/create-order,checkout/verify,orders/track,webhooks/razorpay,webhooks/cashfree}/route.ts`, `apps/storefront/src/components/{CheckoutClient,CartDrawer,OrderSuccessActions,TrackOrderClient}.tsx`, `apps/storefront/src/app/{order-success,about,faq,policies/{privacy,refunds,shipping,terms}}/page.tsx`, `apps/storefront/src/lib/{store-data,articles-data}.ts`, `apps/storefront/.env.example`
  - Admin: `apps/admin/src/lib/shipping/shiprocket.ts`, `apps/admin/src/app/{page,actions,orders/page,orders/[id]/packing-slip/page,pincodes/page,api/orders/summary/route}.ts(x)`, `apps/admin/src/components/{AdminNav,AdminShell,PrintButton}.tsx`, `apps/admin/.env.example`
  - Tests: `tests/{payments-and-webhooks,storefront-isolation-audit,shared,shipping-mock,db-schema-rls}.test.ts`
  - Docs: `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS (all 3 workspaces), `lint` PASS (`0 errors`, 1 existing benign warning on `apps/admin/src/components/LoginForm.tsx:45`), `test` PASS (`57/57` across 8 files), `build:storefront` PASS (34 routes), `build:admin` PASS (12 routes).
- **Official docs verified:**
  - Razorpay Orders API (`POST https://api.razorpay.com/v1/orders`, `GET /v1/orders/{order_id}/payments`, `X-Razorpay-Signature` raw-body HMAC-SHA256, `order_id|payment_id` checkout signature).
  - Resend REST API (`POST https://api.resend.com/emails`, `Authorization: Bearer`, `User-Agent`, `Idempotency-Key` 24h dedup).
- **What you need to do manually:**
  1. Run `supabase/migrations/20261227000001_add_rose_rename_crystal.sql` (if not run yet) and `supabase/migrations/20261227000002_update_brief_manual_razorpay_alerts.sql` in Supabase SQL Editor (`alumist-store1`).
  2. Set Razorpay test keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`), `PAYMENT_GATEWAY=razorpay`, `RESEND_API_KEY`, `EMAIL_FROM`, `MERCHANT_ALERT_EMAIL`, and `ADMIN_APP_URL` in storefront env vars (and `SHIPPING_MODE=manual`, `STOREFRONT_PUBLIC_URL` in admin env vars).
  3. Register Razorpay webhook URL `https://<your-storefront-domain>/api/webhooks/razorpay` with events `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`.
  4. Approve commit/push explicitly when ready.
- **What comes next:** Apply both SQL migrations in Supabase, configure test-mode Razorpay + Resend env vars, verify a test order end to end, and wait for explicit approval before committing.

### Step 32 — 2026-12-27 — Replace Vector Packaging With 7 Official Real Product Photos (Uncommitted)
- **What was done:**
  - Optimized all 7 supplied real product photographs using `sharp` (unaltered bottles, boxes, and labels) into `apps/storefront/public/images/products/`:
    - `roll-on-aloe.webp` (`622×700`, `34.3 KB`)
    - `roll-on-crystal.webp` (`750×796`, `38.7 KB`)
    - `roll-on-charcoal.webp` (`724×592`, `46.3 KB`)
    - `roll-on-rose.webp` (`800×686`, `42.8 KB`)
    - `roll-on-turmeric.webp` (`876×700`, `54.8 KB`)
    - `body-deo-bar.webp` (`900×900`, `82.9 KB`)
    - `spray-deo.webp` (`900×900`, `102.6 KB`)
  - Added `apps/storefront/src/lib/product-photos.ts` (`getProductPhotoPath(category, variantTitle)`).
  - Updated `apps/storefront/src/components/ProductArtwork.tsx` to render the real WebP photos via `next/image` inside rounded framed stages with soft radial glow, grounded shadow, and crisp multi-pack pills (`Pack of 3` / `Pack of 2`) — automatically updating **Hero, Product Cards (including chip switching), Product Detail Pages, and Cart Drawer**.
  - Added `priority` loading strictly on hero (`BoldHero.tsx`) and PDP (`ProductDetailClient.tsx`) images, and compact `sizes="80px"` on cart thumbnails (`CartDrawer.tsx`).
- **Also fixed prior to this step (logged here chronologically):**
  - Tightened `canAdvanceFulfillmentStatus` (`packages/shared/src/order-status.ts`) and `record_manual_order_status` (`supabase/migrations/20261227000002_update_brief_manual_razorpay_alerts.sql`) so **only a `delivered` order may become `returned`** (`cancelled` and `returned` are terminal; `delivered` never moves backwards).
  - Guarded `supabase/migrations/20261227000001_add_rose_rename_crystal.sql` with `IF EXISTS (SELECT 1 FROM public.products ...)` and removed `"across India"` from its SEO text; verified fresh DB and existing DB (run twice) cleanly in PGlite with zero data loss.
- **Files created or changed:**
  - `apps/storefront/public/images/products/*.webp` (7 new files)
  - `apps/storefront/src/lib/product-photos.ts` (new)
  - `apps/storefront/src/components/{ProductArtwork,BoldHero,ProductDetailClient,CartDrawer}.tsx`
  - `packages/shared/src/order-status.ts`
  - `supabase/migrations/{20261227000001_add_rose_rename_crystal,20261227000002_update_brief_manual_razorpay_alerts}.sql`
  - `tests/{shared,db-schema-rls}.test.ts`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (`0 errors`, `0 warnings`), `test` PASS (`57/57` across 8 files), `build:storefront` PASS (34 routes). **Not visually tested in a real browser** (no Playwright/Chrome DevTools port in this environment).
- **What you need to do manually:** Review the 7 real product photos locally at `http://localhost:3000` (Hero, Product Cards + chips, PDPs, Cart Drawer) and approve commit/push when ready.
- **What comes next:** Run the SQL migrations in Supabase and await explicit commit/push instructions.

### Step 33 — 2026-12-27 — Real Photos Sitewide & Studio-Cutout Ingredient Photos in Hero (Uncommitted)
- **What was done:**
  - **Hero ingredient photos (zero drawings):** Verified all 5 user-uploaded ingredient PNGs are true RGBA transparent cutouts (`75.6%–80.7%` transparent pixels), trimmed padding, resized to max `480px`, and exported lightweight transparent WebP files to `apps/storefront/public/images/ingredients/`:
    - `aloe.webp` (`443×480`, `38.9 KB`) — source: user upload `media_1798329629165_261bcac2.png`
    - `turmeric.webp` (`480×460`, `63.4 KB`) — source: user upload `media_1798329629265_b791df03.png`
    - `charcoal.webp` (`480×453`, `53.4 KB`) — source: user upload `media_1798329629354_c8bfc600.png`
    - `crystal.webp` (`480×447`, `71.4 KB`) — source: user upload `media_1798329629458_5ec2b482.png`
    - `rose.webp` (`480×470`, `37.1 KB`) — source: user upload `media_1798329629543_a97fb4f2.png`
  - Rewrote `HeroIngredients.tsx` to remove all 12 drawn SVG shapes, render only the active variant's real WebP cutout (fewer/smaller on phones via `hidden sm:block` on the back piece), keep `transform` + `opacity`-only transitions respecting `prefers-reduced-motion`, and add natural `drop-shadow`.
  - Removed `RawCrystalCutout` drawn SVG from `BoldHero.tsx` and `ProductArtwork.tsx`, morphing the real **`crystal.webp` alum stone photo** into the real **`roll-on-{variant}.webp` product photo**. Removed artificial heavy glow blur blobs.
  - **Real product photos sitewide:** Verified `0` drawn `<svg` product/ingredient illustrations remain across both apps. Wired real WebP photos into:
    - Hero (`BoldHero.tsx`), Product Cards (`ProductCardInteractive.tsx`), Product Detail Pages (`ProductDetailClient.tsx`), Cart Drawer (`CartDrawer.tsx`)
    - Checkout Order Summary thumbnails (`CheckoutClient.tsx`)
    - Order Success non-PII product strip (`order-success/page.tsx`)
    - Order Tracking exact ordered-variant thumbnails via `sku_snapshot` (`api/orders/track/route.ts`, `TrackOrderClient.tsx`)
    - Guides index cards & article cover photos (`guides/page.tsx`, `guides/[slug]/page.tsx`)
    - Routine milestone strip (`routine/page.tsx`), About lineup cards (`about/page.tsx`), and FAQ product strip (`faq/page.tsx`)
    - Open Graph & Twitter card images (`layout.tsx`, `products/[slug]/page.tsx`, `guides/[slug]/page.tsx`) and JSON-LD `image` fields (`Product` & `Article`)
    - Admin Products & Variants list (`apps/admin/public/images/products/*.webp` + `apps/admin/src/app/products/page.tsx`)
  - **Missing pack-size photos noted honestly:** No separate multi-pack photographs were supplied for `Alum Body Deo Bar (Pack of 3)` or `Alum Spray Deo (Pack of 2)` — both currently use their single-item photo with a crisp `Pack of 3` / `Pack of 2` badge until pack photography is provided.
- **Files created or changed:**
  - `apps/storefront/public/images/ingredients/{aloe,turmeric,charcoal,crystal,rose}.webp` (5 new files)
  - `apps/admin/public/images/products/*.webp` (7 copied files)
  - `apps/storefront/src/lib/{ingredient-photos,product-photos}.ts`
  - `apps/storefront/src/components/{HeroIngredients,BoldHero,ProductArtwork,CheckoutClient,TrackOrderClient}.tsx`
  - `apps/storefront/src/app/{layout,order-success/page,products/[slug]/page,guides/page,guides/[slug]/page,about/page,faq/page,routine/page}.tsx`
  - `apps/storefront/src/app/api/orders/track/route.ts`
  - `apps/admin/src/app/products/page.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed** (per explicit user instruction).
- **Test, lint and build results:** `typecheck` PASS (all 3 workspaces), `lint` PASS (`0 errors`, 1 pre-existing warning on `apps/admin/src/components/LoginForm.tsx:45`), `test` PASS (`57/57` across 8 files), `build:storefront` PASS (34 routes), `build:admin` PASS (12 routes). **Not visually inspected at `360`/`390`/`768`/`1280px` in a real browser** (no Playwright/Chrome DevTools port in this environment).
- **What you need to do manually:** Review the updated storefront at `http://localhost:3000` across phone, tablet, and desktop widths; optionally supply dedicated `Pack of 3` Body Deo Bar and `Pack of 2` Spray Deo photos if you want distinct bundle shots.
- **What comes next:** Run the SQL migrations in Supabase if not yet applied, and approve commit/push when ready.

### Step 34 — 2026-12-27 — Fix Product Photo Framing, Badge Overlap, and Mobile Hero Margins (Uncommitted)
- **What was done:**
  - Sampled exact top/bottom edge hex colours of all 5 non-square Roll-On photos (`aloe` `#F7E2C3`, `crystal` `#FCE4C5`, `charcoal` `#F6DFC1`, `rose` `#FCE6CA`, `turmeric` `#FBE0BE`) via `sharp` and exported `getProductFrameBg()` in `apps/storefront/src/lib/product-photos.ts`.
  - Switched `ProductArtwork.tsx`, `CheckoutClient.tsx`, and `TrackOrderClient.tsx` from `object-cover` to **`object-contain object-center`** inside consistent `aspect-square` frames backed by each photo's exact edge tone — eliminating `11–18%` cropping of bottle caps, bases, aloe slices, turmeric root/powder, charcoal chunks, and rose petals (`body-deo-bar` and `spray-deo` are native `1:1` squares and fill edge-to-edge).
  - Moved `Bestseller`, `% Off`, and `Save %` pills **above** the product photo frame in both `ProductCardInteractive.tsx` and `ProductDetailClient.tsx` so badges never overlap packaging corners on narrow phones, and softened card hover scale to `1.02`.
  - Added `showPackBadge` prop to `ProductArtwork.tsx` and set `showPackBadge={false}` on `80×80` `CartDrawer.tsx` thumbnails (where the variant text already labels `Pack of 3` / `Pack of 2`).
  - Clamped `HeroIngredients.tsx` offsets safely inside `360`/`390px` viewports (`bottom-0 -right-2 w-20 min-[390px]:w-24 sm:-bottom-4 sm:-right-10 sm:w-36 lg:-bottom-5 lg:-right-14 lg:w-44`), added `overflow-x-clip` to `BoldHero.tsx`, and refined hero `sizes` (`(max-width: 640px) 78vw, (max-width: 1024px) 320px, 400px`).
- **Files created or changed:**
  - `apps/storefront/src/lib/product-photos.ts`
  - `apps/storefront/src/components/{ProductArtwork,ProductCardInteractive,ProductDetailClient,CartDrawer,CheckoutClient,TrackOrderClient,HeroIngredients,BoldHero}.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (`0 errors`, `0 warnings`), `test` PASS (`57/57` across 8 files), `build:storefront` PASS (34 routes). **Not visually inspected at `360`/`390`/`768`/`1280px` in a real browser** (no Playwright/Chrome DevTools port in this environment).
- **What you need to do manually:** Refresh `http://localhost:3000` at phone (`360`/`390px`), tablet (`768px`), and desktop (`1280px`) to confirm framing, badges, and hero overlap. Tell me if any specific photo still looks off or if you have bundle photos for `Pack of 3` / `Pack of 2`.
- **What comes next:** Await user visual review and explicit commit/push approval.

### Step 35 — 2026-12-27 — Add Dedicated Pack of 3 Deo Bar & Pack of 2 Spray Deo Photos (Uncommitted)
- **What was done:**
  - Optimized both supplied bundle photos to WebP (unaltered packaging and labels) and copied them into both `apps/storefront/public/images/products/` and `apps/admin/public/images/products/`:
    - `body-deo-bar-pack-3.webp` (`960×720`, `74.7 KB`, sampled edge hex `#696441`) — source: `media_1798330722337_84e1717f.jpg`
    - `spray-deo-pack-2.webp` (`960×720`, `93.5 KB`, sampled edge hex `#6C683C`) — source: `media_1798330726185_26255b56.jpg`
  - Updated `apps/storefront/src/lib/product-photos.ts` (`ALL_PRODUCT_PHOTOS`, `getProductFrameBg`, `getProductPhotoPath`, `getProductPhotoPathBySku`, `getArticleCoverPhoto`) and `apps/admin/src/app/products/page.tsx` (`getAdminProductPhoto`) so **all 9 variants now map to 9 distinct dedicated photos**.
  - Updated default bundle photos on `about/page.tsx`, `faq/page.tsx`, and `order-success/page.tsx` (`body-deo-bar-pack-3.webp` and `spray-deo-pack-2.webp`), plus Open Graph / JSON-LD `Product.image` (automatically includes both single & pack photos).
  - Added a unit test in `tests/product-card-selection.test.ts` asserting all 9 variants map to 9 unique photo paths by both title and SKU.
- **Files created or changed:**
  - `apps/storefront/public/images/products/{body-deo-bar-pack-3,spray-deo-pack-2}.webp` (2 new)
  - `apps/admin/public/images/products/{body-deo-bar-pack-3,spray-deo-pack-2}.webp` (2 new)
  - `apps/storefront/src/lib/product-photos.ts`
  - `apps/storefront/src/app/{about/page,faq/page,order-success/page}.tsx`
  - `apps/admin/src/app/products/page.tsx`
  - `tests/product-card-selection.test.ts`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 36 — 2026-12-27 — Fix Product Card Navigation Error, Add Prefetch & Skeleton, Fix Tablet Grid & Stale Copy (Uncommitted)
- **Root cause found:** Rebuilding/restarting the Next.js 16 production server while a browser tab stayed open invalidated hashed JS chunk names; clicking `<Link>` inside the old tab triggered a client-side RSC chunk error (`"This page couldn’t load — Reload to try again, or go back."`) until a manual full reload loaded the fresh bundle. Also caught cramped 3-column tablet layout (`md:grid-cols-3` at `768px`) and stale `"Pan-India Delivery / Live AWB checkpoints"` copy on `ProductDetailClient.tsx`.
- **What was done:**
  - Added `apps/storefront/src/app/error.tsx` (branded recovery screen that automatically reloads **once** via `sessionStorage` when a stale `ChunkLoadError` / module import failure occurs after a deploy or restart).
  - Added `apps/storefront/src/app/products/[slug]/loading.tsx` (instant skeleton matching the PDP layout so transitions feel immediate and zero-CLS).
  - Added explicit `prefetch` on both image and title `<Link>` elements inside `ProductCardInteractive.tsx` so product routes pre-warm on scroll/hover.
  - Changed homepage product grid from `md:grid-cols-3` to `sm:grid-cols-2 lg:grid-cols-3` (`apps/storefront/src/app/page.tsx`) so `768px` tablet portrait displays roomy 2-column cards instead of cramped 3-column cards; added `overflow-x-clip`.
  - Updated `ProductDetailClient.tsx` (`overflow-x-clip`, responsive `text-3xl sm:text-5xl lg:text-6xl`, safe array guards, replaced stale `"Pan-India Delivery / Live AWB checkpoints"` → `"Local Delivery Updates / Live status & delivery details at /track-order"` and `"Free prepaid shipping"` → `"Free delivery"`) and `BoldHero.tsx` (`"Free delivery above"`).
- **Files created or changed:**
  - `apps/storefront/src/app/error.tsx` (new)
  - `apps/storefront/src/app/products/[slug]/loading.tsx` (new)
  - `apps/storefront/src/app/page.tsx`
  - `apps/storefront/src/components/{ProductCardInteractive,ProductDetailClient,BoldHero}.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (`0 errors`, `0 warnings`), `test` PASS (`58/58` across 8 files), `build:storefront` PASS (34 routes).
- **What you need to do manually:** **Hard-refresh (`Ctrl+Shift+R`)** `http://localhost:3000` once so the browser loads the new build, then test clicking product cards and switching sizes.
- **What comes next:** Await user review and explicit commit/push instruction.

### Step 37 — 2026-12-27 — Sitewide Image Cropping & Retina Sizing Recheck (Uncommitted)
- **What was audited:** Every `<Image>` / `<img>` tag across `apps/storefront/src` and `apps/admin/src` (17 occurrences) compared against each file's natural dimensions & aspect ratio.
- **Issues found & fixed (7):**
  1. `guides/page.tsx` & `guides/[slug]/page.tsx`: `aspect-[16/10]` (`r=1.60`) + `object-cover` was cropping `41–44%` vertically on Roll-On bottles → changed to `aspect-[4/3]` + `object-contain` + matched `getProductFrameBg()`.
  2. `routine/page.tsx`: top milestone strip `aspect-[4/3]` + `object-cover` was cropping `30–33%` vertically on `roll-on-aloe` & `roll-on-crystal` → changed to `aspect-square` + `object-contain` + matched `getProductFrameBg()`.
  3. `about/page.tsx`, `faq/page.tsx`, `order-success/page.tsx`: `aspect-square` + `object-cover` was cropping `25%` horizontally on `body-deo-bar-pack-3` & `spray-deo-pack-2` → changed to `object-contain` + matched `getProductFrameBg()`.
  4. `apps/admin/src/app/products/page.tsx`: square `object-cover` thumbnails cropped pack shots → changed to `object-contain` + matched `getAdminProductFrameBg()`.
  5. `apps/storefront/public/images/ingredients/crystal.webp`: upgraded from `410×332` to `640×596` (`97.6 KB`) from the original `1024×1024` transparent PNG for crisp Retina rendering in the Hero.
- **Confirmed exact 1:1 / 4:3 / 3:4 matches (`0%` crop):** `alumist-lineup-poster.webp` (`900×1200` in `aspect-[3/4]`), `routine/day-{01,07,14,21}.webp` (`960×720` in `aspect-[4/3]`), `body-deo-bar.webp` & `spray-deo.webp` (`900×900` in `aspect-square`).
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 38 — 2026-12-27 — Clean Ingredient Cutout Alpha Noise & Wire Ingredient Thumbnails on Showcase/PDP (Uncommitted)
- **What was done:**
  - Noticed the 5 newly uploaded `.webp` files matched the already-installed dimensions and exposed hidden-RGB rainbow/blocky artifacts plus a corner sparkle mark on `crystal.webp`.
  - Re-exported all 5 ingredient cutouts cleanly straight from the original `1024×1024` RGBA PNGs (`media_1798329629*.png`), clearing alpha `< 24` pixels to `(0,0,0,0)`, cropping out the bottom-right sparkle on `crystal.png`, trimming padding, and exporting with `quality: 86, alphaQuality: 100`:
    - `aloe.webp` (`479×520`, `51.1 KB`)
    - `turmeric.webp` (`520×498`, `73.4 KB`)
    - `charcoal.webp` (`520×493`, `64.7 KB`)
    - `crystal.webp` (`640×534`, `74.6 KB`)
    - `rose.webp` (`520×510`, `45.4 KB`)
  - Visually inspected cleaned `crystal.webp` and `charcoal.webp` (zero corner sparkle, zero rainbow/blocky noise).
  - Placed crisp real ingredient cutouts sitewide where helpful:
    - Hero (`BoldHero.tsx`, `HeroIngredients.tsx`)
    - Homepage 5-variant showcase pills (`apps/storefront/src/app/page.tsx`) — `24×24` thumbnail per pill
    - Product Detail Page **Key Ingredients** (`ProductDetailClient.tsx`) — `64×64` cutout matching the selected variant (or `crystal.webp` for Bar & Spray)
- **Files created or changed:**
  - `apps/storefront/public/images/ingredients/{aloe,turmeric,charcoal,crystal,rose}.webp`
  - `apps/storefront/src/app/page.tsx`
  - `apps/storefront/src/components/ProductDetailClient.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (`0 errors`, `0 warnings`), `test` PASS (`58/58` across 8 files), `build:storefront` PASS (34 routes).
- **What you need to do manually:** Hard-refresh (`Ctrl+Shift+R`) `http://localhost:3000` and review the cleaned hero, showcase pills, and PDP ingredient thumbnails.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 39 — 2026-12-27 — Make 5-Variant Lineup Poster Showcase Pills Interactive With Individual Posters (Uncommitted)
- **What was done:**
  - Optimized all 5 individual Roll-On variant posters (unaltered packaging and labels) into `apps/storefront/public/images/posters/` at `864×1152` (`3:4` matching `alumist-lineup-poster.webp`):
    - `turmeric.webp` (`132.1 KB`) — `media_1798331971148_f4b61118.jpg`
    - `aloe.webp` (`127.1 KB`) — `media_1798331971190_f58f2390.jpg`
    - `charcoal.webp` (`133.4 KB`) — `media_1798331971232_dcfe2f89.jpg`
    - `crystal.webp` (`125.7 KB`) — `media_1798331971281_7537c910.jpg`
    - `rose.webp` (`124.7 KB`) — `media_1798331971324_159dd716.jpg`
  - Created `apps/storefront/src/components/LineupPosterShowcase.tsx` (small Client Component inside server-rendered `page.tsx`).
  - Clicking **All 5**, **Crystal**, **Aloe Vera**, **Turmeric**, **Rose**, or **Charcoal** swaps the poster, headline, and caption with smooth GPU-only `alcamist-pdp-swap` (`transform` + `opacity`, respects `prefers-reduced-motion`), keeps `>= 44px` keyboard-accessible `role="radio"` pill targets, and reveals a direct **`View [Variant] Roll-On →`** link (`prefetch`) pointing to `/products/crystal-roll-on-stick?variant=<sku>`.
- **Files created or changed:**
  - `apps/storefront/public/images/posters/{crystal,aloe,turmeric,rose,charcoal}.webp` (5 new)
  - `apps/storefront/src/components/LineupPosterShowcase.tsx` (new)
  - `apps/storefront/src/app/page.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (`0 errors`, `0 warnings`), `test` PASS (`58/58` across 8 files), `build:storefront` PASS (34 routes).
- **What you need to do manually:** Hard-refresh (`Ctrl+Shift+R`) `http://localhost:3000` and click through `All 5` / `Crystal` / `Aloe Vera` / `Turmeric` / `Rose` / `Charcoal` inside the black lineup showcase card.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 40 — 2026-12-27 — Add Deo Bar & Spray Deo Posters to Interactive Lineup Showcase (Uncommitted)
- **What was done:**
  - Optimized both remaining `3:4` official product posters into `apps/storefront/public/images/posters/` (`864×1152` WebP, unaltered packaging and labels):
    - `body-deo-bar.webp` (`113.3 KB`) — `media_1798332450151_1ed9772b.jpg`
    - `spray-deo.webp` (`123.0 KB`) — `media_1798332450294_29ca9485.jpg`
  - Extended `LineupPosterShowcase.tsx` with **Deo Bar** (`#FF4D5A` coral → `/products/alum-body-deo-bar`) and **Spray Deo** (`#00C2B8` turquoise → `/products/alum-spray-deo`), renamed the pill badge to `Full Lineup · 3 Formats`, and kept `All 5 Roll-Ons` as the default overview poster.
- **Files created or changed:**
  - `apps/storefront/public/images/posters/{body-deo-bar,spray-deo}.webp` (2 new)
  - `apps/storefront/src/components/LineupPosterShowcase.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build:storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** `typecheck` PASS, `lint` PASS (`0 errors`, `0 warnings`), `test` PASS (`58/58` across 8 files), `build:storefront` PASS (34 routes).
- **What you need to do manually:** Hard-refresh (`Ctrl+Shift+R`) `http://localhost:3000` and click `Deo Bar` and `Spray Deo` in the showcase card.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 41 — 2026-12-27 — Fix CRLF Markdown Rendering & Normalize Sitewide Copy (Uncommitted)
- **What was done:**
  - **Root cause fixed (`apps/storefront/src/app/guides/[slug]/page.tsx`):** Live Supabase `articles.content_markdown` rows stored Windows CRLF (`\r\n\r\n`) line endings, so `.split(/\n{2,}/)` collapsed entire guide articles into a single bold `<h2>` wall of text showing raw `## ` and `- ` markers.
  - Extracted CRLF-safe block/inline parser to `apps/storefront/src/lib/markdown.ts` (`normalizeMarkdownNewlines`, `parseInlineFormatting`, `parseMarkdownBlocks`) handling `\r\n`, `\r`, and single-newline transitions between headings, blockquotes, lists, and paragraphs, with 4 new unit tests in `tests/markdown.test.ts`.
  - **Sitewide copy normalized across code & seed data:**
    - `ALUMIST` → `Alumist` in prose and `seo_title` across `articles-data.ts`, `store-data.ts`, `HomeSections.tsx`, `about/page.tsx`, `contact/page.tsx`, `routine/page.tsx`, `track-order/page.tsx`, and `supabase/seed.sql`.
    - Removed outdated delivery/courier wording (`Pan-India delivery with live AWB checkpoints` → `Live order status and delivery updates` in `HomeSections.tsx`; `courier checkpoints` → `delivery updates` in `track-order/page.tsx`; `everyday India. Free prepaid shipping` → `everyday routines. Free delivery` in `SiteFooter.tsx`).
    - Updated `HomeSections.tsx` FAQ delivery wording to match manual local delivery and order tracking.
  - **Added idempotent migration** `supabase/migrations/20261227000003_normalize_copy_and_markdown.sql` and applied the same text-only updates directly to live Supabase (`alumist-store1`): normalized `\r\n` → `\n` on all 7 articles, `store_settings.brand_name` → `Alumist`, active announcement → `Free delivery above ₹699`, all 3 product `seo_title`s → `| Alumist`, `crystal-roll-on-stick` copy updated to 5 variants (`Crystal`, `Aloe Vera`, `Turmeric`, `Rose`, `Charcoal`), and removed named coastal cities (`Mumbai, Kochi, and Chennai`) from `how-to-store-solid-deo-bars`.
- **Files created or changed:**
  - `apps/storefront/src/lib/markdown.ts` (new)
  - `tests/markdown.test.ts` (new)
  - `supabase/migrations/20261227000003_normalize_copy_and_markdown.sql` (new)
  - `apps/storefront/src/app/guides/[slug]/page.tsx`
  - `apps/storefront/src/lib/articles-data.ts`
  - `apps/storefront/src/lib/store-data.ts`
  - `apps/storefront/src/components/HomeSections.tsx`
  - `apps/storefront/src/components/SiteFooter.tsx`
  - `apps/storefront/src/app/about/page.tsx`
  - `apps/storefront/src/app/contact/page.tsx`
  - `apps/storefront/src/app/routine/page.tsx`
  - `apps/storefront/src/app/track-order/page.tsx`
  - `supabase/seed.sql`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** `typecheck` PASS (3 workspaces), `lint` PASS (`0` errors, 1 pre-existing warning on `apps/admin/src/components/LoginForm.tsx:45`), `test` **62/62 PASS** (9 files), `build:storefront` PASS (34/34 routes).
- **What you need to do manually:**
  - Hard-refresh (`Ctrl+Shift+R`) `/guides/alum-spray-deo-vs-roll-on-stick` and `/` on `http://localhost:3000`.
  - Still pending in Supabase SQL Editor (`alumist-store1`): `20261227000001_add_rose_rename_crystal.sql` (renames `ALC-RO-NAT-60` variant row `Natural` → `Crystal` and inserts `Rose`) and `20261227000002_update_brief_manual_razorpay_alerts.sql` (adds `serviceable_pincodes`, manual delivery columns, and `notification_logs`).
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 42 — 2026-12-27 — Move Black Poster Showcase Below Reels & Reviews Section (Committed & Pushed)
- **What was done:**
  - Removed `<LineupPosterShowcase />` from inside the `#shop` product grid section in `apps/storefront/src/app/page.tsx`.
  - Placed `<LineupPosterShowcase />` in its own clean white-padded band immediately below the Reels & Reviews section (above the Day 1–21 Routine section) in `apps/storefront/src/components/HomeSections.tsx`.
  - Made `LineupPosterShowcase` accept an optional `className` prop instead of hardcoding `mt-12 sm:mt-16` so section spacing stays clean.
- **Files created or changed:**
  - `apps/storefront/src/app/page.tsx`
  - `apps/storefront/src/components/HomeSections.tsx`
  - `apps/storefront/src/components/LineupPosterShowcase.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront`; then `git commit` and `git push origin main`.
- **Test, lint and build results:** Verified clean (see final reply for exact counts).
- **What you need to do manually:** Hard-refresh (`Ctrl+Shift+R`) the storefront after Vercel finishes deploying (or locally on `http://localhost:3000`).
- **What comes next:** Complete remaining Supabase SQL migrations and Vercel test-mode env vars.

### Step 43 — 2026-12-27 — Pin Both Apps to Tokyo (`hnd1`) & Reduce DB Round Trips (Uncommitted)
- **What was done:**
  - Changed Vercel function region from `"bom1"` (Mumbai) to **`"hnd1"` (Tokyo)** in both `apps/storefront/vercel.json` and `apps/admin/vercel.json` so server code runs right next to Supabase (`ap-northeast-1` Tokyo).
  - Kept catalog/content pages cached (`revalidate = 300`: `/`, `/products/[slug]`, `/guides`, `/guides/[slug]`, `/about`, `/faq`, `/policies/*`) and enforced dynamic/no-cache behavior on all dynamic/private routes:
    - Added explicit `export const dynamic = 'force-dynamic';` to `track-order/page.tsx`, `api/checkout/create-order/route.ts`, `api/checkout/verify/route.ts`, `api/orders/track/route.ts`, and `api/pincode/check/route.ts`.
    - Added `Cache-Control: private, no-store, max-age=0, must-revalidate` globally in `apps/admin/next.config.ts`.
  - Reduced DB round trips and trimmed column projections:
    - `apps/storefront/src/app/api/checkout/create-order/route.ts`: batched `serviceable_pincodes`, `store_settings`, `product_variants`, and optional `promotions` into one `Promise.all` (instead of 3 sequential waits), ran `order_items.insert` + `order_events.insert` in parallel (saves 3 full sequential round trips per checkout: 7 → 4 DB waits), and replaced `select('*')` with explicit needed columns.
    - `apps/storefront/src/app/api/orders/track/route.ts`: collapsed `orders` + `order_items` + `order_events` into a single embedded PostgREST query with strict `order_number` + `customer_phone` match and minimal safe projections (saves 1 full round trip on matched lookups).
    - `apps/admin/src/lib/auth.ts`: memoized `getCachedAuthCheck` with React `cache()` so Auth + `user_roles` runs at most once per request render.
    - `apps/admin/src/app/orders/page.tsx`, `apps/admin/src/app/orders/[id]/packing-slip/page.tsx`, and `apps/admin/src/app/page.tsx`: replaced `select('*')` / `select('*, order_items(*)')` with explicit minimal column projections.
- **Files created or changed:**
  - `apps/storefront/vercel.json`, `apps/admin/vercel.json`
  - `apps/admin/next.config.ts`, `apps/admin/src/lib/auth.ts`
  - `apps/admin/src/app/orders/page.tsx`, `apps/admin/src/app/orders/[id]/packing-slip/page.tsx`, `apps/admin/src/app/page.tsx`
  - `apps/storefront/src/app/api/checkout/create-order/route.ts`, `apps/storefront/src/app/api/checkout/verify/route.ts`, `apps/storefront/src/app/api/orders/track/route.ts`, `apps/storefront/src/app/api/pincode/check/route.ts`
  - `apps/storefront/src/app/track-order/page.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 44 — 2026-12-27 — Polish Checkout Page Layout & Fix Promo Code Label Overlap (Uncommitted)
- **What was done:**
  - Fixed the inline label collision on `/checkout` (`CheckoutClient.tsx`): `<span className="font-bold">Promo code (optional)</span>` previously sat inline beside `<input className="... sm:max-w-xs" />` with zero gap.
  - Switched all labels to crisp stacked `block` typography (`text-xs font-extrabold uppercase tracking-[0.06em]`) with consistent `h-12` (`min-h-[48px]`) inputs and focus rings.
  - Grouped the Delivery Details form inside a cohesive rounded white card (`1 · Contact`, `2 · Delivery Address`, `3 · Promo Code`) matching the sticky right-hand `Order Summary` card.
  - Balanced the address row (`sm:grid-cols-12`: 5 City / 4 State / 3 PIN) and replaced the cramped native select arrow with `appearance-none pr-10` + aligned `ChevronDown`.
  - Added a `normal-case` promo placeholder, subtle clear (`X`) button, server-verification helper note, promo badge inside Order Summary when entered, item count pill, and dynamic free-delivery remaining indicator.
  - Preserved all Razorpay/Cashfree/PIN-check/validation logic unchanged.
- **Files created or changed:**
  - `apps/storefront/src/components/CheckoutClient.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** Verified clean (see final reply).
- **What you need to do manually:** Review `/checkout` locally on `http://localhost:3000/checkout` and confirm when ready to commit & push.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 45 — 2026-12-27 — Add Non-Guaranteed 7 Working Days Delivery Note After Payment (Uncommitted)
- **What was done:** Added a calm, honest delivery estimate callout on `/order-success` (`apps/storefront/src/app/order-success/page.tsx`) shown when `paymentStatus === 'paid'`: states we aim to deliver within 7 working days without guaranteeing an exact date, and asks customers for patience while the order is fulfilled.
- **Files created or changed:**
  - `apps/storefront/src/app/order-success/page.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** Verified clean (see final reply).
- **What you need to do manually:** Review alongside Step 44's `/checkout` fixes and confirm when ready to commit & push.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 46 — 2026-12-27 — Upgrade Admin Panel (Order Detail, Search/Filter, CSV Export, Revenue KPIs, Active Nav) (Uncommitted)
- **What was done:**
  - **Orders (`/orders`):** added server-side search (order #, name, phone, city, PIN) + fulfillment status filter bar, displayed **full street address** directly on each order card, linked each order to its new detail view, and added an **Export CSV** button.
  - **New Order Detail & Timeline page (`/orders/[id]`):** shows full shipping address, itemized price snapshot, gateway/payment IDs, status & delivery person controls, quick Packing Slip / WhatsApp buttons, and chronological `order_events` audit timeline.
  - **New CSV Export API (`/api/orders/export`):** server-verified admin-only (`requireAdminOrThrow`), `private, no-store`, formula-injection sanitized RFC-4180 CSV download (`?tab=active|other`).
  - **Overview (`/`):** added live **Total Paid Revenue**, **Last 7 Days**, **Paid Orders**, and **Avg. Order Value** KPI cards plus quick-action buttons (`Active Queue`, `Update Stock`, `PIN Codes`).
  - **Active Nav Highlight (`AdminNav.tsx`):** highlights the current page with `usePathname()` and `aria-current="page"` on both desktop and mobile nav.
  - **Products & Reviews polish:** highlighted low-stock variants (`stock_qty <= low_stock_threshold`) in `/products` and added an empty-state card in `/reviews`.
  - **Actions (`actions.ts`):** revalidated `/orders/[id]` alongside `/orders` on manual status & delivery detail updates.
- **Files created or changed:**
  - `apps/admin/src/app/api/orders/export/route.ts` (new)
  - `apps/admin/src/app/orders/[id]/page.tsx` (new)
  - `apps/admin/src/app/orders/page.tsx`
  - `apps/admin/src/app/page.tsx`
  - `apps/admin/src/app/products/page.tsx`
  - `apps/admin/src/app/reviews/page.tsx`
  - `apps/admin/src/app/actions.ts`
  - `apps/admin/src/components/AdminNav.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/admin; npm run lint --workspace=@alcamist/admin; npm test; npm run build --workspace=@alcamist/admin` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** Verified clean (see final reply).
- **What you need to do manually:** Add env vars to `project-alcamist-kk-zk8n` on Vercel and redeploy; preview locally on `http://localhost:3001`.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 47 — 2026-12-27 — Eliminate Admin Waterfall, Cache Display Config & Add Instant Loading Skeletons (Uncommitted)
- **What was done:**
  - Measured raw RTT from India to Tokyo Supabase (`ap-northeast-1`): **`202–269ms`** per REST call (`693ms` cold) and **`186–211ms`** per Auth call.
  - **Admin waterfall eliminated (`AdminShell.tsx`, `AdminNav.tsx`, `page.tsx`, `orders/page.tsx`):** removed the extra sequential `orders` COUNT query inside `AdminShell` that previously blocked every admin page load (~200–250ms extra per click). `Overview` and `Orders` now pass `initialNewOrdersCount` from data they already loaded (zero extra DB query), and other pages fetch the badge asynchronously in `AdminNav`.
  - **Display config cached (`apps/storefront/src/lib/catalog.ts`):** wrapped public non-PII `store_settings` and `promotions` display reads in `unstable_cache(..., { revalidate: 300 })` so dynamic pages (`/checkout`, `/track-order`, `/order-success`) keep `force-dynamic` + `private, no-store` while skipping 2 live DB calls on page chrome. Checkout API (`create-order`) continues fetching live authoritative values directly from DB.
  - **Lighter article listing (`catalog.ts`):** stopped selecting `content_markdown` on `getPublishedArticles()` (used by `/` and `/guides`); `getArticleBySlug()` fetches the full body only for `/guides/[slug]`.
  - **Stateless Supabase client singletons:** cached module-level clients in `apps/storefront/src/lib/supabase/server.ts` and `apps/admin/src/lib/auth.ts`.
  - **Instant navigation feedback:** added `apps/admin/src/app/loading.tsx` and `apps/storefront/src/app/loading.tsx`.
- **Files created or changed:**
  - `apps/storefront/src/lib/supabase/server.ts`, `apps/storefront/src/lib/catalog.ts`, `apps/storefront/src/app/loading.tsx` (new)
  - `apps/admin/src/lib/auth.ts`, `apps/admin/src/components/AdminShell.tsx`, `apps/admin/src/components/AdminNav.tsx`, `apps/admin/src/app/page.tsx`, `apps/admin/src/app/orders/page.tsx`, `apps/admin/src/app/loading.tsx` (new)
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 48 — 2026-12-27 — Remove All Raw `<code>` Pills & `/track-order` Dev Text Sitewide (Uncommitted)
- **What was done:** Audited all storefront TSX, API error messages, and live Supabase `articles` rows for raw `<code>` tags, raw URL paths (`/track-order`), and placeholder examples (`ALC-XXXXXXXX-XXXXXX`). Removed every remaining customer-facing instance and replaced them with friendly **`Track Order`** links/wording.
- **Files created or changed:**
  - `apps/storefront/src/components/CheckoutClient.tsx`
  - `apps/storefront/src/components/HomeSections.tsx`
  - `apps/storefront/src/components/ProductDetailClient.tsx`
  - `apps/storefront/src/app/order-success/page.tsx`
  - `apps/storefront/src/app/faq/page.tsx`
  - `apps/storefront/src/app/contact/page.tsx`
  - `apps/storefront/src/app/policies/privacy/page.tsx`
  - `apps/storefront/src/app/policies/shipping/page.tsx`
  - `apps/storefront/src/app/api/checkout/verify/route.ts`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** Verified clean (see final reply).
- **What you need to do manually:** Confirm when ready to commit & push Steps 46, 47, and 48 together.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 49 — 2026-12-27 — Add Double-Confirmation Popup for All Admin Changes (Uncommitted)
- **What was done:**
  - Created reusable Client Component `apps/admin/src/components/ConfirmActionForm.tsx`:
    - Intercepts every Admin mutation `<form>` submit (including multi-button forms and Enter key submissions).
    - Automatically computes a human-readable diff (`old → new`) for inputs, selects, checkboxes, and file uploads (plus clicked button action label) and displays it in an accessible modal (`role="dialog"`, `aria-modal="true"`, Escape/backdrop cancel).
    - Only invokes the real Server Action after clicking the confirmation button inside the popup (`Confirm & Save Changes`, destructive red styling for Hide/Disable/Remove/Delete), shows `Saving...` while running, displays inline errors on failure, and flashes a green `Changes saved.` confirmation toast on success.
  - Wrapped every Admin mutation form across all 7 pages (`/orders`, `/orders/[id]`, `/products`, `/pincodes`, `/promotions`, `/reviews`, `/settings`) and standardized primary form buttons to **`Save Changes`**.
  - Intentionally left `Sign In`, `Sign Out`, and read-only search/filter forms unprompted.
- **Files created or changed:**
  - `apps/admin/src/components/ConfirmActionForm.tsx` (new)
  - `apps/admin/src/app/orders/page.tsx`
  - `apps/admin/src/app/orders/[id]/page.tsx`
  - `apps/admin/src/app/products/page.tsx`
  - `apps/admin/src/app/pincodes/page.tsx`
  - `apps/admin/src/app/promotions/page.tsx`
  - `apps/admin/src/app/reviews/page.tsx`
  - `apps/admin/src/app/settings/page.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/admin; npm run lint --workspace=@alcamist/admin; npm test; npm run build --workspace=@alcamist/admin` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** Verified clean (see final reply).
- **What you need to do manually:** Test any change locally on `http://localhost:3001` (click `Save Changes`, review popup diff, confirm); confirm when ready to commit & push Steps 46–49.
- **What comes next:** Await explicit commit/push approval.

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 50 — 2026-12-27 — Full Product, Variant & Targeted Image Management (Admin + Live Storefront Override) (Uncommitted)
- **What was done:**
  - **Admin Products & Variants CRUD (`apps/admin/src/app/actions.ts` & `apps/admin/src/app/products/page.tsx`):**
    - **`+ Add New Product`** collapsible form creates a 4th/5th/etc. product plus its first sellable variant (`SKU`, price, MRP, stock, category, ingredients, bestseller toggle).
    - **Edit Product Details** (`updateProductDetailsAction`): name, subtitle, description, bestseller badge.
    - **Hide / Activate** & **Delete Product** (`deleteProductAction`, safely blocked if any `order_items` reference it — prompts hiding instead to preserve order history).
    - **`+ Add New Variant`** (`createVariantAction`), **Hide / Show Variant** (`toggleVariantActiveAction`), and **Delete Variant** (`deleteVariantAction`, safely blocked if referenced by past orders).
  - **Targeted Image Upload / Replace / Gallery / Delete:**
    - Added styled pill file button (`Choose file` → clean pill) and **`Upload Image`** button.
    - Added **`Apply Image To`** dropdown (`Product Cover` or any specific **Variant**, e.g. `Crystal`, `Aloe Vera`, `Rose`, `Pack of 3`, etc.) + **`Set as active photo immediately`** toggle.
    - Upgraded **Uploaded Gallery** to show badges (`Product Cover` / `Active: <variant>`), let admins reassign any gallery photo with **`Use`**, **Reset Photo** on variants back to built-in default WebPs, and **Delete** (removes DB row, Storage file, and resets any variant referencing it).
    - Every action runs through `<ConfirmActionForm>` double confirmation!
  - **Storefront live image override (`ProductArtwork.tsx`, `ProductCardInteractive.tsx`, `ProductDetailClient.tsx`):**
    - Storefront now checks `selectedVariant.image_path` → `product.images` primary cover URL from Supabase Storage first, falling back cleanly to built-in `/images/products/*.webp` assets when unset.
- **Files created or changed:**
  - `apps/admin/src/app/actions.ts`, `apps/admin/src/app/products/page.tsx`, `apps/admin/src/components/ConfirmActionForm.tsx`
  - `apps/storefront/src/components/ProductArtwork.tsx`, `apps/storefront/src/components/ProductCardInteractive.tsx`, `apps/storefront/src/components/ProductDetailClient.tsx`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 51 — 2026-12-27 — Add Delhi NCR Delivery Areas & 77 Verified PIN Codes (Uncommitted)
- **What was done:**
  - Added idempotent migration `supabase/migrations/20261227000004_add_ncr_pincodes.sql` and upserted **77 verified India Post NCR PIN codes** into live Supabase (`alumist-store1`), bringing total active serviceable PIN codes from **97 → 174**:
    - **Gurgaon (Gurugram):** `122001`–`122018`, `122051`, `122101`–`122103`, `122503`, `122505` (24)
    - **Faridabad:** `121001`–`121015` (15)
    - **Ghaziabad:** `201001`–`201020` (20)
    - **Noida & Greater Noida:** `201301`–`201318` (18)
  - Updated storefront delivery copy (`HomeSections.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`) and `CLIENT_GO_LIVE_QUESTIONS.md` to state delivery is currently available in **Delhi, Gurgaon, Faridabad, Noida, Greater Noida, and Ghaziabad**.
  - Updated `tests/storefront-isolation-audit.test.ts` to allow those 6 explicitly approved delivery cities while continuing to block unserved cities and gateway/Telegram mentions.
- **Files created or changed:**
  - `supabase/migrations/20261227000004_add_ncr_pincodes.sql` (new)
  - `apps/storefront/src/components/HomeSections.tsx`
  - `apps/storefront/src/components/CartDrawer.tsx`
  - `apps/storefront/src/components/CheckoutClient.tsx`
  - `apps/storefront/src/app/faq/page.tsx`
  - `apps/storefront/src/app/policies/shipping/page.tsx`
  - `CLIENT_GO_LIVE_QUESTIONS.md`
  - `tests/storefront-isolation-audit.test.ts`
  - `README.md`
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0**. **Not committed or pushed.**
- **Test, lint and build results:** Verified clean (see final reply).
- **What you need to do manually:** Review and approve commit & push of Steps 46–51.
- **What comes next:** Await explicit commit/push approval.
### Step 52 — 2026-12-27 — Add Chandigarh Delivery Area & 49 Verified PIN Codes (Uncommitted)
- **What was done:** Added **49 verified Chandigarh UT PIN codes** (`160001`–`160047`, `160101`, `160102`) to live Supabase (`174 → 223` active serviceable PIN codes) and appended them to `supabase/migrations/20261227000004_add_ncr_pincodes.sql`. Updated delivery area copy (`HomeSections.tsx`, `CartDrawer.tsx`, `CheckoutClient.tsx`, `faq/page.tsx`, `policies/shipping/page.tsx`, `CLIENT_GO_LIVE_QUESTIONS.md`) to include **Chandigarh**.
- **Commands run:** `npm run typecheck --workspace=@alcamist/storefront; npm run lint --workspace=@alcamist/storefront; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0** (`62/62` tests). **Not committed or pushed.**

### Step 53 — 2026-12-27 — Live End-to-End Audit & Fixes
- **What was done:** Ran a full live end-to-end audit against `https://project-alcamist-kk.vercel.app` and `https://project-alcamist-kk-zk8n.vercel.app` (pages, headers, images, OG/JSON-LD, checkout API rules, forged webhook rejection, tracking, rate limiting, anon Supabase RLS, 24 client JS chunks secret scan, response times). Found and fixed **2 real bugs** with automated regression tests:
  1. **Hidden empty Reviews & Reels preview frames (`apps/storefront/src/components/HomeSections.tsx`):** Removed `PreviewReelsCarousel` and `PreviewWrittenReviewsCarousel` rendering when `realReviews.length === 0 && realVideos.length === 0` so no empty preview frames appear on `/`.
  2. **Blocked unpaid orders on tracking API (`apps/storefront/src/app/api/orders/track/route.ts`):** Added `.in('payment_status', ['paid', 'needs_review', 'refund_pending', 'refunded'])` so `pending`, `failed`, and `abandoned` orders return the exact same generic `404` as wrong order/phone with zero data leaked.
- **Files created or changed:**
  - `apps/storefront/src/components/HomeSections.tsx`
  - `apps/storefront/src/app/api/orders/track/route.ts`
  - `tests/e2e-audit-regressions.test.ts` (new)
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. Committed and pushed to `origin/main` to deploy on Vercel.
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS** (all 3 workspaces).
  - `npm run lint`: **PASS** (0 errors, 1 pre-existing warning on `apps/admin/src/components/LoginForm.tsx:45`).
  - `npm test`: **PASS** — 10 test files, **64/64 tests passed**.
  - `npm run build`: **PASS** — `apps/storefront` (29 routes) & `apps/admin` (15 routes + `Proxy`).
- **What you need to do manually:** Run the 3 Razorpay test-mode browser payments (success / fail / closed modal), verify layouts on your phone (`360–1280px`), test authenticated Admin UI clicks, and clean up the listed test orders when ready.
- **What comes next:** Await Razorpay test-payment verification and client go-live details.

### Step 54 — 2026-12-27 — Admin "Send test alert" & "Resend alert" via Shared-Secret Storefront Route
- **What was done:** Added **"Send test alert"** (Admin Overview) and **"Resend alert"** (Admin Overview alert rows + `/orders/[id]` order detail page with alert log history) **without giving `apps/admin` `RESEND_API_KEY` or `EMAIL_FROM`**. Admin server actions (`sendTestAlertAction`, `resendOrderAlertAction`) require a verified admin session (`requireAdminOrThrow()`) and call the new storefront route `POST /api/internal/alerts`, authenticated with a long random shared secret (`INTERNAL_ALERT_SECRET`, `>= 32` chars) via constant-time `safeEqualString` (`crypto.timingSafeEqual`). The storefront route rate-limits requests (`10/min` per IP), sends once per `requestId` (`notification_logs.idempotency_key`), logs every `sent`/`skipped`/`failed` outcome in `notification_logs`, and returns structured JSON for inline display in Admin. Added idempotent migration `supabase/migrations/20261227000005_allow_test_alert_type.sql` allowing `alert_type = 'test_alert'` with `NULL` `order_id`.
- **Files created or changed:**
  - `supabase/migrations/20261227000005_allow_test_alert_type.sql` (new)
  - `packages/shared/src/types/database.ts`, `packages/shared/src/server/index.ts`
  - `apps/storefront/.env.example`, `apps/admin/.env.example`
  - `apps/storefront/src/lib/notifications/merchant-alerts.ts` (added `sendMerchantTestAlert`)
  - `apps/storefront/src/app/api/internal/alerts/route.ts` (new)
  - `apps/admin/src/app/actions.ts`, `apps/admin/src/app/page.tsx`, `apps/admin/src/app/orders/[id]/page.tsx`
  - `apps/admin/src/components/AlertActionButton.tsx` (new), `apps/admin/src/components/AdminAlertButtons.tsx` (new)
  - `tests/internal-alerts.test.ts` (new), `tests/storefront-isolation-audit.test.ts`, `tests/db-schema-rls.test.ts`
  - `README.md`
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. Committed.
- **Test, lint and build results:**
  - `npm run typecheck`: **PASS** (all 3 workspaces).
  - `npm run lint`: **PASS** (0 errors, 1 pre-existing warning on `apps/admin/src/components/LoginForm.tsx:45`).
  - `npm test`: **PASS** — 11 test files, **71/71 tests passed**.
  - `npm run build`: **PASS** — `apps/storefront` (incl. `ƒ /api/internal/alerts`) & `apps/admin` (15 routes + `Proxy`).
- **What you need to do manually:**
  1. Run `supabase/migrations/20261227000005_allow_test_alert_type.sql` in Supabase SQL Editor.
  2. Generate one random 32-byte hex secret locally and add `INTERNAL_ALERT_SECRET` (same value) to both Vercel projects (never `NEXT_PUBLIC_`). Confirm `STOREFRONT_PUBLIC_URL` on Admin points to the live storefront URL.
  3. Push to GitHub when ready to deploy on Vercel.
- **What comes next:** Run migration, set `INTERNAL_ALERT_SECRET` on both Vercel projects, and push to deploy.

### Step 55 — 2026-12-27 — Pin Admin Sidebar & Orders Controls; Scroll Only Order Cards
- **What was done:** Updated `AdminShell.tsx` (optional `lockViewport` prop), `AdminNav.tsx` (sticky full-height desktop sidebar), and `apps/admin/src/app/orders/page.tsx` so on desktop (`lg:`), the sidebar, **Orders** heading, **Export CSV**, queue tabs, and search/filter bar stay fixed while only the order cards list scrolls. Mobile keeps normal full-page scrolling.
- **Files created or changed:** `apps/admin/src/components/AdminShell.tsx`, `apps/admin/src/components/AdminNav.tsx`, `apps/admin/src/app/orders/page.tsx`, `README.md`.
- **Commands run:** `npm run typecheck --workspace=@alcamist/admin; npm run lint --workspace=@alcamist/admin; npm run build --workspace=@alcamist/admin` → **all exit 0**. Committed.

### Step 56 — 2026-12-27 — Merge Admin Alerts Card & Remove Manual Test/Resend Alert Buttons
- **What was done:** Merged the Admin Overview **Recent Alerts** card into **one row per order** (payment status badge + latest email status badge + customer/total + IST timestamp, `max-h-[420px] overflow-y-auto`). Removed the **"Send test alert"** and **"Resend alert"** buttons, `AlertActionButton.tsx`, `AdminAlertButtons.tsx`, `POST /api/internal/alerts`, `sendMerchantTestAlert`, `INTERNAL_ALERT_SECRET` env references, and `tests/internal-alerts.test.ts` while keeping automatic storefront order-email alerts and per-order **Merchant Email Alert Logs** on `/orders/[id]`.
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0** (`64/64` tests across 10 files). Committed and pushed.

### Step 57 — 2026-12-27 — Admin Reels & Reviews Hub (Links, Direct Video Uploads & Add Review) + Visible Homepage Section
- **What was done:** Upgraded Admin `/reviews` (renamed nav item to **Reels & Reviews**) so the admin manages both homepage **Reels & Videos** and **Customer Reviews** without needing customer login or code edits, and re-enabled the homepage **Reels & Reviews** section so clean neutral preview frames are visible until real reels/reviews are added:
  - **Migration `supabase/migrations/20261227000006_social_videos_and_storage.sql`:** Added `public.social_videos` (RLS: public reads active only, admin manages) + public `social-videos` Storage bucket (`50 MB` limit, `MP4`/`WebM`/`MOV`).
  - **Add YouTube Short / Instagram Reel Link:** Validated URL form (`addSocialVideoUrlAction`), rendered as click-to-play embeds on storefront.
  - **Upload Reel / Video File:** Direct browser-to-Supabase upload via server-issued signed upload URL (`createSocialVideoUploadUrlAction` → `uploadToSignedUrl` → `saveUploadedSocialVideoAction`), bypassing Vercel's `4.5 MB` payload limit and supporting videos up to `50 MB`.
  - **Show/Hide & Delete:** Both run through `ConfirmActionForm`; deleting an uploaded video also removes its file from `social-videos`.
  - **Add Customer Review:** Added `+ Add Customer Review` form (`createAdminReviewAction`, `adminCreateReviewSchema`) supporting `Verified purchase` badge and `Approved`/`Pending` initial status.
  - **Storefront wiring:** Added `getActiveSocialVideos()` in `apps/storefront/src/lib/catalog.ts`, passed `socialVideos` into `TrustEditorialSections`, restored `PreviewReelsCarousel` / `PreviewWrittenReviewsCarousel` fallback when empty, and updated `SocialVideoReviews.tsx` to render uploaded videos with click-to-play `<video controls playsInline preload="metadata">` (zero heavy bytes on initial paint).
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0** (`65/65` tests across 10 files). Committed and pushed.
- **What you need to do manually:** Run `supabase/migrations/20261227000006_social_videos_and_storage.sql` in the Supabase SQL Editor before adding or uploading your first reel.

### Step 58 — 2026-12-30 — Expand Catalogue to 12 Roll-Ons & Normal/Aloe Vera Body Deo Bars (Uncommitted)
- **What was done:** Added **9 new active variants** (total **18 variants** across 3 products) both in live Supabase (`ON CONFLICT (sku) DO NOTHING`, preserving existing live prices/stock) and via migration `supabase/migrations/20261230000001_add_rollon_and_aloevera_bar_variants.sql`:
  - **7 new Crystal Roll-On Stick variants** (`₹449 / MRP ₹549`, stock `25` placeholder): `Musk` (`ALC-RO-MSK-60`), `Manjistha` (`ALC-RO-MNJ-60`), `Cool Mint` (`ALC-RO-MNT-60`), `Lavender` (`ALC-RO-LAV-60`), `Sandalwood` (`ALC-RO-SND-60`), `Coffee` (`ALC-RO-COF-60`), `Palash` (`ALC-RO-PLS-60`).
  - **2 new Aloe Vera Alum Body Deo Bar variants**: `Aloe Vera Single Bar (100g)` (`ALC-BAR-ALOE-100`, `₹199 / MRP ₹249`, stock `30`) and `Aloe Vera Pack of 3 (3 × 100g)` (`ALC-BAR-ALOE-PK3`, `₹549 / MRP ₹747`, stock `25`).
- Added distinct vivid colour themes for all 7 new roll-ons in `brand-theme.ts` (keeping `HERO_ROLL_ON_SWATCHES` scoped to the 5 variants that have real hero ingredient cutouts), fixed `getProductPhotoPathBySku` ordering so `ALC-BAR-ALOE-*` resolves to bar photos instead of roll-on aloe photo, added colour dots on Body Deo Bar chips in `ProductCardInteractive.tsx`, updated `store-data.ts` & `BoldHero.tsx` copy, and updated `tests/db-schema-rls.test.ts` (`18` variants).
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0**. **Not committed or pushed.**
- **What you need to do manually:** Confirm/edit final prices, MRPs, stock, and upload real photos for the 9 new variants in Admin → Products & Stock (`selectedVariant.image_path` overrides the fallback photos automatically). Approve commit & push when ready to deploy to Vercel.

### Step 59 — 2026-12-30 — Official Aloe Vera Alum Body Deo Bar Photos & Poster Sitewide (Uncommitted)
- **What was done:** Optimized all 3 client-supplied **Aloe Vera Alum Body Deo Bar** images to WebP (unaltered packaging, zero cropping) and wired them sitewide across both apps:
  - `apps/storefront/public/images/posters/body-deo-bar-aloe.webp` (`864×1152`, `117 KB`) — added **`Aloe Deo Bar`** pill to `LineupPosterShowcase`.
  - `apps/storefront/public/images/products/body-deo-bar-aloe.webp` (`900×900`, `106 KB`) + copied to `apps/admin/public/images/products/` — wired for `ALC-BAR-ALOE-100` (`Aloe Vera Single Bar (100g)`).
  - `apps/storefront/public/images/products/body-deo-bar-aloe-pack-3.webp` (`900×675`, `114 KB`) + copied to `apps/admin/public/images/products/` — wired for `ALC-BAR-ALOE-PK3` (`Aloe Vera Pack of 3 (3 × 100g)`).
- Updated `product-photos.ts` (`ALL_PRODUCT_PHOTOS`, `getProductFrameBg`, `getProductPhotoPath`, `getProductPhotoPathBySku`), `ProductArtwork.tsx` alt text, `apps/admin/src/app/products/page.tsx` default thumbnails & frame backgrounds, and `tests/product-card-selection.test.ts` (`11` unique dedicated product photos across `18` variants).
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 60 — 2026-12-30 — Official Lavender, Cool Mint, Manjistha & Musk Roll-On Photos (Uncommitted)
- **What was done:** Optimized 4 client-supplied Roll-On product photos to WebP (`864×1152`, unaltered packaging, zero cropping) and copied to both `apps/storefront/public/images/products/` and `apps/admin/public/images/products/`:
  - `roll-on-lavender.webp` (`89 KB`) → `ALC-RO-LAV-60` (**Lavender**)
  - `roll-on-cool-mint.webp` (`95 KB`) → `ALC-RO-MNT-60` (**Cool Mint**)
  - `roll-on-manjistha.webp` (`91 KB`) → `ALC-RO-MNJ-60` (**Manjistha**)
  - `roll-on-musk.webp` (`91 KB`) → `ALC-RO-MSK-60` (**Musk**)
- Wired all 4 into `product-photos.ts` (`ALL_PRODUCT_PHOTOS`, `getProductFrameBg`, `getProductPhotoPath`, `getProductPhotoPathBySku`), `apps/admin/src/app/products/page.tsx`, and `tests/product-card-selection.test.ts` (**`15` unique dedicated photos** across `18` variants; remaining 3 roll-ons: `Sandalwood`, `Coffee`, `Palash`).
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 61 — 2026-12-30 — Official Coffee, Sandalwood & Palash Roll-On Photos (18/18 Complete) (Uncommitted)
- **What was done:** Optimized the final 3 client-supplied Roll-On product photos to WebP (`864×1152`, unaltered packaging, zero cropping) and copied to both `apps/storefront/public/images/products/` and `apps/admin/public/images/products/`:
  - `roll-on-coffee.webp` (`79.8 KB`, frame `#E6D6C5`) → `ALC-RO-COF-60` (**Coffee**)
  - `roll-on-sandalwood.webp` (`84.4 KB`, frame `#ECE0CE`) → `ALC-RO-SND-60` (**Sandalwood**)
  - `roll-on-palash.webp` (`104.5 KB`, frame `#E6DACB`) → `ALC-RO-PLS-60` (**Palash**)
- Wired all 3 into `product-photos.ts` (`ALL_PRODUCT_PHOTOS`, `getProductFrameBg`, `getProductPhotoPath`, `getProductPhotoPathBySku`), `apps/admin/src/app/products/page.tsx`, and `tests/product-card-selection.test.ts` (**`18/18` unique dedicated real product photographs** across 12 roll-ons, 4 body bars, and 2 sprays).
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 62 — 2026-12-30 — Hero Roll-On Expansion to All 12 Variants with Animated Ingredient Cutouts (Uncommitted)
- **What was done:** Removed white studio backgrounds and converted all 7 client-supplied ingredient photographs into transparent WebP cutouts (`max 520px`, `alphaQuality: 96`, visually verified on each variant's exact vivid hero colour) in `apps/storefront/public/images/ingredients/`:
  - `cool-mint.webp` (`520×510`, `87.2 KB`), `lavender.webp` (`496×520`, `105.7 KB`), `manjistha.webp` (`520×340`, `60.2 KB`), `musk.webp` (`520×407`, `84.0 KB`), `sandalwood.webp` (`520×382`, `61.0 KB`), `coffee.webp` (`520×390`, `75.8 KB`), `palash.webp` (`520×374`, `58.5 KB`).
- Extended `HeroVariantKey`, `VARIANT_LABELS`, `INGREDIENT_PHOTO_PATHS`, and `HERO_ROLL_ON_SWATCHES` to **all 12 roll-on variants**, so clicking any pill smoothly animates the hero gradient, floating back/front ingredient cutouts (exit → swap → enter spring + continuous float), matching bottle photo, and `Add to Cart` SKU/price.
- Updated `BoldHero.tsx` swatch strip to horizontally swipe cleanly on mobile (`overflow-x-auto`) while wrapping cleanly on desktop (`sm:flex-wrap`) with `>= 44px` touch targets on every pill. Added an automated test verifying all 12 hero ingredient cutouts exist uniquely on disk.
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 63 — 2026-12-30 — Hide Empty Reels & Feedback and Lineup Poster Sections (Uncommitted)
- **What was done:** Updated `apps/storefront/src/components/HomeSections.tsx`:
  - Wrapped the **Reels & Feedback** section (`Real feedback lives here.`) in `{hasRealFeedback && (...)}` and removed the neutral preview fallback carousels, so the section stays completely hidden until at least one real reel/video or written review is added in Admin. Inside the section, videos and written reviews each render only when non-empty.
  - Gated the **Lineup Poster Showcase** section directly below Reels & Feedback behind `const SHOW_LINEUP_POSTER_SECTION = false;` so it stays hidden until explicitly requested to unhide (leaving `LineupPosterShowcase.tsx` intact for instant re-enabling).
- Updated `tests/e2e-audit-regressions.test.ts` to enforce both rules.
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build --workspace=@alcamist/storefront` → **all exit 0**. **Not committed or pushed.**

### Step 64 — 2026-12-30 — Festival Offers Page, Pop-up, Server-Verified Combos & Admin Manager (Uncommitted)
- **What was done:** Built a reusable seasonal **Festival Offers & Mix-and-Match Combos** system seeded with the **New Year Sale** and both requested combos:
  1. **Complete Freshness Combo (`₹599`)**: Any 1 Roll-On (60g) + Any 1 Single Alum Deo Bar (100g, Natural or Aloe Vera) + 1 Alum Spray Deo (100ml).
  2. **Pick Any 3 Roll-Ons (`₹399`)**: Mix & match any 3 Crystal Roll-On Sticks (60g).
- **Database migration (`supabase/migrations/20261230000002_festival_offers_and_combos.sql`):** Added `public.festival_offers` (singleton `id = 1`) and `public.combo_offers` with RLS policies (`public` reads active only, `admin` manages all) and `service_role` grants.
- **Shared helpers (`packages/shared/src/offers.ts`):** Added zero-zod festival themes (`new-year`, `diwali`, `holi`, `fresh`, `festive-red`, `classic`), 11 Indian festival presets, plain-English slot descriptions, slot eligibility validator, and exact integer-paise combo price splitter (`splitPaiseAcrossItems`).
- **Storefront:** Added `/offers` interactive combo builder (`FestivalOffersClient.tsx`), instant session-dismissible **Festival Offer Pop-up** (`FestivalOfferPopup.tsx`, suppressed on `/offers`, `/checkout`, `/order-success`, `/track-order`), header festival button (`SiteHeader.tsx`), combo support in `cart-store.ts`, `CartDrawer.tsx`, and `CheckoutClient.tsx`, and **100% server-authoritative combo validation, pricing, and aggregated stock checks** in `POST /api/checkout/create-order` (decomposing combos cleanly into `order_items` so existing `process_order_payment` stock deduction, tracking, packing slips, and emails work seamlessly).
- **Admin (`/offers` → "Festival Offers"):** Built a non-tech-friendly manager with **1-click Festival Presets**, visual colour theme picker, live banner preview, plain ON/OFF toggles (Offer Page, Pop-up, Header Button), dropdown combo slot builder (zero JSON/SKU editing), and `ConfirmActionForm` double confirmation on every change.
- **Tests:** Added `tests/festival-offers.test.ts` (7 tests covering exact paise splits, seeded ₹599/₹399 combos, slot rules, festival presets, combo-only checkout schema, admin schemas, and RLS migration checks).
- **What you need to do manually:** Run `supabase/migrations/20261230000002_festival_offers_and_combos.sql` in the Supabase SQL Editor to enable live editing from Admin `/offers`.
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 65 — 2026-12-30 — Quick-Edit Controls for Current Festival Offer in Admin (Uncommitted)
- **What was done:** Improved Admin `/offers` so editing the currently active offer or combo takes seconds for a non-tech admin:
  - Added a top **Current Offer Status** strip showing `LIVE` / `OFF (Hidden)` and `Pop-up: ON / OFF` badges, 1-click **`Hide / Show Pop-up`**, 1-click **`Turn Offer OFF / ON`**, and **`View Live Offers Page ↗`** (`STOREFRONT_PUBLIC_URL/offers`).
  - Added an inline **Quick Price ₹** update box directly on every combo card (`updateComboPriceQuickAction`) plus **`Duplicate`** (`duplicateComboOfferAction`, starts hidden so the admin can tweak before publishing) and a prominent **`Edit Combo Name, Price, Badge & Included Items`** drawer keyed by `updated_at` so forms stay freshly synced after every save.
  - Added a **`Clear`** button next to the optional offer end date in `FestivalOfferForm.tsx`.
  - Lowered storefront `festival-offers-v1` / `/offers` cache revalidation from `60s` → **`15s`** so Admin edits appear on the storefront almost immediately.
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 66 — 2026-12-30 — Live Sale Marquee Banner & Free Delivery Changed to ₹499 (Uncommitted)
- **What was done:**
  - Updated `AnnouncementBar.tsx` and `apps/storefront/src/app/layout.tsx` so the lime promo marquee automatically announces **`<Festival Name> is LIVE — Build your combo →`** (clickable link to `/offers`, dynamically updating whenever Admin switches festivals!) alongside active announcement bar promotions.
  - Updated **Free Delivery threshold from `₹699` → `₹499` (`49900` paise)** everywhere in code (`packages/shared/src/money.ts`, `store-data.ts`, `HomeSections.tsx`, `about/page.tsx`, `apps/admin/src/app/actions.ts`, `apps/admin/src/app/page.tsx`, `tests/shared.test.ts`, `tests/db-schema-rls.test.ts`) and added migration `supabase/migrations/20261230000003_free_shipping_499.sql` (updates `store_settings` and any existing `₹699` promotion copy).
- **What you need to do manually:** Run `supabase/migrations/20261230000003_free_shipping_499.sql` (plus `20261230000002_festival_offers_and_combos.sql` if not yet run) in the Supabase SQL Editor.
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 67 — 2026-12-30 — Pre-booking Mode (No Payment Taken, Live Admin Toggle, Stock & Alerts) (Uncommitted)
- **What was done:** Added a full **Pre-booking mode** (`checkout_mode = 'prebooking'` default) while keeping all Razorpay / paid-checkout code intact so switching back requires zero code changes:
  - **Migration (`supabase/migrations/20261230000004_prebooking_mode.sql`):** Added `store_settings.checkout_mode` (`'prebooking'` default | `'paid'`), expanded `orders.payment_status` with `'not_required'` and `orders.payment_gateway` with `'none'`, added `is_prebooking`, unique `idempotency_key`, `stock_decremented_at`, and `stock_restored_at`, allowed `'order_prebooked'` in `notification_logs`, added atomic `create_prebooking_order` RPC (idempotent, 3 open pre-bookings per phone under advisory lock, row-locked stock check & decrement, never negative), and updated `record_manual_order_status` to restore stock **exactly once** when cancelling a pre-booking.
  - **Storefront API & Alerts:** Added uncached `getLiveCheckoutMode()` and `GET /api/checkout/mode`; updated `POST /api/checkout/create-order` to read `checkout_mode` live, skip Razorpay completely in pre-booking mode, enforce honeypot + light timing check + per-IP/per-phone rate limits + idempotency + per-phone cap, and send the same merchant email alert template once (`order_prebooked`, subject marked `Pre-booking`, line `Payment: not taken (pre-booking)`, no full address, failed email never blocks); updated `POST /api/orders/track` to allow `'not_required'` with matching phone while leaking no address or phone.
  - **Storefront UI & Copy:** Updated `CartDrawer`, `CheckoutClient` (`Pre-book now` button, honeypot, zero Razorpay script load in pre-booking mode), `OrderSuccessPage` (`Pre-booking Confirmed` + summary + copy/WhatsApp actions, never says "Payment received"), `TrackOrderClient`, `FestivalOffersClient`, `HomeSections`, `About`, `FAQ`, `SiteFooter`, and all 4 policy pages (`Privacy`, `Terms`, `Refunds`, `Shipping`) to adapt wording automatically from `checkout_mode` with zero `"prepaid"` wording while pre-booking is active.
  - **Admin:** Added **Checkout mode** toggle in `/settings`; updated `/orders` (Active Queue includes `not_required`, **`Pre-booking`** badge, `All / Pre-bookings / Paid` filter), `/orders/[id]`, `/api/orders/summary` (badge & alerts), `/api/orders/export` (`Order Type` column), and Overview `/` (revenue counts **only `payment_status = 'paid'`**, separate **`Pre-booked value, not collected`** card, pre-booking alerts in `Recent Alerts`).
  - **Tests:** Added `tests/prebooking-mode.test.ts` (email template, schema, gateway-skip, abuse checks, revenue exclusion, PGlite atomic stock/idempotency/cancel-restore/phone-cap).
- **What you need to do manually:** Run `supabase/migrations/20261230000004_prebooking_mode.sql` in the Supabase SQL Editor. No new environment variables needed!
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 68 — 2026-12-30 — Live 48-Hour Sale Countdown Timer & Admin Quick Presets (Uncommitted)
- **What was done:** Added a hydration-safe ticking countdown timer (`SaleCountdown.tsx`) shown across the **lime marquee**, **Festival Offer pop-up**, and **`/offers` hero banner**, plus upgraded Admin **Festival Offers** (`FestivalOfferForm.tsx`) from `date` to `datetime-local` with 1-click **`+24h`**, **`+48h`**, **`+72h`**, **`+7 Days`**, and **`Clear`** buttons and an active IST countdown badge on the status strip. Added migration `supabase/migrations/20261230000005_set_48h_sale_countdown.sql` setting a **48-hour countdown** on the live sale, and unit tests in `tests/festival-offers.test.ts`.
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0**. **Not committed or pushed.**

### Step 69 — 2026-12-30 — Full SEO Readiness Across Storefront & Admin (Uncommitted)
- **What was done:**
  - **Canonical host & indexing hygiene:** Added `apps/storefront/src/lib/site-url.ts` (`getSiteUrl()`, `canonicalUrl()`, `stripBrandSuffix()` defaulting to `https://alumist.shop`, removing all legacy `alcamist.in` fallbacks) and `apps/storefront/src/proxy.ts` (`308` redirects for `www.`, `*.vercel.app`, and HTTP→HTTPS while skipping `/api/` webhooks; `X-Robots-Tag: noindex, nofollow, noarchive` on `/checkout`, `/order-success`, `/track-order`, `/api/`, and preview hosts). Updated `next.config.ts` (`trailingSlash: false`, permanent redirects `/products→/#shop`, `/track→/track-order`, `/combos→/offers`, explicit HSTS header), `robots.ts` (references `sitemap.xml`, disallows private routes, never blocks assets), and `sitemap.ts` (21 live indexable URLs with `lastModified`, `/offers` when active, zero `noindex` routes). Verified Admin stays completely non-indexable (`Disallow: /`, `X-Robots-Tag`, `meta robots`, `private, no-store`).
  - **Metadata, icons, manifest & 1200×630 OG images:** Switched `<html lang="en-IN">` and aligned `themeColor` (`#00875A`) across `layout.tsx` and `manifest.ts`. Generated `icon.svg`, `icon.png`, `apple-icon.png`, `public/icons/icon-{192,512}.png`, `public/images/alumist-logo.png`, and 5 clean non-overlapping `1200×630` OG JPEGs (`og-home.jpg`, `og-roll-on.jpg`, `og-body-bar.jpg`, `og-spray-deo.jpg`, `og-guides.jpg`). Fixed double `| Alumist | Alumist` title bug via `stripBrandSuffix()`. Added unique titles, meta descriptions, self-referencing canonicals, Open Graph, and Twitter tags to every public route; added `robots: { index: false, follow: false }` to `/track-order` (alongside `/checkout` and `/order-success`); added branded `not-found.tsx` returning HTTP `404`.
  - **Structured data (JSON-LD):** Added `Organization` + `WebSite` on `/`; upgraded `Product` on `/products/[slug]` (`priceValidUntil`, `itemCondition`, live `availability`, deterministic year computation, `aggregateRating`/`Review` **only when real approved reviews exist**); upgraded `Article` on `/guides/[slug]` (`dateModified`, `publisher` with logo); added `FAQPage` matching visible FAQs on `/faq`; added reusable visible `<Breadcrumbs />` + `BreadcrumbList` JSON-LD across products, guides, routine, about, FAQ, contact, and policies.
  - **Cross-links & factual copy:** Added **Related Care Guides** links on product pages and **Shop Related Products** links on guide pages. Updated stale `"five everyday options"` copy in `articles-data.ts`, `about/page.tsx`, `faq/page.tsx`, and `routine/page.tsx` to accurately reflect **12 roll-on variants**.
  - **Tests:** Added `tests/seo-audit.test.ts` (13 tests covering canonicals, unique titles/descriptions, double-branding prevention, `robots.txt` on both apps, `sitemap.xml`, `proxy.ts` redirects/headers, JSON-LD presence, zero `alcamist.in` leftovers, stale 5-variant wording, and OG/icon asset checks).
- **Commands run:** `npm run typecheck; npm run lint; npm test; npm run build` → **all exit 0** (`typecheck` PASS, `lint` PASS 0 errors / 1 pre-existing warning on `apps/admin/src/components/LoginForm.tsx:45`, `test` **94/94** PASS across 13 files, both builds PASS). Verified live localhost rendered HTML, JSON-LD parsing, `robots.txt`, `sitemap.xml` (21/21 HTTP `200`), `manifest.webmanifest`, `404` status, and `X-Robots-Tag` headers (`FAILURES=0`). **Not committed or pushed.**

### Step 70 — 2026-12-30 — Site-Wide Pricing & Mathematics Audit Fixes
- **What was fixed:**
  - **Combo strikethrough vs. `Save ₹X` mismatch (`/offers`):** `FestivalOffersClient.tsx` previously displayed `totalMrpPaise` (`₹1,097`) struck through right beside `totalRegularPricePaise - comboPricePaise` (`Save ₹128`), which looked like `₹1,097 - ₹599 = ₹128`. Added shared `computeComboPricingBreakdown()` in `packages/shared/src/offers.ts` (reused by both `FestivalOffersClient.tsx` and `CartDrawer.tsx`) guaranteeing `compareAtPaise - comboPricePaise === savingsPaise` on the same base, plus a separate muted `MRP ₹X · Save ₹Y off MRP` line when `mrpTotal > regularTotal`.
  - **Free-shipping remaining amount (`CheckoutClient.tsx`):** Switched manual `freeShippingThresholdPaise - estimate.subtotalPaise` to `estimate.amountToFreeShippingPaise` from `calculateOrderTotals()` so discounts are never bypassed.
  - **Pre-booking summary totals (`order-success/page.tsx` & `packing-slip/page.tsx`):** Selected and rendered `subtotal_paise`, `discount_paise`, and `tax_paise` (when `> 0`) on the `/order-success` pre-booking summary so line items always sum to `total_paise`; updated Admin packing slip to display `Estimated Total (not collected)` + pre-booking note when `payment_status === 'not_required'` and render `tax_paise` when `> 0`.
  - **Free-shipping boundary copy alignment:** Aligned `faq/page.tsx`, `policies/shipping/page.tsx`, and `policies/terms/page.tsx` to match `calculateOrderTotals()` (`>= ₹499` is Free; `< ₹499` is `₹60`).
  - **Admin numeric input guards (`actions.ts`):** Added `Number.isFinite` and non-negative guards across store settings, variant price/MRP, and promotion actions; treated blank or `0` `maxDiscountRupees` cleanly as `null` (no cap) instead of silently capping discounts at `₹0`.
- **Tests:** Added regression test in `tests/festival-offers.test.ts` reproducing the exact `₹727` selling / `₹1,097` MRP / `₹599` combo case plus MRP-only and no-savings edge cases.


