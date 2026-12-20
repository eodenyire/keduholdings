# Architecture: Kedu Holdings Website and Kedu OS Boundary

## Public website overview

The production site uses Next.js App Router. Route-level `page.jsx` modules in `src/app/` select a page view and render the shared client component `src/components/KeduSite.jsx`. The component owns the shared header/footer, presentation, static portfolio catalogue, navigation state and WhatsApp enquiry form behavior.

## Routes

- `/` — home and portfolio overview.
- `/about` — verified company overview.
- `/businesses` — portfolio directory.
- `/businesses/[slug]` — shared business profile template.
- `/locations` — headquarters and owner-provided town/city locations, without unverified street directions.
- `/careers` — general opportunity enquiries; no current vacancies implied.
- `/contact` — phone, WhatsApp and a client-side form that opens a pre-filled WhatsApp message.
- `/connect` — planning-stage Kwetu Connect offering; no live customer connection, payment or voucher flow.

## Current data and integrations

Public portfolio data is a static front-end array in `src/components/KeduSite.jsx`. The website enquiry form does not persist data. Separate Kwetu Connect API routes and database migrations exist, but `KWETU_CONNECT_ARCHITECTURE.md` reports production backend setup as incomplete and live sales as disabled. The public site links to `/os`, but that route opens only the demo application; there is no CRM, Slack or time-tracking integration. The public site must not query internal operational tables directly. Future public-to-internal integrations require an approved server-side API with validation, spam controls, consent handling and least-privilege data exposure.

## Kedu OS proposal boundary

The demo implementation is in `src/app/os/`, `src/app/api/os/` and `src/lib/kedu-os/`. `/os` and `/os/login` provide the public entry and demo account picker; `/os/[portal]` maps roles to separate portal views and checks the signed demo cookie. `src/app/os/portal-client.jsx` provides the six fictional experiences, with mutations stored in browser `localStorage` per demo identity. The login API validates the request origin against host/proxy host and issues short-lived demo-only cookies. Public demo credentials and the fallback signing key must not be treated as production identity controls. There is no Kedu OS database, production persistence, MFA, real audit service or live operating integration.

Draft planning documents are `docs/os/KEDU-OS-PRD.md` and `docs/os/KEDU-OS-ENTERPRISE-ARCHITECTURE.md`. They propose a dedicated authenticated application/deployment and cloud database project, separate from the public website and Kwetu Connect; a modular monolith; PostgreSQL domain boundaries; server-side authorization and RLS; audited, idempotent transactions; and provider-neutral integration adapters. Production module scope and first pilot site still require owner confirmation.

## Components and conventions

The shared website file includes header/footer, reusable page hero, section heading, business card, contact band and page views. Use `next/link` for route navigation. Keep public page content factual and mark representative generated photography as illustrative until replaced by Kedu-approved assets. Keep phone and WhatsApp destinations aligned with the owner-provided number. Any website-to-OS connection must use an approved, validated server-side API rather than direct database access.
