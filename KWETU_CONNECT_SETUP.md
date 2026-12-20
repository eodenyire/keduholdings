# Kwetu Connect deployment and activation guide

## Current launch behavior

The site includes the Communications landing page, a captive-portal interface, a staff-only operations console, location-scoped draft packages, the PostgreSQL schema, a Daraja STK Push/callback flow, and a signed hand-off to a network provisioner. It intentionally does **not** collect money while a required service is unconfigured. The five locations are seeded as `planned`, no package prices are preloaded, and live sales are disabled by default.

The existing Kedu Supabase project is currently paused. The migration has not been applied. No Safaricom Daraja production keys, shortcode/passkey, or router/RADIUS activation bridge were present during implementation. Therefore this release is integration-ready but is not yet an operating ISP billing or provisioning service.

## Routes

- `/communication` — Kwetu Communication public information page.
- `/communication/portal?site=chala` — customer captive portal for an SSID/site.
- `/communication/admin` — staff-only command centre.
- `/communication/admin/login` — Supabase Auth staff login.
- `/api/connect/packages` — lists only active packages at live locations.
- `/api/connect/checkout` — creates an STK Push only when database, Daraja, network activation and live-sales configuration are all ready.
- `/api/mpesa/callback` — callback token check, transaction lookup, amount/phone/receipt match and independent Safaricom STK status query before activation.

## Required production configuration

Set these as encrypted environment variables on the existing Vercel project. Do not put secret values in source control or send them in ordinary chat.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. Public URL only; not a secret. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key used by staff login. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only database key. Never expose with a `NEXT_PUBLIC_` prefix. |
| `DARAJA_ENVIRONMENT` | `sandbox` for controlled testing; `production` only after approvals and end-to-end tests. |
| `DARAJA_CONSUMER_KEY` / `DARAJA_CONSUMER_SECRET` | Safaricom Daraja API credentials. |
| `DARAJA_SHORTCODE` / `DARAJA_PASSKEY` | Approved M-PESA business details. |
| `DARAJA_TRANSACTION_TYPE` | Usually `CustomerPayBillOnline`; confirm the correct value for the Kedu shortcode. |
| `DARAJA_CALLBACK_TOKEN` | High-entropy random callback secret. |
| `DARAJA_CALLBACK_URL` | Public HTTPS callback URL, e.g. `https://www.kwetuholdings.com/api/mpesa/callback?token=<same-random-callback-token>`. Use the confirmed production domain. |
| `NETWORK_ACTIVATION_URL` | HTTPS endpoint for Kedu’s network-provisioning bridge/RADIUS integration. |
| `NETWORK_ACTIVATION_SECRET` | Shared HMAC secret for signing provisioning events. |
| `KWETU_LIVE_SALES_ENABLED` | Keep `false` until every site and payment/network test is approved; set to `true` only for a deliberate live launch. |

## Database and staff setup

1. Intentionally resume the existing `Kedu Holdings` Supabase project, confirming its plan, cost and retention settings first.
2. Apply `supabase/migrations/20261220000000_kwetu_connect.sql` using Supabase migrations. The migration creates location, role, package, payment, subscription, asset and activation-event tables with row-level security enabled and no public table policies.
3. Configure the Supabase variables in Vercel. Create staff accounts in Supabase Auth, then add corresponding `kwetu_staff_profiles` rows using the user UUID. The migration defaults profiles to inactive. Assign one of the listed roles and a location scope where appropriate.
4. Sign in at `/communication/admin/login`. The operations console reports real database data and restricts package management by staff role/location.

The migration seeds Chala, Taveta, Wundanyi, Voi and Mwatate in **planned** status and does not seed prices. A communication administrator can mark a location live only after attesting to licence/radio approvals, written upstream resale authorization and a successful network test. New packages begin as drafts. A package cannot be activated while its location is not live.

## M-PESA transaction controls

The payment callback is correlated to a stored CheckoutRequestID. It rejects mismatched phone, amount or missing receipt, checks the Daraja STK Query result, and conditionally advances only a pending payment. Duplicate callbacks therefore do not create a second subscription. Failed/cancelled requests do not authorize access. The STK Push is never treated as payment confirmation.

Test in Daraja sandbox first, including successful payment, user cancellation, timeout, delayed callback, duplicate callback, wrong amount/reference, callback retry and customer status polling. Do not test production with real customer funds until the service and compliance gates are satisfied.

## Network activation contract

After Safaricom verification, the application sends a JSON POST to `NETWORK_ACTIVATION_URL`. It includes `X-Kwetu-Event`, `X-Kwetu-Event-Id` (stable idempotency key), and `X-Kwetu-Signature: sha256=<HMAC-SHA256 of the exact raw JSON body using NETWORK_ACTIVATION_SECRET>`. The bridge must verify the signature, deduplicate the event ID, validate the site/package, provision the subscriber through the authorized router/RADIUS controller and return JSON `{ "status": "active", "reference": "..." }` only after access is actually enabled. Any other response leaves the payment verified but the subscription in provisioning/pending state; it must never trigger a second charge.

Each public hotspot router still needs its captive-portal and walled-garden configuration. Fixed home/office broadband should use a separately provisioned PPPoE/RADIUS or managed-CPE workflow, not the public hotspot login. Keep router management endpoints private and never expose them to the public portal.

## External gates

Buying network hardware is not itself authorization to resell internet. Before enabling a real site, obtain CA guidance on the appropriate provider licence and any radio approvals; get written upstream-provider permission for paid hotspot/fixed-broadband resale; confirm site-specific service capacity; and test power/backhaul redundancy. A consumer Starlink plan must not be assumed to permit resale. The earlier Chala ISP blueprint contains the licensing and pilot-budget analysis.
