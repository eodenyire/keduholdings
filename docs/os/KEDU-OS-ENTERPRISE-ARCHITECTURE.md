# Kedu OS enterprise architecture blueprint

**Version:** 0.1
**Status:** Draft for owner review; demo interface implemented; production architecture not configured
**Date:** 20 December 2026
**Prepared by:** Manus AI

Kedu OS should begin as a cloud-first modular monolith on a dedicated internal application and database project. Kedu should own its workflows, authorization model, domain data and operating experience, while using proven services for identity, PostgreSQL, hosting and payments. Keep Kwetu Connect and the public Kedu website behind separate application and data boundaries. Integrate them only through documented, permissioned APIs or events.

## Architecture goals

The first architecture must let Kedu add business units without treating every portfolio name as a legal company. It must keep a sale, purchase, supplier record and stock movement attributable to an authorized business and site. Management should receive group reports from approved data without granting every employee group-wide access.

The architecture should also support invited suppliers and later customer identities. External users receive narrow access to specific workflows. They never use the staff console by default.

## Design principles

- **Separate group, legal, operating and location structures.** A portfolio line may map to a business unit, brand, product or future entity. Configure legal entities only from owner-confirmed records.
- **One source of truth per domain.** Inventory owns stock movements. Sales owns completed sale records. Procurement owns purchase orders and receipts. Finance controls reporting and reconciliation without silently rewriting operational transactions.
- **Modular monolith first.** Keep domain modules in one deployable OS application while enforcing package, API and database boundaries. Use background workers for retries and integrations.
- **Default-deny access.** Enforce identity, role and organizational scope in the API and database. Hiding a button is not authorization.
- **Keep public and internal surfaces apart.** The marketing site cannot read operational tables. Supplier screens are a separate authenticated surface with their own role and scope.
- **Append, reverse and reconcile.** Posted sales, stock movements, payments and approvals are corrected through reversing or compensating records. Do not silently edit the past.
- **Make operations observable.** Every critical workflow exposes status, exception, owner and timeline. Design for staff review before adding automation or AI.

## Logical system map

```mermaid
flowchart LR
  Staff[Staff and management] --> OS[Kedu OS web app / PWA]
  Supplier[Invited supplier] --> SP[Supplier portal]
  OS --> BFF[Authenticated API / backend-for-frontend]
  SP --> BFF
  BFF --> ID[Identity and policy]
  BFF --> CORE[Group and business registry]
  BFF --> POS[Commerce / POS]
  BFF --> INV[Inventory]
  BFF --> PROC[Procurement]
  BFF --> FIN[Finance controls and reporting]
  BFF --> DB[(Kedu OS PostgreSQL)]
  POS --> DB
  INV --> DB
  PROC --> DB
  FIN --> DB
  DB --> OUTBOX[Transactional outbox]
  OUTBOX --> WORKERS[Trusted integration workers]
  WORKERS --> MPESA[Future payment provider adapter]
  WORKERS --> MSG[Email / SMS / collaboration tools]
  WORKERS --> KWETU[Kwetu Connect API]
  PUBLIC[Public Kedu website] -. no direct database access .-> DB
```

Kedu Command is the authenticated entry point and group overview. Kedu Identity handles users, roles and audit. Kedu Commerce owns POS. Kedu Operations contains inventory and procurement. Kedu Finance begins with approvals, tender reconciliation and operational reports. Kedu Connect manages integrations and notifications. Kedu People and Kedu Intelligence remain later domains.

In this design, **Kedu Connect** is the integration capability named in the OS vision. **Kwetu Connect** is a customer-facing connectivity product of Kedu Communication. They are different products and must not share a name in API namespaces or database tables.

## Application and deployment boundaries

Kedu OS and Kedu Identity will be delivered inside the existing `keduholdings` Next.js/Vercel platform, as directed by the owner. Kedu OS uses the `/os` route family. Kedu Identity is available at `/OS/identity` and `/os/identity`, with its server API under `/api/os/identity`.

The shared application origin does not remove service boundaries. Identity has server-only domain and provider-adapter modules, dedicated tables and migrations, explicit authorization checks, and a documented API. Public pages must not read internal Identity or operating data directly. Do not place privileged database credentials in browser code.

