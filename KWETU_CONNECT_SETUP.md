# Kedu Connect deployment and activation guide

## Current launch behavior

The site includes the Communications landing page, a captive-portal interface, a staff-only operations console, location-scoped draft packages, the PostgreSQL schema, a Daraja STK Push/callback flow, and a signed hand-off to a network provisioner. It intentionally does **not** collect money while a required service is unconfigured. The five locations are seeded as `planned`, no package prices are preloaded, and live sales are disabled by default.

At last verification, production reported `mode: setup`; Supabase, Daraja, network and worker readiness were false, and checkout was not accepting payments. The migrations have not been applied. No verified production Daraja credentials or router/RADIUS activation bridge were available. This release is not an operating ISP billing or provisioning service.

## Routes

- `/communication` — Kwetu Communication public information page.
- `/communication/connect?site=taveta&ssid=Taveta%20Connect` — unified customer and staff entry point. The page shows availability from the public package API and carries the site/SSID into the customer portal.
- `/communication/portal?site=taveta` — customer captive portal for an SSID/site. The available location picker is populated from live site records.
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

### Set Vercel variables safely

In Vercel, open the Kedu Holdings project, then **Settings → Environment Variables**. Add variables by their exact names above; mark credentials/tokens as Sensitive or Secret when that option is offered. Keep `SUPABASE_SECRET_KEY`, Daraja consumer secret/passkey, callback token, worker token, and network HMAC secret server-only—never prefix them with `NEXT_PUBLIC_`, place them in browser code, or commit a `.env` file.

Use separate scopes: **Preview** should use a separate Supabase test project (or isolated test data) and Daraja Sandbox credentials, plus a callback URL for the preview test deployment; **Production** should receive only rotated production credentials after the launch gates and end-to-end tests are approved. Do not copy sandbox credentials into Production or production credentials into Preview. Development variables should be local-only and kept out of source control. Avoid putting production customer data in Preview.

The Supabase secret key and Daraja credential/passkey values previously pasted into chat must be rotated with their respective providers before any production use; do not copy them from chat into Vercel. Generate fresh high-entropy callback, worker, and HMAC secrets in a password manager. Enter all values directly in the Vercel dashboard, restrict project access, and do not share screenshots containing values. Scope `KWETU_LIVE_SALES_ENABLED=false` in every environment until a deliberate launch. After saving or changing variables, redeploy so the new deployment receives them; existing deployments keep their previous environment. Redact the callback token from Vercel/application request logs because this app's provider callback URL carries it as a query parameter.

## Database and staff setup

1. Intentionally resume the existing `Kedu Holdings` Supabase project, confirming its plan, cost and retention settings first.
2. Apply `supabase/migrations/20261220000000_kwetu_connect.sql`, then `supabase/migrations/20261220000100_kwetu_connect_platform_extensions.sql`, then `supabase/migrations/20261222090200_kwetu_agreed_ssids.sql`, then `supabase/migrations/20261222091500_kwetu_activation_time_window.sql` using Supabase migrations. The second migration adds customers, service addresses, invoices, allocations, provider events, callback and activation worker queues, network accounts/sessions, support tickets, installation jobs and append-only audit records. The third aligns only unlaunched seed SSIDs with the agreed names; it never renames a live site. The fourth starts package duration when network activation is confirmed. The foundation/extension migrations enable row-level security and define no public table policies; the later updates do not add public access policies.
3. Configure the Supabase variables in Vercel. Invite the first administrator through Supabase Auth using a new, unique password set by the recipient through the secure invite/reset flow; never reuse a password shared in chat or source code. After verifying the invited Auth user's UUID, add one `kwetu_staff_profiles` row with `role='group_admin'` and `active=true` through the trusted Supabase operator console. Keep public sign-up disabled. Subsequent staff are invited individually with least-privilege roles and location scope. The migration defaults profiles to inactive.
4. Sign in at `/communication/admin/login`. The operations console reports real database data and restricts package management by staff role/location.

Never provision the first administrator from a chat password, demo account, client-side signup, or a public API. Invite the intended email through Supabase Auth; have the owner set a fresh password through the secure invite/reset link. Verify the resulting Auth user UUID in the Supabase dashboard, then create exactly one matching `kwetu_staff_profiles` row with `role='group_admin'`, `active=true`, and no location restriction, using the trusted Supabase operator console. Keep open self-sign-up disabled and require MFA for administrative accounts where supported.

The migration seeds Chala, Taveta, Wundanyi, Voi and Mwatate in **planned** status and does not seed prices. A communication administrator can mark a location live only after attesting to licence/radio approvals, written upstream resale authorization and a successful network test. New packages begin as drafts. A package cannot be activated while its location is not live.

### Time-based hotspot catalogue (proposal; not seeded or active)

The owner-approved points so far are KSh 10 for 30 minutes, KSh 40 for 24 hours, and the earlier KSh 700 monthly plan; the earlier speed statement was 10 Mbps. Proposed bridge prices for the newly requested durations are KSh 15 for 1 hour and KSh 25 for 3 hours. These two prices are suggestions only and must not be inserted or activated until approved. The user has not confirmed whether to retain the monthly plan, whether 10 Mbps means downlink only or both directions, or any data allowance. Therefore no data cap or symmetric upload rate is assumed. The admin can create matching draft packages across selected SSIDs in one operation; each copy remains inactive until an administrator activates it at a live site.

