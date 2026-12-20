# Kwetu Connect platform specification

Kwetu Connect is Kedu Holdings’ centrally managed ISP platform for public Wi-Fi and dedicated home/office broadband. The current website has a branded entry at `/communication/connect`, a customer captive-portal route, a role-protected staff console, a payment foundation and a network activation contract. The production service is not live: the Kedu Supabase project is inactive, the Vercel project has no production environment variables, no live locations or approved prices exist, and no Daraja or RADIUS activation service is configured.

## Product scope and operating model

The platform has one customer identity, catalogue, billing and support record across local network sites. Chala, Taveta, Wundanyi, Voi and Mwatate share central controls, but each site needs its own upstream connection, edge router, access points, power and local network controls. A central app does not extend one internet connection to all towns.

Kwetu owns the customer experience, payment ledger, subscription lifecycle, policy decisions, operational data and integration interfaces. MikroTik enforces site access, FreeRADIUS performs network authentication, authorization and accounting, and Safaricom Daraja initiates and reports M-PESA payments. Keep the service as a modular monolith with independent payment and network workers at first. Split services only when traffic, team boundaries or reliability needs justify the cost.

The first commercial milestone is one approved pilot site. It must complete the customer-to-payment-to-network lifecycle before the same design is replicated to more locations. Site choice, fixed-broadband access technology and central-versus-hybrid hosting remain open engineering decisions.

## Functional requirements

| Area | Required behavior |
|---|---|
| Customer identity | Maintain a customer profile keyed by verified Kenyan mobile number; support individual, household, business and institutional accounts; record consent, contact preference, addresses, devices and service history. A payment-linked number can create a minimal customer record, but the customer should complete profile details separately. |
| Catalogue | Store prices, validity, data allowance, speed profile, fair-use rules and service type as database data. Scope offers by location. Keep hotspot, home and office offers distinct. |
| Hotspot | Detect or select a site, show its SSID and currently sellable hotspot packages, request an STK Push, show payment state, and activate only after verified payment and confirmed network provisioning. |
| Home/office | Check serviceability at the address, collect the order, schedule a technician, record CPE and installation readings, then provision a PPPoE/RADIUS account. Keep monthly billing, renewal, grace, suspension and reconnection separate from prepaid hotspot access. |
| Subscriptions | Support pending, provisioning, active, grace period, suspended, expired, cancelled and failed-provisioning states. Record start/end time, service policy and changes. A network retry must not create a second charge. |
| Sites and assets | Track site state, upstream reference, routers, APs, switches, customer CPE, power systems, VLANs, subnets, inventory, warranty, maintenance and last-seen health. |
| Operations | Provide a location-scoped staff console for site readiness, package drafts, customer/service issues, staff assignment, incidents and permitted service actions. |
| Finance | Maintain invoices and payment allocation separately from payment attempts. Reconcile M-PESA receipts, refunds, reversals, outstanding balances and site-level collections. Require maker-checker approval for refunds and manual ledger adjustments. |
| Support and field work | Track category, site, priority, SLA, assignee, incident timeline, technician work, customer acceptance and resolution. Flag repeated site complaints. |
| Reporting | Report subscribers, collections, payment success, churn, usage, network availability, peak utilisation, support response and site contribution margin. Keep target figures distinct from actual measurements. |
| Audit and access | Apply staff RBAC and location scope. Log sensitive actions and keep audit records append-only. Require MFA for staff before live operations. |

### Staff roles

| Role | Initial scope |
|---|---|
| Group administrator | All sites, staff, role assignment and configuration |
| Communication manager | Catalogue, customers, operations and site approval |
| Site manager | Assigned location only |
| Network engineer | Device inventory, provisioning, monitoring and service actions |
| Finance officer | Payments, invoices, reconciliation and approved refunds |
| Customer support | Customer lookup, tickets and limited service actions |
| Field technician | Assigned installation jobs and equipment records |
| Auditor | Read-only records, finance and audit history |

The current foundation migration includes group administrator, communication manager, site manager, network engineer, finance, support and technician. Add auditor as a dedicated read-only role before financial production use; do not grant staff broad service-role credentials.