The public site and Kedu OS share one repository and deployment pipeline under this decision. Protect staff routes and APIs independently of public-page behavior. Separate production and non-production secrets, callbacks, data, and release approval remain required. A dedicated Identity database or schema may be selected as part of the provider and environment review; the current Kedu Rides Supabase project is not assumed to be the production Identity store.

Use the existing Next.js App Router for the responsive OS experience. Privileged workflows run through authenticated server handlers. The client calls domain services through APIs and never connects with elevated database credentials.

## Domain boundaries and ownership

| Domain | Owns | Publishes to other domains |
|---|---|---|
| Identity and access | Users, invitations, memberships, role assignments, scopes, access reviews and authentication events. | Signed identity and scope claims; access-change events. |
| Group registry | Kedu group record, confirmed legal entities, business units, sites, brands and their status. | Approved entity and site identifiers. |
| Commerce | Sales, sale lines, receipts, cashier shifts, tender records, voids and returns. | Sale posted, shift closed and tender exception events. |
| Inventory | Products, units, locations, stock movement ledger, counts, transfers, lots and balances. | Stock received, adjusted, transferred and low-stock events. |
| Procurement | Suppliers, purchase requests, approvals, purchase orders, receipts and vendor documents. | Purchase approved, order issued, delivery received and invoice-reference events. |
| Finance controls | Approval policies, tender reconciliation, operational finance views and exports. | Reconciliation state and approved control outcomes. A full general ledger is future scope. |
| Kedu Connect | Provider adapters, API clients, webhooks, notifications, event delivery and retry/dead-letter operations. | Integration delivery state and normalized provider events. |
| Kwetu Connect | Customer internet services, locations, packages, M-PESA attempts, subscriptions and network activation. | Only approved summary events or exports through a defined integration contract. |
| People and Intelligence | Future workforce, time, payroll integration, analytics and AI. | Added only after ownership, data quality and access controls are approved. |

Do not allow one module to write another module’s tables directly. Use a domain service, database function with narrow permissions or a versioned API. The first monolith can call these modules in-process, but ownership rules must be tested.

## Organization and scope model

Use the following hierarchy:

```text
Kedu Holdings group
└── Legal entity (only when confirmed)
    └── Business unit / operating line
        └── Site, outlet, farm, property or facility
            └── Department, till or stock location
```

A `business_unit` is an operating scope, not proof of incorporation. A `brand` can belong to a business unit without owning financial records. A site records where an operation occurs. A legal entity owns the statutory transaction when one is confirmed.

Every operational record should carry the minimum organization keys needed for authorization and reporting: `legal_entity_id` when applicable, `business_unit_id`, and `site_id`. Use foreign keys and database constraints to prevent a sale from linking a site to the wrong business unit. Keep cross-entity shared records, such as an approved common supplier, explicit and auditable.

Do not create a separate schema for every business. Use shared domain tables with required organization identifiers and row-level policies. This makes group workflows possible while preserving scoped access. If Kedu later requires legal separation, distinct database projects or tenants can be introduced through migration, but not because a marketing label was added to the website.

## Identity and authorization model

Kedu Identity should distinguish a person from their access assignments. A person record may have several memberships, each with a role and effective scope. Roles define actions such as `sale.create`, `stock.receive`, `purchase.approve`, `report.export` and `user.invite`. Scopes limit each action to a group, entity, unit or site. Amount thresholds and separation-of-duty rules are policy attributes, not separate login roles.

The request authorization sequence is:

1. Authenticate the user and verify their session state.
2. Load active membership and scope for the requested entity and site.
3. Check the action permission and any amount, status or dual-control rule.
4. Apply the same scope to database reads and writes.
5. Record the actor, decision, target, scope and correlation ID for sensitive actions.

Use least-privilege grants with PostgreSQL row-level security on exposed tables. Supabase documents that RLS policies and database grants work together, and that tables in exposed schemas need explicit protection.[4] Supabase’s `service_role` bypasses RLS, so keep it server-side and avoid using it as the normal user authorization mechanism.[5] Write database tests for both allowed and denied operations across business, site, role and supplier scopes.

Privileged users should use MFA. High-risk actions require maker-checker controls. Require an approver other than the requester for purchase approvals, refunds, high-value stock adjustments and permission changes. Use short-lived, revocable sessions and record periodic access reviews.

