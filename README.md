# Kedu Holdings

Kedu Holdings is a multi-business corporate website and a collection of interactive product and operations previews. It is built with Next.js App Router and React. Most portfolio pages share a central site shell, while Kedu Connect and Kedu OS have dedicated experiences. A small set of enquiry forms persist submissions through Supabase-backed API routes; many other interactive experiences are illustrative demos.

> **Project status:** The public website and its demos are in the repository. Some enquiry endpoints require Supabase configuration. Kedu Connect live payments and network activation are not enabled by default and require external services, credentials, and operational approval. Read [KWETU_CONNECT_SETUP.md](./KWETU_CONNECT_SETUP.md) before configuring that system.

## Contents

- [What the project includes](#what-the-project-includes)
- [Technology](#technology)
- [Routes](#routes)
- [How the code is organized](#how-the-code-is-organized)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [Supabase and enquiry flows](#supabase-and-enquiry-flows)
- [Kedu Connect readiness](#kedu-connect-readiness)
- [Tests and quality checks](#tests-and-quality-checks)
- [Deployment](#deployment)
- [Demo and production boundaries](#demo-and-production-boundaries)
- [Project documentation](#project-documentation)

## What the project includes

- **Corporate website:** Group information, business directory, locations, careers, contact, and individual business pages.
- **Business experiences:** Interactive storefront/catalogue demonstrations, including general retail, hardware, agrovet, electronics, farms, foods, bites, and millers, plus focused experiences for apartments, rides, cyber services, logistics, safaris, technologies, warehouses, industries, brands, advertising, and other portfolio businesses.
- **Kedu Connect:** A dedicated business page for satellite internet, community Wi-Fi, wireless coverage, wired networking and installation enquiries. The published hotspot passes are KSh 10 for 30 minutes, KSh 40 for a full day and KSh 700 for a month, each at 10 Mbps. The page covers Taveta, Wundanyi, Voi and Mwatate; exact-site availability and live payment activation remain configuration-dependent.
- **Kedu OS:** Role-based portal previews for command, admin, workforce, supplier, customer, and partner roles. The included accounts and records are demonstrations, not production identity or operational data.
- **Operational examples:** A plastic pyrolysis calculator, illustrative pricing and product information, sample media, and planning documentation.
- **Persisted enquiry intake:** Logistics, Safaris, and Kedu Technologies APIs can save customer enquiries when their Supabase configuration and migrations are available.

## Technology

- Next.js 16 with the App Router
- React 19
- JavaScript/JSX and TypeScript
- CSS Modules and global styles; Tailwind CSS v4 is included in the build tooling
- Supabase JavaScript client and Supabase SSR helpers
- Bun for dependency installation and project scripts
- Node.js test runner for unit tests and Playwright for browser tests
- Vercel configuration for deployment

The checked-in package manifest currently uses the package name `nextjs-template`. The project does not specify a pinned Node.js or Bun version in a version file.

## Routes

### Corporate site

| Route | Purpose |
| --- | --- |
| `/` | Group homepage |
| `/about` | Company information |
| `/businesses` | Portfolio directory |
| `/businesses/[slug]` | Business-specific page or interactive experience |
| `/businesses/kedu-connect` | Kedu Connect services, hotspot prices, coverage towns and installation enquiries |
| `/businesses/kedu-communication`, `/businesses/kwetu-connect` | Permanent redirects to `/businesses/kedu-connect` |
| `/locations` | Locations information |
| `/careers` | Careers information and contact path |
| `/contact` | Contact information and WhatsApp enquiry draft |
| `/connect` | Permanent redirect to `/businesses/kedu-connect` |

The portfolio slug catalogue is defined in `src/components/KeduSite.jsx`. It includes pages such as `apartments`, `general-shop`, `hardware`, `agrovet`, `electronics`, `farms`, `foods`, `bites`, `cyber`, `technologies`, `logistics`, `warehouses`, `rides`, `safaris`, `industries`, `brands`, `adverts`, `millers`, and `kedu-connect`. The route is generated from the configured catalogue; unknown slugs return a not-found page.

### Kedu Connect customer and staff pages

| Route | Purpose |
| --- | --- |
| `/communication` | Permanent redirect to the Kedu Connect business page |
| `/communication/connect` | Customer connection entry |
| `/communication/portal` | Customer Wi-Fi portal and payment status experience |
| `/communication/demo-hotspot` | Simulated hotspot/payment walkthrough |
| `/communication/admin/login` | Staff sign-in |
| `/communication/admin` | Staff management interface; requires configured backend |
| `/communication/admin/demo` | Read-only sample staff console |

### Kedu OS

| Route | Purpose |
| --- | --- |
| `/os` | Kedu OS overview and demo portal access |
| `/os/login` | Demo account selection |
| `/os/[portal]` | Role-specific portal preview (`command`, `admin`, `workforce`, `supplier`, `customer`, or `partner`) |

### API endpoints

| Endpoint | Purpose |
| --- | --- |
| `/api/logistics/requests` | Validate and persist a Logistics customer request |
| `/api/safaris/enquiries` | Validate and persist a Safaris enquiry |
| `/api/technologies/enquiries` | Validate and persist a Technologies enquiry and return a reference |
| `/api/communication/*` | Staff-authorized Kedu Connect status, package, and location management |
| `/api/connect/packages` | List eligible hotspot packages for live locations |
| `/api/connect/checkout` | Create a pending hotspot payment and initiate the configured M-PESA flow |
| `/api/connect/status/[paymentId]` | Return limited payment status using its status token |
| `/api/mpesa/callback` | Receive the configured M-PESA callback |
| `/api/internal/communication/payment-worker` | Verify queued payment callbacks and process payment records |
| `/api/internal/communication/activation-worker` | Request and record network activation through the configured bridge |
| `/api/os/demo-login`, `/api/os/demo-session`, `/api/os/demo-logout` | Handle Kedu OS demonstration sessions |
| `/api/rides/requests` | Validate and persist customer or demo ride requests |
| `/api/rides/dispatch` | Protected dispatch queue and lifecycle state transitions; demo requests are rejected |

## How the code is organized

```text
src/
  app/                 App Router pages, layouts, metadata and API handlers
    api/               Server-side endpoints
    businesses/        Portfolio directory and slug pages
    communication/     Kedu Connect experiences
    os/                Kedu OS demo portals
  components/          Shared site shell and business experiences
  lib/                 Validation, metadata, calculators and server helpers
supabase/
  migrations/          Ordered SQL schema and function changes
public/
  images/              Site and demo imagery
  audio/               Demo audio guides
  videos/              Demo walkthroughs
  files/               Downloadable materials
e2e/                   Playwright browser tests
docs/                  Architecture, product and operating drafts
```

Key files include:

- `src/app/layout.tsx` — root layout and site-wide metadata.
- `src/app/page.jsx` — homepage route.
- `src/components/KeduSite.jsx` — shared corporate shell and portfolio page dispatcher.
- `src/lib/kwetu-connect/server.js` — server-side Supabase and staff-context helpers.
- `src/lib/plasticPyrolysisCalculator.mjs` — calculator logic.
- `supabase/migrations/` — database definitions and security policies.
- `playwright.config.mjs` — browser-test server and browser configuration.

## Run locally

### Prerequisites

Install Bun and Git. A supported Node.js installation is also needed by the JavaScript toolchain. The repository does not pin exact runtime versions; use versions compatible with the checked-in Next.js dependencies.

### Install and start

```bash
git clone https://github.com/eodenyire/keduholdings.git
cd keduholdings
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Next.js, normally `http://localhost:3000`. Most public pages and client-side demonstrations can be explored without configuring Supabase. Backend-backed forms and Kedu Connect staff/live features require the relevant environment variables and database setup.

### Available commands

```bash
bun run dev        # Start the Next.js development server
bun run build      # Create a production build
bun run start      # Serve a production build
bun run lint       # Run ESLint
bun run typecheck  # Run TypeScript checks
bun run test       # Run Node.js unit tests
bun run test:e2e   # Run Playwright browser tests
```

## Configuration

There is no committed `.env.example`. Keep local secrets in an untracked `.env.local` file and configure production secrets in the deployment platform. The repository's `.gitignore` excludes `.env*` files. Never commit service-role keys, M-PESA credentials, worker secrets, or callback tokens.

### Enquiry intake

The Logistics, Safaris, and Technologies API routes share these server environment variables:

| Variable | Purpose |
| --- | --- |
| `KEDU_LOGISTICS_SUPABASE_URL` | Supabase project URL used by the enquiry APIs |
| `KEDU_LOGISTICS_SUPABASE_PUBLISHABLE_KEY` | Publishable/anonymous key used for the restricted enquiry RPCs |

Apply the applicable SQL migrations before expecting these forms to persist data. If the required environment or database functions are unavailable, the APIs cannot save enquiries.

### Kedu Connect

The full Kedu Connect configuration has additional requirements:

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Public/publishable key used for staff sign-in |
| `SUPABASE_SECRET_KEY` | Server-only key for protected Kedu Connect database operations |
| `DARAJA_ENVIRONMENT` | M-PESA Daraja environment selection |
| `DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET` | Daraja API credentials |
| `DARAJA_SHORTCODE`, `DARAJA_PASSKEY` | STK Push business details |
| `DARAJA_TRANSACTION_TYPE` | Optional transaction type, as supported by the integration |
| `DARAJA_CALLBACK_TOKEN` | Shared token used to authenticate callback requests |
| `DARAJA_CALLBACK_URL` | Public HTTPS callback URL |
| `NETWORK_ACTIVATION_URL` | Network provisioning bridge endpoint |
| `NETWORK_ACTIVATION_SECRET` | HMAC secret for signed activation requests |
| `KWETU_WORKER_TOKEN` or `CRON_SECRET` | Bearer secret for internal processing workers |
| `KWETU_LIVE_SALES_ENABLED` | Explicit live-sales feature gate; keep `false` until readiness checks are complete |

The publishable key is safe to send to the browser; the secret key stays server-only. `SUPABASE_JWKS_URL` is not currently consumed by this app's Supabase Auth client flow. Run `pnpm run verify:daraja:sandbox-oauth` only in an environment where the Daraja Sandbox credentials are injected securely; the verifier does not print or save the access token. An Express callback route template is available at `templates/daraja-express/stk-push-callback.mjs`. The list is a summary, not a substitute for the exact readiness checklist. See [KWETU_CONNECT_SETUP.md](./KWETU_CONNECT_SETUP.md) for migration order, worker operation, and launch requirements. `NEXT_DIST_DIR` can override the default Next.js build output directory. `KEDU_OS_DEMO_SECRET` can configure the demo-session signing secret; the demo is not production authentication.

### Kedu Rides

Kedu Rides uses the existing `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` server configuration. Apply `supabase/migrations/20261222120000_kedu_rides_foundation.sql` and then `supabase/migrations/20261222121000_kedu_rides_phase1_operations.sql` after reviewing them in the intended Supabase project. Phase 1 adds Auth-linked rider/driver profiles, pending driver approval, availability, rider-owned bookings and cancellation, trip lifecycle events, driver accept/decline, payment ledger/earnings fields, and feedback records. Rides tables are service-role-only from the browser.

| Variable | Purpose |
| --- | --- |
| `RIDE_DISPATCH_TOKEN` | Server-only bearer secret for the initial protected dispatch queue and state-transition endpoint |

The authenticated registration endpoint is `/api/rides/auth/register`. Live customer requests must be submitted by a Supabase-authenticated rider through `/api/rides/requests`; rider trips and cancellation are available at `/api/rides/trips`. Approved drivers use `/api/rides/driver/decision` for accept/decline, pickup and trip lifecycle actions. Staff use `/os/kedu-rides-dispatch`, which calls `/api/rides/dispatch/staff` and does not expose `RIDE_DISPATCH_TOKEN` to browsers.

The existing public Rides component still contains the earlier prototype/demo presentation and must be converted to browser Auth/session, live request status, feedback and payment-ledger UX before launch. Daraja callbacks remain persistence/reconciliation infrastructure only: do not enable real charges or payouts until the migration is applied, Auth users and staff roles are provisioned, a callback HTTPS URL and token are configured, Daraja credentials are injected securely, and the owner approves the fare/driver-earnings policy. The current completion calculation uses an explicitly temporary 80% driver-earnings placeholder and is not a payout policy.

## Supabase and enquiry flows

SQL migrations are kept under `supabase/migrations/` and should be applied in timestamp order. They define the Kedu Connect schema and restricted RPCs, plus separate enquiry intake functions for Logistics, Safaris, and Technologies.

The three enquiry APIs are intended to save a request, not confirm a booking, quote, payment, or service delivery. The Logistics and Safaris experiences can prepare a WhatsApp draft after a successful save. The Technologies form returns a reference. The corporate contact form opens a WhatsApp draft and does not persist the submitted details.

For access-control details and operational assumptions, review the SQL migration comments, API route handlers, and the Kedu Connect architecture/setup documents before changing database permissions or enabling live services.

## Kedu Connect readiness

The repository contains an implementation path for M-PESA hotspot checkout and network activation. The public rate card lists KSh 10 for 30 minutes, KSh 40 for a full day and KSh 700 for a month at 10 Mbps. This is a published rate card, not a live package catalogue: the portal lists only active packages, and no active packages are seeded for live sales. Code presence does not mean the service is live. The setup documentation describes the Supabase project as paused, migrations as unapplied, and production Daraja credentials and the network/RADIUS bridge as unavailable. Locations are seeded as planned, and live sales are disabled by default.

Before enabling live sales, the operator must resume and configure the intended Supabase project, apply and review all migrations, provide production payment and network credentials, configure trusted worker execution, validate callback and activation behavior, and complete the documented operational checks. A network activation bridge and external worker scheduler are not provided by this repository. Do not enable real payments until the checklist in [KWETU_CONNECT_SETUP.md](./KWETU_CONNECT_SETUP.md) has been completed.

## Tests and quality checks

### Unit tests

`bun run test` invokes Node's built-in test runner for:

- The plastic pyrolysis calculator
- Logistics request validation
- Safaris enquiry validation
- Technologies enquiry validation and handler behavior

### Browser tests

`bun run test:e2e` runs Playwright specs in `e2e/`. Current coverage includes adverts, brands, logistics, millers, Kedu OS role management, the pyrolysis calculator, and portal navigation. Install the browser before running locally:

```bash
bunx playwright install chromium
bun run test:e2e
```

The Playwright configuration starts a local development server on port `3100` and uses a separate `.next-e2e` build directory. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if Chromium is installed at a non-default path. In CI, the workflow installs Chromium with system dependencies.

### CI

`.github/workflows/pyrolysis-calculator-e2e.yml` runs on pushes to `main` and pull requests when calculator-related files match its path filters. It installs dependencies, then runs the unit and end-to-end suites. The workflow does not currently run lint, typecheck, or production-build checks.

## Deployment

`vercel.json` configures the project for Vercel with the Next.js framework, Bun install, and `bun run build`. The repository's project notes describe the `main` branch as connected to the Vercel project. Configure only the environment variables needed for enabled features in Vercel. Keep live payment and activation variables disabled until the full Kedu Connect readiness process is complete.

The static/public site can be deployed independently of live payment provisioning, but server-backed enquiry experiences need their Supabase project, migrations, and runtime variables configured.

## Demo and production boundaries

Many pages deliberately present sample or simulated data. In particular:

- Storefront catalogues, inventory, checkout, payments, orders, bookings, reservations, and tracking are demonstrations; they do not create real transactions.
- Apartments and rides display illustrative availability, rates, drivers, routes, dispatch, and payment information.
- Kedu OS uses fictional demo accounts and sample records. Its preview changes are not connected to real business records or production staff authentication.
- Kedu Connect's demo hotspot and sample staff console are simulations. A demo payment reference does not represent a real payment or internet connection.
- Warehousing, industries, and other portfolio pages may describe planned concepts rather than active operations.
- The general contact form prepares a WhatsApp message but does not send it automatically or save it in the application database.

Check the feature's on-page notice and related documentation before presenting a demo capability as an operating service.

## Project documentation

- [WEBSITE-SPEC.md](./WEBSITE-SPEC.md) — corporate site scope, content, and launch notes.
- [KWETU_CONNECT_ARCHITECTURE.md](./KWETU_CONNECT_ARCHITECTURE.md) — Kedu Connect architecture and data flows.
- [KWETU_CONNECT_SETUP.md](./KWETU_CONNECT_SETUP.md) — environment setup, migrations, and operational readiness checklist.
- [docs/os/KEDU-OS-PRD.md](./docs/os/KEDU-OS-PRD.md) — Kedu OS product requirements.
- [docs/os/KEDU-OS-ENTERPRISE-ARCHITECTURE.md](./docs/os/KEDU-OS-ENTERPRISE-ARCHITECTURE.md) — proposed Kedu OS architecture.
- [docs/os/KEDU-OS-REPORTING-ANALYTICS-SCHEMA.md](./docs/os/KEDU-OS-REPORTING-ANALYTICS-SCHEMA.md) — reporting and analytics schema planning.
- `docs/` also contains business-specific specifications, asset sources, pricing proposals, and operational drafts.