## Architecture and site topology

The current website runs on Next.js and Vercel. Its server routes call Supabase PostgreSQL with a server-only service key after staff or provider authentication. Supabase Auth supplies staff identity. The target API contract is versioned under `/communication/v1`; existing site APIs under `/api/connect`, `/api/communication` and `/api/mpesa` are transitional route adapters.

```text
Customer phone / staff browser
              │ HTTPS
              ▼
Next.js portal and operations console ── Supabase Auth
              │ server-only API
              ├── PostgreSQL business schema and payment ledger
              ├── Daraja adapter ── Safaricom M-PESA
              └── transactional outbox ── trusted workers
                                           ├── MikroTik / FreeRADIUS bridge
                                           └── customer notifications / reporting

Each location: approved upstream → MikroTik edge → managed PoE switch → APs / sectors / CPE
```

Use PostgreSQL as the source of truth. Keep FreeRADIUS SQL tables in a distinct RADIUS schema or database with its own credentials and maintenance. FreeRADIUS uses separate check, reply and group tables for authorization; the Kwetu customer database must not query or write those tables from the browser. Use Redis or a queue service only when worker throughput or coordination requires it. Keep workers and router-management interfaces off the public network.

At each site, separate network-management, hotspot-customer, fixed-broadband-customer, Kedu staff, monitoring and guest traffic with VLANs or equivalent isolation. Public clients must not reach router, switch, RADIUS management addresses or other customers’ private networks. Site capacity must follow a survey of line of sight, interference, spectrum, upstream capacity and concurrency. A generic coverage radius is not a coverage guarantee.

Existing authenticated sessions may continue under router-enforced policy during a central outage. New purchases and new authentication must fail closed unless an explicit, time-limited local fallback has been designed. Do not grant indefinite access from an unverified local cache.

## Database model and migration

The existing foundation migration creates `kwetu_locations`, `kwetu_staff_profiles`, `kwetu_packages`, `kwetu_payments`, `kwetu_subscriptions`, `kwetu_network_devices` and `kwetu_activation_events`. The additive migration `supabase/migrations/20261220000100_kwetu_connect_platform_extensions.sql` extends that base; it does not replace it.

| Table | Purpose and important controls |
|---|---|
| `kwetu_customers` | Single customer record, generated customer number, unique E.164 phone, type and account state. |
| `kwetu_service_addresses` | Address, site, serviceability and optional coordinates for broadband orders. |
| `kwetu_customer_consents` | Versioned terms, privacy, service-update and marketing consent with withdrawal time. |
| `kwetu_packages` | Location-specific hotspot, home or office product; amount and policy are authoritative in the database. |
| `kwetu_subscriptions` | Customer, package, site, service address, lifecycle dates and network reference. |
| `kwetu_invoices`, `kwetu_invoice_lines` | Amount owed and line items, using decimal KES values and database constraints. |
| `kwetu_payments` | Payment intent and verified receipt state; unique M-PESA receipt and idempotency key. Extended with customer link. |
| `kwetu_payment_allocations` | Explicit payment-to-invoice allocations to support partial payment and reconciliation. |
| `kwetu_provider_events` | Minimized, unique Daraja callback event, lease, retry state and processing outcome. No raw request headers or PIN data. |
| `kwetu_activation_outbox` | Atomic verified-payment event, stable idempotency key, lease, retry schedule and dead-letter state. |
| `kwetu_network_accounts` | RADIUS username, access type, policy group and a reference to a secret vault. Never store plaintext credentials. |
| `kwetu_network_sessions` | RADIUS accounting identity, NAS, timestamps, bytes and stale-session state. Production FreeRADIUS accounting remains in its own schema. |
| `kwetu_support_tickets`, `kwetu_installations` | Scoped support cases, assignment, SLA, CPE, appointment and customer acceptance. |
| `kwetu_audit_logs` | Actor, action, entity, before/after state and correlation ID; update/delete is rejected. |