## Data architecture

Use a dedicated PostgreSQL project for Kedu OS so its operational data and credentials are not coupled to the public website or Kwetu Connect database. Supabase is a candidate foundation because the current Kedu applications already use its ecosystem, but production readiness, pricing, data location, backup capability, restore options, connection limits and access model must be reviewed before selection. Do not assume the existing Kwetu Supabase project is active; its architecture file reports it as inactive and its migrations as unapplied at the time of that review.[6]

Suggested logical schemas in the Kedu OS database:

- `kedu_core`: people, organizations, entities, business units, sites, memberships and policy assignments.
- `kedu_commerce`: products or references, sales, sale lines, receipts, shifts, tender records, voids and returns.
- `kedu_inventory`: stock locations, movement ledger, counts, transfers, adjustment requests, lots and derived balances.
- `kedu_procurement`: suppliers, requests, approvals, purchase orders, lines, receipts and supplier documents.
- `kedu_finance`: approval policies, reconciliation batches, exceptions and reporting views.
- `kedu_audit`: append-only audit events and security events, with restricted read roles.
- `kedu_integration`: idempotency keys, outbox events, inbound provider events and delivery attempts.

These are logical boundaries in one database at first, not separate physical databases. Each exposed table needs minimal grants, row-level security, migration tests and explicit data retention. Views require separate access review because they can expose rows beyond a table’s policy if created without care.[4]

## Core information model

| Entity | Key relationships and controls |
|---|---|
| `person` | One human identity. Avoid storing credentials here. Keep verified contact points separate. |
| `user_account` | Auth-provider subject, status, MFA state and session timestamps. No shared accounts. |
| `membership` | User, role, scope type and identifier, effective interval, inviter and reason. |
| `organization` | Kedu group, confirmed legal entities, business units and sites, each with type and active status. |
| `product` and `product_variant` | SKU, description, category, unit of measure, allowed businesses, price list and lifecycle. |
| `stock_location` | Site and storage area, with permitted inventory scope. |
| `stock_movement` | Append-only quantity delta, item, source/destination, reference, actor, time and idempotency key. |
| `sale` and `sale_line` | Site, till, cashier, items, quantities, prices, discounts, totals, state and receipt reference. |
| `tender` | Sale, method, amount, external reference, reconciliation status and provider linkage. Never treat a free-text M-PESA reference as a verified callback. |
| `cashier_shift` | Cashier, till, opening float, closing count, calculated totals, variance and reviewer. |
| `supplier` and `supplier_contact` | Legal/trading names, contacts, scope, status, onboarding records and approved payment details. Restrict sensitive fields. |
| `purchase_request` and `approval` | Requester, business scope, reason, lines, policy version, decisions, approvers and reason. |
| `purchase_order` and `receipt` | Supplier, approved request, item lines, quantities, partial receipts, discrepancies and documents. |
| `audit_event` | Actor, action, entity type/id, scope, reason, before/after digest or approved detail, correlation ID, request time and source. Append-only to application roles. |
| `outbox_event` | Event type, aggregate ID/version, payload schema version, idempotency key, state, attempts and next retry time. |

Use a durable movement ledger for stock. Calculate `on_hand` from movements or maintain a transactional balance projection that can be rebuilt from the ledger. Never allow direct editing of a stock balance. Keep monetary amounts in integer minor units or fixed-precision decimal values with an explicit currency code. Do not use floating-point arithmetic for KES balances.

## Transaction patterns

### Posting a sale

The server validates the user, site, price and item availability. One database transaction writes the sale, lines, tender record and stock movements. It also records the idempotency key. If a client retries after a timeout, the server returns the existing sale rather than writing it again. Voids and returns create linked compensating records and stock movements.

### Receiving goods

A receiver selects an approved purchase order and records the physical quantities received. One transaction creates a receipt and corresponding stock movements. Difference records remain visible for manager review. Replayed receipt submissions resolve to the original receipt using an idempotency key.

### Running integrations

Write an outbox row in the same transaction as the state change that requires an external action. A trusted worker claims the event using a lease, delivers it with an idempotency key, stores the response and retries temporary failures with backoff. After a defined retry count, move the event to a monitored dead-letter state. A human operator must be able to inspect and retry safely.

