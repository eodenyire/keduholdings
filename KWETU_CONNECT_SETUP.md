# Kwetu Connect deployment and activation guide

## Current launch behavior

The site includes the Communications landing page, a captive-portal interface, a staff-only operations console, location-scoped draft packages, the PostgreSQL schema, a Daraja STK Push/callback flow, and a signed hand-off to a network provisioner. It intentionally does **not** collect money while a required service is unconfigured. The five locations are seeded as `planned`, no package prices are preloaded, and live sales are disabled by default.

The existing Kedu Supabase project is currently paused. The migration has not been applied. No Safaricom Daraja production keys, shortcode/passkey, or router/RADIUS activation bridge were present during implementation. Therefore this release is integration-ready but is not yet an operating ISP billing or provisioning service.

## Routes

- `/communication` — Kwetu Communication public information page.
- `/communication/connect?site=chala&ssid=Chala%20Connect` — unified customer and staff entry point. The page shows availability from the public package API and carries the site/SSID into the customer portal.
- `/communication/portal?site=chala` — customer captive portal for an SSID/site.
- `/communication/admin` — staff-only command centre.
- `/communication/admin/login` — Supabase Auth staff login.
- `/api/connect/packages` — lists active hotspot packages at live locations; fixed broadband is a separate install journey.
- `/api/connect/checkout` — creates an STK Push only when database, Daraja, worker, network activation and live-sales gates are all ready.
- `/api/mpesa/callback` — validates the callback token, stores a minimized, unique event and acknowledges it. It does not provision the router.
- `/api/internal/communication/payment-worker` — verifies callback events, checks the stored order and independently queries Daraja before confirming payment.
- `/api/internal/communication/activation-worker` — retries signed network provisioning and activates access only after the network bridge confirms it.

## Required production configuration

Set these as encrypted environment variables on the existing Vercel project. Do not put secret values in source control or send them in ordinary chat.

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_PUBLISHABLE_KEY` | Public/publishable key used by staff sign-in; safe to expose to the browser. |
| `SUPABASE_SECRET_KEY` | Privileged, server-only database key. Never expose to a browser or add a `NEXT_PUBLIC_` prefix. |
| `DARAJA_ENVIRONMENT` | `sandbox` for controlled testing; `production` only after approvals and end-to-end tests. |
| `DARAJA_CONSUMER_KEY` / `DARAJA_CONSUMER_SECRET` | Safaricom Daraja API credentials. |
| `DARAJA_SHORTCODE` / `DARAJA_PASSKEY` | Approved M-PESA business details. |
| `DARAJA_TRANSACTION_TYPE` | Usually `CustomerPayBillOnline`; confirm the correct value for the Kedu shortcode. |
| `DARAJA_CALLBACK_TOKEN` | High-entropy random callback secret. |
| `DARAJA_CALLBACK_URL` | Public HTTPS callback URL, e.g. `https://www.kwetuholdings.com/api/mpesa/callback?token=<same-random-callback-token>`. Use the confirmed production domain. |
| `NETWORK_ACTIVATION_URL` | HTTPS endpoint for Kedu’s network-provisioning bridge/RADIUS integration. |
| `NETWORK_ACTIVATION_SECRET` | Shared HMAC secret for signing provisioning events. |
| `KWETU_WORKER_TOKEN` or `CRON_SECRET` | High-entropy bearer secret for the payment and activation worker endpoints. Configure a trusted scheduler to call both endpoints. |
| `KWETU_LIVE_SALES_ENABLED` | Keep `false` until every site and payment/network test is approved; set to `true` only for a deliberate live launch. |