The extension enables row-level security and adds no public policies. Only server-side service-role operations are intended. Database grants, least-privilege application access, backups, retention and customer-data access rules must be reviewed before launch. The migration creates RPCs to claim, complete and retry callback/outbox events. Apply both migrations in timestamp order only after the Kedu Supabase project is intentionally resumed and the schema is reviewed.

## API contract

Use JSON over HTTPS, UUID resource identifiers and UTC ISO-8601 timestamps. Return a stable error shape with a code, message and correlation ID. Use `Idempotency-Key` for customer payment, refund and provisioning operations. The current checkout accepts a UUID idempotency key in its JSON body; move it to the header when the versioned API is introduced. Prices come from the database, never from the browser.

| Current route or target endpoint | Access | Purpose |
|---|---|---|
| `GET /communication/connect?site=chala&ssid=Chala%20Connect` | Public | Unified entry point. Shows actual catalogue availability, routes customers to the captive portal and provides a staff-console link. |
| `GET /api/connect/packages` | Public | Lists active hotspot packages only at live locations. |
| `POST /api/connect/checkout` | Public, rate-limited | Creates the payment intent from a valid package/site and starts the Daraja STK Push when all live gates pass. |
| `GET /api/connect/status/{paymentId}?token=…` | Unauthenticated, high-entropy one-time status token | Returns only the matching payment state and receipt details. Token is stored as a hash. |
| `POST /api/mpesa/callback?token=…` | Daraja callback token | Minimizes and persists the callback event, then acknowledges it. It does not activate the router. |
| `GET` or `POST /api/internal/communication/payment-worker` | Internal bearer token | Claims callback events, checks the Daraja transaction status, matches order fields and records verified payment atomically. |
| `GET` or `POST /api/internal/communication/activation-worker` | Internal bearer token | Claims activation events, calls the signed network bridge and marks access active only after a success response. |
| `/api/communication/packages` | Supabase-authenticated staff role and location scope | Lists and creates package drafts; activation is gated on site state. |
| `/api/communication/admin/*` | Supabase-authenticated staff | Operations console and login. |
| Future `/communication/v1/customers`, `/locations`, `/packages`, `/subscriptions` | Customer/session token or public catalogue scope | Profile, serviceability, catalogue and service lifecycle. |
| Future `/communication/v1/invoices`, `/payments`, `/tickets` | Customer/session token; staff roles for support/finance actions | Customer billing, payment history and support. |
| Future `/communication/v1/network/*`, `/admin/*`, `/analytics/*`, `/audit-logs` | Staff RBAC with location scope | Device, session, support, finance, analytics and audit operations. |

The target contract also includes customer registration and phone verification, invoice history, subscriptions, broadband serviceability and installation booking, controlled reconciliation/refunds, device inventory, RADIUS session search, suspend/disconnect, site dashboards and audit search. These endpoints are backlog items, not claims about the current deployment.

## M-PESA payment and activation flow

1. The customer joins the site SSID and opens `/communication/connect`. The site and SSID context are carried into `/communication/portal`.
2. The portal shows only database-backed hotspot offers returned for a live site. It validates a Kenyan mobile number and sends package ID, site ID and idempotency key to checkout. It sends no amount.
3. The server checks live-sales readiness and reloads the package price from PostgreSQL. It creates a pending payment record and sends Daraja an STK Push.
4. The STK Push response means Safaricom accepted the request. The portal remains pending. The customer approves or cancels on their handset and enters their PIN there; the Kwetu page must never request that PIN. Safaricom’s published integration material describes this handset approval model.[1]
5. The callback endpoint validates the high-entropy callback token, retains only transaction identifiers and minimal callback values, and inserts a unique provider event. Duplicate delivery is acknowledged only after the unique event is identified.
6. The payment worker claims the event, finds the stored checkout, checks amount, phone, merchant reference and receipt against the order, then performs an independent Daraja status query. Transient errors retry with backoff and stop after ten attempts; a mismatch, duplicate receipt, or unlinked callback is held for review. The linked payment and event review state are updated in one database function.
7. A database RPC locks the payment row and atomically confirms the unique receipt, links or creates the customer, creates a provisioning subscription, writes the activation outbox event and completes the callback event. The payment becomes `paid_awaiting_network`, not active.
8. The activation worker delivers the stable event to the private network bridge using HMAC-SHA256 over the exact JSON body. The bridge deduplicates `eventId`, provisions the hotspot RADIUS account and reports success only after access is enabled. The worker then marks both subscription and payment active.
9. If provisioning fails, the outbox retries with backoff while the payment remains confirmed. After ten failed attempts, the payment becomes `review_required` and customer polling stops. Replaying a dead-letter event requires a trusted operator and idempotent network bridge. The current release has no staff-facing reconciliation/replay UI; complete and test an operational manual procedure before enabling live sales. Do not charge again to retry provisioning.
10. The portal polls the status endpoint using its high-entropy token. It distinguishes pending, verified-awaiting-network, active, failed, cancelled and review-required states. An old pending intent with no saved CheckoutRequestID becomes a terminal review message with a support reference rather than polling forever.