## Integration boundaries

### Kwetu Connect

Kwetu Connect remains a separate product with its own subscriber, payment and network-provisioning lifecycle. The existing architecture describes payment verification, M-PESA workers and MikroTik/FreeRADIUS activation as Kwetu responsibilities. Kedu OS must not create a second payment record for the same customer transaction or query Kwetu’s tables directly.

When finance integration is approved, Kwetu should publish a signed, idempotent event or reconciliation export containing only the identifiers and amounts required for group reporting. Reconcile against the provider settlement. Preserve Kwetu’s source transaction ID and link it to the Kedu finance batch. Do not grant the OS a Kwetu service-role key.

### M-PESA and other payment providers

The first POS pilot records cash and M-PESA references. A future provider adapter can initiate payments, receive callbacks and verify settlement. That work needs approved merchant credentials, callback security, duplicate handling, refunds/reversals, finance reconciliation and a tested production runbook. Kedu OS must never ask for an M-PESA PIN.

### Slack and staff collaboration

Use Slack for discussion, messages and team collaboration if Kedu has selected it. Kedu OS owns durable business records, tasks, approvals, shift records and audit. Do not attempt to replace Slack with an in-house chat system. Integrate notifications later through Kedu Connect with links back to permission-checked records.

### Workforce and time

Kedu People is a later module for staff records, attendance and time tracking. Start with the identity and organizational hierarchy needed for reliable assignments. Payroll, biometric attendance and employee monitoring require separate business and legal review.

### External supplier portal

Use invite-only accounts and a separate supplier role. Every request must resolve the user’s supplier membership server-side. Documents should be stored in a private bucket with short-lived download links, type/size checks and retention rules. No supplier should use shared credentials or access internal stock, competing supplier data or approval notes.

## Hosting and environments

Use isolated development, staging and production environments. Each environment has its own database, auth settings, callback URLs, secrets and test data. Never copy production personal data into development by default.

For the first cloud deployment, evaluate a dedicated Vercel project for the web experience and a dedicated managed PostgreSQL/Auth project for Kedu OS. Pin supported runtime versions and lock dependencies. Build and test database migrations in CI before promotion. Require a reviewed pull request and role/security test suite for production changes.

Do not publish production secrets in source code, browser bundles, preview deployments or logs. Protect previews with authentication. Restrict database network access where the provider supports it. Create separate service identities for migrations, the web app, background workers and read-only analytics. Do not make the broad `service_role` key the routine data path.

## Reliability and operations

Use structured application logs with request, user, entity, site and correlation identifiers, while excluding passwords, payment secrets and unnecessary personal data. Add metrics for successful sales, duplicate attempts, failed receipt processing, stock discrepancies, approval age, provider errors and worker backlog. Alert an assigned person on repeated payment, database or integration failures.

Define backups and point-in-time recovery for the selected database provider. Test restoration into an isolated environment before pilot launch. Proposed starting objectives from the PRD are RPO 15 minutes and RTO 4 hours; owners must approve the cost and service plan required to meet them. Test high availability, restore, and provider outage response instead of relying only on vendor claims.

### Intermittent connectivity

The cloud service is authoritative. The MVP should show network status, preserve a draft cart and recover safely after a request timeout. Do not represent queued transactions as completed. Discovery must measure connectivity at the pilot outlet.

If the owner requires offline cash sales, design a device queue with unique transaction IDs, signed user/device sessions, local price snapshots, limited transaction types, receipt sequencing and server-side duplicate/conflict handling. Offline M-PESA, refund approvals, user administration and cross-site stock transfers remain disabled. Offline mode must pass concurrency and reconciliation tests before activation.

## Security, privacy and audit

The Kedu OS data model must support purpose limitation, data minimization, notice, access and correction workflows, retention and security safeguards. Review applicable obligations under Kenya’s Data Protection Act before processing personal data in production.[3] The final lawful basis, registration duties, international transfers and any impact assessment should be confirmed by Kedu’s appointed adviser or data protection officer.

Threats to test include a user changing an entity or supplier ID in a request, a stale session after staff exit, a shared till login, an unauthorized export, duplicate posting during retries, an exposed storage link, a leaked provider secret and a cross-tenant report. Apply automated deny tests alongside normal-path tests.