The staff login server page passes only `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the browser; the secret key is used only by server-side code. `SUPABASE_JWKS_URL` is not currently needed by this app's Supabase Auth client flow. Configure secrets in the deployment's encrypted environment settings, not in source control or ordinary chat.

## Database and staff setup

1. Intentionally resume the existing `Kedu Holdings` Supabase project, confirming its plan, cost and retention settings first.
2. Apply `supabase/migrations/20261220000000_kwetu_connect.sql`, then `supabase/migrations/20261220000100_kwetu_connect_platform_extensions.sql` using Supabase migrations. The additive extension adds customers, service addresses, invoices, allocations, provider events, callback and activation worker queues, network accounts/sessions, support tickets, installation jobs and append-only audit records. Both migrations enable row-level security and add no public table policies.
3. Configure the Supabase variables in Vercel. Create staff accounts in Supabase Auth, then add corresponding `kwetu_staff_profiles` rows using the user UUID. The migration defaults profiles to inactive. Assign one of the listed roles and a location scope where appropriate.
4. Sign in at `/communication/admin/login`. The operations console reports real database data and restricts package management by staff role/location.

The migration seeds Chala, Taveta, Wundanyi, Voi and Mwatate in **planned** status and does not seed prices. A communication administrator can mark a location live only after attesting to licence/radio approvals, written upstream resale authorization and a successful network test. New packages begin as drafts. A package cannot be activated while its location is not live.

## M-PESA transaction controls

The callback endpoint stores a minimized event with a unique fingerprint and returns promptly. The payment worker correlates it with a stored CheckoutRequestID, checks phone, amount, merchant reference and receipt, and performs an independent Daraja status query. A database function locks the payment and atomically confirms the unique receipt, creates the subscription and writes a retryable activation event. Duplicate callbacks cannot create a second subscription. Failed/cancelled requests do not authorize access. The STK Push is never treated as payment confirmation. Events that cannot be correlated or verified stop retrying after ten attempts and enter staff review; when a payment can be linked, its status moves to `review_required` atomically. If the STK response identifiers could not be saved, the callback cannot be safely auto-matched; the customer is shown a support reference for manual reconciliation.

Both workers require `Authorization: Bearer <KWETU_WORKER_TOKEN>` or the protected `CRON_SECRET`. Configure a trusted scheduler to call the payment and activation worker routes regularly. If the worker credential is absent, checkout remains blocked. Failed activation preserves the confirmed payment and retries without charging the customer again. After ten failed activations, the payment moves to `review_required` and the portal stops polling, tells the customer not to pay again, and provides the order reference and support number. This release does not yet include a staff-facing payment reconciliation or dead-letter replay screen; do not enable live sales until a staffed, tested manual review/replay procedure is in place.

Test in Daraja sandbox first, including successful payment, user cancellation, timeout, delayed callback, duplicate callback, wrong amount/reference, callback retry, worker lease recovery, activation retry and customer status polling. Do not test production with real customer funds until the service and compliance gates are satisfied.

For a credential-only Sandbox check, run `pnpm run verify:daraja:sandbox-oauth` in an environment where `DARAJA_CONSUMER_KEY` and `DARAJA_CONSUMER_SECRET` are injected from a secret manager. The verifier is hard-coded to the Safaricom Sandbox OAuth endpoint and reports only success/expiry; it does not print or save the access token. The Express callback example at `templates/daraja-express/stk-push-callback.mjs` requires an idempotent server-side event-writer adapter and is a template, not a production deployment. Redact the callback URL query string from request logs.

## Network activation contract

After Safaricom verification, the application sends a JSON POST to `NETWORK_ACTIVATION_URL`. It includes `X-Kwetu-Event`, `X-Kwetu-Event-Id` (stable idempotency key), and `X-Kwetu-Signature: sha256=<HMAC-SHA256 of the exact raw JSON body using NETWORK_ACTIVATION_SECRET>`. The bridge must verify the signature, deduplicate the event ID, validate the site/package, provision the subscriber through the authorized router/RADIUS controller and return JSON `{ "status": "active", "reference": "..." }` only after access is actually enabled. Any other response leaves the payment verified but the subscription in provisioning/pending state; it must never trigger a second charge.

Each public hotspot router still needs its captive-portal and walled-garden configuration. Fixed home/office broadband should use a separately provisioned PPPoE/RADIUS or managed-CPE workflow, not the public hotspot login. Keep router management endpoints private and never expose them to the public portal.

## External gates

Buying network hardware is not itself authorization to resell internet. Before enabling a real site, obtain CA guidance on the appropriate provider licence and any radio approvals; get written upstream-provider permission for paid hotspot/fixed-broadband resale; confirm site-specific service capacity; and test power/backhaul redundancy. A consumer Starlink plan must not be assumed to permit resale. The earlier Chala ISP blueprint contains the licensing and pilot-budget analysis.