The customer portal must never infer success from the STK initiation response, a screenshot, or an unverified browser message. Do not store the customer PIN. Reconcile provider statements daily and keep refunds, reversals and duplicate receipts as separate financial events.

## MikroTik, FreeRADIUS and service policy

RouterOS supports RADIUS-backed HotSpot and PPP authentication plus accounting. MikroTik documents walled-garden access for selected pre-authentication destinations and warns that HTTP PAP transmits the password in clear text; use HTTPS with a valid router certificate or a supported challenge flow.[2] [3] Keep the payment portal, DNS, certificate dependencies and captive-check pages reachable through a tightly scoped walled garden.

For public HotSpot, the router assigns an unauthenticated address and redirects to the captive portal. After confirmed payment, the bridge provisions a short-lived subscriber identity. The router sends Access-Request to FreeRADIUS. RADIUS checks subscription state and returns an Access-Accept with package policy, or Access-Reject for an unpaid, expired or suspended account. Enable accounting start, interim and stop events. Enforce expiry, per-package speed and session limits at the router/RADIUS layer. Data caps must use accounting counters and a defined interim interval; they must not depend on a customer logging out.

For dedicated home and office service, use PPPoE with RADIUS as the initial subscriber model unless the pilot design selects a better-supported access technology. The technician validates the address and installs the CPE. RADIUS supplies the permitted speed profile and accounting policy. Keep fixed subscribers off the public hotspot VLAN. Billing should create monthly invoices, apply grace-period rules, and suspend/reconnect service through controlled network events.

Separate RADIUS authentication/accounting from RouterOS management. The management adapter must use a private VPN or protected management network, least-privilege service accounts, an approved configuration template, audit logging, response checks and rollback. Never expose RouterOS credentials or RADIUS shared secrets to a web browser or public endpoint. RouterOS supports returned rate policies and accounting; FreeRADIUS SQL uses dedicated authorization tables and configurable SQL backends.[3] [4] [5]

## Security and operational controls

| Control | Required before production |
|---|---|
| Staff identity | MFA, active staff profile, least-privilege role and site scope. Add auditor role and maker-checker controls for finance. |
| Payments | Production Daraja onboarding, callback token rotation, independent status query, unique receipt, idempotency, staffed orphan/reconciliation workflow, dead-letter replay and refund workflow. |
| Workers | High-entropy `KWETU_WORKER_TOKEN` or protected `CRON_SECRET`; private scheduler; callback and activation workers monitored for retry/dead-letter events. |
| Secrets | Vercel encrypted environment variables or an approved vault. Service-role key, Daraja passkey, callback token and network HMAC secret remain server-side. |
| Network | Written upstream resale permission, applicable CA guidance/licence, radio/site approvals, VLAN isolation, management VPN and tested gateway/RADIUS integration. |
| Customer data | Privacy notice, data minimization, scoped access, retention schedule, deletion/subject-request workflow and incident process. |
| Reliability | Encrypted backups, restore test, callback replay test, worker retry test, alerting for site/upstream/power failures and payment exceptions. |
| Operations | Separate platform and network uptime. Proposed targets: 99.5% platform monthly uptime, 95% of verified payments provisioned within 60 seconds, RPO 15 minutes and RTO 4 hours. These are targets, not measured performance. |