Keep audit records immutable to application users. Restrict audit export and database administration. Record source changes, approver, reason and correlation ID. Do not store raw payment PINs, full credentials or secrets in business records. Apply data masking to test and support environments.

## Delivery sequence

| Stage | Architecture outcome | Exit evidence |
|---|---|---|
| 0. Owner decisions | Confirm pilot business/site, legal entity, staff, supplier access, cash/tax rules, offline requirement and hosting budget. | Signed scope and named process owners. |
| 1. Platform foundation | Dedicated environment, group registry, user membership, policy checks, audit, CI and backup/restore path. | Cross-scope allow/deny tests pass; privileged action is audited. |
| 2. Inventory and purchasing | Item master, stock ledger, purchase request/approval, PO, receiving and supplier access if approved. | One purchase receipt is traced from request to stock movement. |
| 3. POS vertical slice | Till shift, checkout, cash/M-PESA reference, receipt, sale posting and reconciliation. | One sale updates inventory exactly once and closes against counted tenders. |
| 4. Command and finance | Scoped dashboards, reconciliation exports, exceptions and approval queue. | A manager can act on a report and trace it to source records. |
| 5. Business expansion | Add sites/business units; add batches, expiry, e-commerce, property or production modules only against confirmed requirements. | Each business-specific workflow has a named owner and tested controls. |
| 6. Integrations and people | Integrate provider events, Slack notifications, timekeeping and analytics through approved interfaces. | End-to-end tests, support runbooks and data-owner approval pass. |

## Public benchmarks and Kedu-specific application

Snyk’s published engineering-culture article emphasizes written practices, regular progress updates, documentation, demos, metrics, alerts, feedback and small vertical delivery. It also names Jira, CircleCI and Slack in its engineering context.[1] For Kedu, this supports clear process ownership, concise operating guides, dashboard measures and one working end-to-end workflow at a time. It does not justify buying or copying every named tool.

Safaricom’s FY2025 annual report describes its digital platforms and enterprise services alongside IT systems, enterprise architecture, data analysis and an agile digital operating model.[2] Kedu can apply the principle of shared platforms and documented data ownership. Safaricom’s scale and telecom needs do not set Kedu’s first-release requirements.

## Architecture decisions to close

| Decision | Current recommendation | Owner action |
|---|---|---|
| Pilot business and site | One confirmed active retail outlet. | Select business, legal entity and site. |
| Initial modules | Identity, Inventory, POS and Procurement; finance controls alongside. | Confirm the module set. |
| Supplier access | Invite-only PO acknowledgement and document upload after internal procurement works. | Decide whether it belongs in pilot. |
| Hosting provider | Dedicated cloud projects, with Vercel and Supabase evaluated because of the current Kedu stack. | Approve provider, cost, region, backup and support review. |
| Central identity across OS and Kwetu | Keep separate during the initial OS pilot; define federation after Kwetu’s production status is reviewed. | Approve later SSO boundary. |
| Offline POS | Online-first; offline cash mode only if pilot survey requires it. | Confirm connectivity and failure procedure. |
| Accounting integration | Operational control reports first; no general ledger until accountant requirements are clear. | Name accounting system and export requirements. |

## Internal project references

- [Kedu OS PRD](./KEDU-OS-PRD.md) defines product scope, personas, requirements and pilot acceptance.
- [Kwetu Connect platform specification](../../KWETU_CONNECT_ARCHITECTURE.md) documents the separate communication-product architecture and current readiness constraints.

## References

[1]: https://snyk.io/blog/snyk-engineering-culture/ "Engineering culture at Snyk"
[2]: https://www.safaricom.co.ke/images/Downloads/annual-2025-report.pdf "Safaricom Annual Report 2025"
[3]: https://kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31 "Kenya Data Protection Act No. 24 of 2019"
[4]: https://supabase.com/docs/guides/database/postgres/row-level-security "Supabase Row Level Security"
[5]: https://supabase.com/docs/guides/database/postgres/roles "Supabase Postgres Roles"
[6]: ../../KWETU_CONNECT_ARCHITECTURE.md "Kwetu Connect platform specification"