| Term | Price | Rate/allowance status |
|---|---:|---|
| 30 minutes | KSh 10 (owner-provided) | 10 Mbps previously stated; data cap and direction need confirmation |
| 1 hour | KSh 15 (proposal only) | Same unconfirmed rate/allowance treatment |
| 3 hours | KSh 25 (proposal only) | Same unconfirmed rate/allowance treatment |
| 24 hours | KSh 40 (owner-provided) | 10 Mbps previously stated; data cap and direction need confirmation |
| 1 month | KSh 700 (earlier owner-provided; retain only if reconfirmed) | Earlier 10 Mbps statement; term definition/rate details need confirmation |

## M-PESA transaction controls

The callback endpoint stores a minimized event with a unique fingerprint and returns promptly. The payment worker correlates it with a stored CheckoutRequestID, checks phone, amount, merchant reference and receipt, and performs an independent Daraja status query. A database function locks the payment and atomically confirms the unique receipt, creates the subscription and writes a retryable activation event. Duplicate callbacks cannot create a second subscription. Failed/cancelled requests do not authorize access. The STK Push is never treated as payment confirmation. Events that cannot be correlated or verified stop retrying after ten attempts and enter staff review; when a payment can be linked, its status moves to `review_required` atomically. If the STK response identifiers could not be saved, the callback cannot be safely auto-matched; the customer is shown a support reference for manual reconciliation.

Both workers require `Authorization: Bearer <KWETU_WORKER_TOKEN>` or the protected `CRON_SECRET`. Configure a trusted scheduler to call the payment and activation worker routes regularly. If the worker credential is absent, checkout remains blocked. Failed activation preserves the confirmed payment and retries without charging the customer again. After ten failed activations, the payment moves to `review_required` and the portal stops polling, tells the customer not to pay again, and provides the order reference and support number. This release does not yet include a staff-facing payment reconciliation or dead-letter replay screen; do not enable live sales until a staffed, tested manual review/replay procedure is in place.

Test in Daraja sandbox first, including successful payment, user cancellation, timeout, delayed callback, duplicate callback, wrong amount/reference, callback retry, worker lease recovery, activation retry and customer status polling. Do not test production with real customer funds until the service and compliance gates are satisfied.

For a credential-only Sandbox check, run `pnpm run verify:daraja:sandbox-oauth` in an environment where `DARAJA_CONSUMER_KEY` and `DARAJA_CONSUMER_SECRET` are injected from a secret manager. The verifier is hard-coded to the Safaricom Sandbox OAuth endpoint and reports only success/expiry; it does not print or save the access token. The Express callback example at `templates/daraja-express/stk-push-callback.mjs` requires an idempotent server-side event-writer adapter and is a template, not a production deployment. Redact the callback URL query string from request logs.

## Network activation contract

After Safaricom verification, the application sends a JSON POST to `NETWORK_ACTIVATION_URL`. It includes `X-Kwetu-Event`, `X-Kwetu-Event-Id` (stable idempotency key), and `X-Kwetu-Signature: sha256=<HMAC-SHA256 of the exact raw JSON body using NETWORK_ACTIVATION_SECRET>`. The bridge must verify the signature, deduplicate the event ID, validate the site/package, provision the subscriber through the authorized router/RADIUS controller and return JSON `{ "status": "active", "reference": "..." }` only after access is actually enabled. Any other response leaves the payment verified but the subscription in provisioning/pending state; it must never trigger a second charge.

Each public hotspot router still needs its captive-portal and walled-garden configuration. Fixed home/office broadband should use a separately provisioned PPPoE/RADIUS or managed-CPE workflow, not the public hotspot login. Keep router management endpoints private and never expose them to the public portal.

### Captive-portal integration plan

The app can manage the site/SSID catalogue and sends the chosen live site's ID, slug, name, town and exact SSID to the private, HMAC-signed network bridge after payment verification. The bridge receives the package duration, optional data cap and rate limits. That is not yet sufficient to authorize the phone currently waiting at a captive portal: the portal must receive a router/controller-issued, short-lived and tamper-resistant session reference that the server-side adapter can map to the client and authorize. Do not trust a caller-supplied MAC address or arbitrary redirect query parameter, and do not expose router credentials or management interfaces in the browser.

Before implementing the adapter, record the router/access-point/controller vendor, exact model, firmware version, management/controller software, whether hotspot login is handled locally or by a cloud controller/RADIUS server, and how its captive redirect identifies the waiting client. Then select the matching integration (for example, controller API or RADIUS); configure a restricted walled garden for the portal, payment status and required provider endpoints; test voucher/session authorization, expiry, duplicate callbacks, loss of backhaul and revocation in a lab; and only then map that integration to each site in the staff portal. No router settings have been changed. Model-specific commands and a real end-to-end connect cannot be provided until those device details and the signed client-session contract are known.

## External gates

Buying network hardware is not itself authorization to resell internet. Before enabling a real site, obtain CA guidance on the appropriate provider licence and any radio approvals; get written upstream-provider permission for paid hotspot/fixed-broadband resale; confirm site-specific service capacity; and test power/backhaul redundancy. A consumer Starlink plan must not be assumed to permit resale. The earlier Chala ISP blueprint contains the licensing and pilot-budget analysis.