The existing flow correctly keeps the live-sales flag false by default and checks that a site and its package are live. A consumer internet subscription must not be assumed to authorize paid resale; obtain written upstream permission and guidance from the Communications Authority of Kenya for the exact operating model before selling service.

## Delivery backlog and acceptance

| Phase | Work | Completion evidence |
|---|---|---|
| 0 — Commercial and site gates | Select pilot site, confirm licensing category and radio permissions, secure written upstream resale terms, survey coverage/capacity, approve packages and customer terms. | Signed site approval and a documented technical design. |
| 1 — Platform foundation | Resume and secure PostgreSQL, apply both migrations, create staff accounts and role scope, configure secrets, test backups and deploy workers. | Authenticated staff can manage a planned site and draft offers without public data exposure. |
| 2 — Hotspot pilot | Configure one MikroTik HotSpot, walled garden, FreeRADIUS and site VLANs; test Daraja sandbox, callbacks, event dedupe, status polling and provisioning retries. | Successful customer test activates once; failed/cancelled or duplicate callback does not grant access or double-credit. |
| 3 — Broadband | Serviceability, addresses, installation scheduling, CPE inventory, PPPoE/RADIUS provisioning, recurring billing and suspend/reconnect. | A test household or business completes installation through active subscriber service. |
| 4 — NOC and finance | Device/usage telemetry, accounting reconciliation, incidents, support queue, finance controls and site reports. | Staff resolve a test outage/payment exception from auditable records. |
| 5 — Multi-site expansion | Reusable site templates, site-level monitoring, central reconciliation, recovery tests and capacity review. | Repeatable onboarding passes at each new town without shared-site credential leakage. |

The hotspot MVP is ready for commercial use only when customers see valid site packages, a Daraja payment is confirmed exactly once, RADIUS provisions the correct speed/time/data policy, usage and expiry are enforced, a customer can see status, finance can reconcile the receipt and replay dead letters, support can investigate failures and network outages cannot trigger duplicate charges. The current implementation is a gated foundation and does not yet provide those staff reconciliation/replay screens.

## Current deployment prerequisites

As checked on 20 December 2026, the project’s Supabase instance `hjvbuknlrtcwpjvdtdwk` is inactive and the Vercel project `keduholdings` has no production environment-variable entries. The foundation migration and this extension migration have not been applied. The five seeded sites remain planned and no prices are approved. The code therefore must keep checkout unavailable and staff data hidden until the database, provider, worker and network prerequisites are deliberately configured and tested.

Before testing a payment in production, configure the Supabase URL, anon key and service-role key; Daraja environment, credentials, shortcode, passkey, callback URL and callback token; `NETWORK_ACTIVATION_URL` and `NETWORK_ACTIVATION_SECRET`; and `KWETU_WORKER_TOKEN` or `CRON_SECRET`. Keep `KWETU_LIVE_SALES_ENABLED=false` until the selected site is approved, packages and prices are confirmed, the worker scheduler is active and the end-to-end sandbox test passes. The setup guide remains the operational checklist.

## References

[1]: https://www.safaricom.co.ke/images/Downloads/Tender_Documents/EOI_Safaricom_M-PESA_Integration_V1_002.pdf "Safaricom M-PESA integration overview"
[2]: https://manual.mikrotik.com/docs/authentication-authorization-accounting/hotspot-captive-portal/ "MikroTik RouterOS HotSpot captive portal"
[3]: https://manual.mikrotik.com/docs/authentication-authorization-accounting/radius/ "MikroTik RouterOS RADIUS"
[4]: https://manual.mikrotik.com/docs/authentication-authorization-accounting/ppp-aaa/ "MikroTik PPP AAA"
[5]: https://www.freeradius.org/documentation/freeradius-server/4.0.0/howto/modules/sql/index.html "FreeRADIUS SQL module"
[6]: https://developer.safaricom.co.ke/apis "Safaricom Daraja API catalogue"
