# Kedu Identity schema review and RBAC proposal

**Status:** Repository review and RBAC proposal; Kedu People schema applied to the Kedu Holdings production project.
**Repository revision reviewed:** `7d679da` (`main`, shallow checkout).
**Live-state reference:** `ROLLOUT-ENVIRONMENT-FACTS.md`, dated 27 December 2026.

## Finding

Kedu Identity has a tenant-aware identity and authorization schema. Its tenant-scoped composite foreign keys prevent memberships, scopes, role grants, assignments, invitations, and audit scope references from crossing tenant boundaries. The Kedu Holdings database is a separate project. Identity principal and scope UUIDs in Holdings are external references, so they correctly do not use PostgreSQL foreign keys into the Identity database.

The Identity and Holdings projects were re-queried live on 27 December 2026. The Kedu Holdings production migration history records both Kedu People migrations, and catalog checks confirmed all nine new tables, enabled RLS, deny-all `anon`/`authenticated` policies, and the hardened service-role grants. No HR records were inserted. The review below separates verified live structure from proposed permissions and workflows that still need implementation.

## Project and data boundaries

| Project/data area | Purpose | Identity relationship |
|---|---|---|
| Kedu Identity project | Authentication, principals, tenants, memberships, scopes, roles, permissions, invitations, and Identity audit | Authoritative source for Identity principal, tenant, membership, role, and scope IDs. |
| Kedu Holdings shared project | Kedu Apartments operations and customer/tenant records | Stores Identity UUIDs as external references. It cannot enforce foreign keys to tables in the separate Identity project. |
| Identity sync outbox/inbox | Replicates a limited, versioned Identity projection to the Holdings project | Supports lookup and diagnostics. It is not the authority for current access; protected requests must check Identity authorization. |

The project-specific migration directories are intentionally separated in the repository. Do not apply Identity-project migrations to the Holdings database or Holdings-project migrations to the Identity database. The rollout note records the Identity outbox and the Holdings inbox as separate deployed migrations.

## Kedu Identity relationships verified in the repository

The Identity foundation is defined in `supabase/migrations/20261226092618_kedu_identity_foundation.sql`. The core relationship graph is:

```text
kedu_identity_tenants
  ├── kedu_identity_scopes (tenant_id, parent_scope_id → same tenant scope)
  ├── kedu_identity_memberships (tenant_id → tenant; principal_id → principal)
  ├── kedu_identity_roles (tenant_id → tenant)
  ├── kedu_identity_role_permissions (tenant_id, role_id → same tenant role)
  ├── kedu_identity_role_assignments
  │     ├── (tenant_id, membership_id → same tenant membership)
  │     ├── (tenant_id, role_id → same tenant role)
  │     └── (tenant_id, scope_id → same tenant scope)
  ├── kedu_identity_invitations
  │     ├── (tenant_id, membership_id → same tenant membership)
  │     ├── (tenant_id, role_id → same tenant role)
  │     └── (tenant_id, scope_id → same tenant scope)
  └── kedu_identity_audit_events (tenant_id, scope_id → same tenant scope)

kedu_identity_principals
  ├── kedu_identity_provider_identities (principal_id → principal)
  ├── kedu_identity_memberships (principal_id → principal)
  └── actor/inviter/assigner references in Identity-owned tables
```

The design uses unique `(tenant_id, id)` keys as composite-FK targets. That is the important integrity control: child rows carry `tenant_id`, and the composite FK requires the referenced membership, role, or scope to belong to that same tenant. Scope parent links use `(tenant_id, parent_scope_id)` and therefore cannot point into another tenant’s hierarchy.

Provider accounts are keyed by `(issuer, subject)`, not by email. One principal can have memberships in multiple tenants. Invitations are tenant-bound, role-bound, and scope-bound. Identity tables have RLS enabled and direct `PUBLIC`, `anon`, and `authenticated` table grants revoked in the foundation migration. The service key remains server-side.

The checked-in first-admin bootstrap grants `eodenyire@gmail.com` a Kedu Identity administrator role for the initial Kedu Holdings tenant. The role is explicitly described as Identity-only; it does not automatically grant permissions inside business applications. The invitation API currently supports invitations within an existing tenant and assigned scope. The repository does not define a tenant-creation API or `identity.tenants.create` permission in the bootstrap catalog.

## Kedu Holdings relationships and cross-project gaps

The Holdings-side Apartments operations schema is defined in `supabase/migrations/20261222085000_kedu_apartments_operations.sql`. Local foreign keys connect inventory to properties, bookings to inventory, payments to bookings, and expenses to properties. Legacy actor IDs reference `auth.users` in the Holdings project.

The Identity bridge is defined in separate Identity and Holdings migration folders. `kedu_apartments_identity_projection` is a local, versioned projection. The Holdings `kedu_apartments_identity_links` table maps an Identity principal UUID to a Holdings `auth.users` UUID after an explicit proof or administrator-verified procedure. No email-based matching is used. The live rollout note says no real staff account has been invited or linked yet.

The later tenant portal migration (`supabase/migrations/20261227120000_kedu_apartments_tenant_portal.sql`) stores Identity principal UUIDs in `kedu_apartments_tenant_profiles.identity_principal_id`, lease `tenant_principal_id`, and maintenance `tenant_principal_id`. These are cross-project identifiers and therefore have no Identity-project foreign keys. The migration does not add a local FK from a lease or maintenance request to the tenant-profile row. It also does not constrain a maintenance request’s lease to the same tenant and property, or constrain a lease’s inventory item to the same property. These relationships currently depend on server-side validation.

The tenant portal RLS migration keeps direct `anon` and `authenticated` access denied. Its proposed self-service policies remain commented out because `auth.uid()` from the Identity project is not a valid Holdings-side principal mapping. Keep that default-deny boundary until a trusted mapping and server authorization path are tested.

## Proposed RBAC matrix

All permissions below are proposed application permissions, not a statement that every key is already seeded. Every decision must use the authenticated Identity principal, active membership, requested action, tenant, and effective scope resolved on the server. A UI role label or client-supplied UUID is not authorization.

| Role | Identity and organization access | Work and people | Finance, customer, supplier, partner data |
|---|---|---|---|
| **Kedu Identity platform administrator** | Create/close tenant records only through an audited platform workflow; manage Identity service settings and catalog; review cross-tenant audit. | No automatic staff, leave, timesheet, or payroll access. | No automatic access to invoices, receipts, supplier records, or partner projects. Add separate business permissions when needed. |
| **Tenant/organization administrator** | Read and manage own tenant memberships; invite users; assign only roles whose permissions are a subset of the administrator’s own grant; manage allowed scopes. Cannot administer other tenants or platform settings. | May read staff directory and assign work only when separately granted `people.*` permissions. | No payroll approval, payment, or private customer/supplier records by default. |
| **HR / people manager** | Read staff memberships and role assignments only within assigned tenant/business scopes; request access changes through Identity APIs. | Manage staff profile data; create/assign work; review and decide leave; review/approve submitted timesheets if within scope. No self-approval. | No payslip contents or payroll run access unless given a separate payroll role. |
| **Payroll preparer** | No tenant or role administration. | Read only employee fields needed to calculate pay within assigned scope. Prepare payroll runs, adjustments, and payslips. Cannot approve or mark their own run paid. | No unrelated customer invoices, receipts, supplier or partner data. |
| **Payroll approver / finance** | No tenant or role administration. | Review payroll run totals and required supporting records; approve or reject a run prepared by another person. Record disbursement only under a separately approved payment procedure. | Access payroll and related financial records for authorized scope. Avoid broad HR notes and medical or leave details. |
| **Staff member** | Read own minimal Identity profile and own active memberships. No invitations, roles, or other staff directory by default. | Read own assigned tasks; update allowed task states; submit and view own timesheets, leave requests, and salary-advance requests; read own published payslips. Cannot approve own requests or view coworkers’ records. | No other staff payroll, internal finance, or unrelated customer/supplier/partner records. |
| **Customer / property tenant** | One customer principal may have a scoped customer membership; the organization’s Identity tenant is not the individual renter. | No internal staff workflows. | Read own permitted invoices, receipts, notices, and maintenance requests; submit own permitted service requests. Never see another customer’s account or lease. |
| **Supplier user** | Membership is limited to the supplier organization and approved procurement scope. | No staff directory, leave, time, or payroll access. | Read assigned purchase orders; acknowledge delivery; submit supplier documents/invoices through approved workflows. No internal approval notes, competitor data, or unrelated customer records. |
| **Partner user** | Membership is limited to the partner organization and specifically shared scopes. | No staff management or workforce access. | Read and update only assigned collaboration/project records and explicitly shared files. No general finance or customer access. |

### Permission families to implement

| Family | Example permissions | Enforcement boundary |
|---|---|---|
| Identity | `identity.tenants.create`, `identity.members.read`, `identity.members.manage`, `identity.invites.create`, `identity.invites.revoke`, `identity.roles.assign`, `identity.scopes.manage`, `identity.audit.read` | Tenant and scope constraints; platform tenant creation is distinct from membership invitations. |
| People | `people.staff.read`, `people.staff.manage`, `people.tasks.read_assigned`, `people.tasks.assign`, `people.leave.request_own`, `people.leave.review`, `people.timesheets.submit_own`, `people.timesheets.review` | Employee ownership plus tenant/business/site scope. |
| Payroll | `payroll.advance.request_own`, `payroll.advance.review`, `payroll.run.prepare`, `payroll.run.approve`, `payroll.payslip.read_own`, `payroll.payslip.read_scoped`, `payroll.disbursement.record` | Separate preparer and approver; own payslip access is row-specific; disbursement is a separate approval. |
| Customer | `customer.billing.read_own`, `customer.receipts.read_own`, `customer.notices.read`, `customer.maintenance.create_own` | Bind customer principal to the local customer/lease record through a verified mapping. |
| Supplier | `supplier.orders.read_assigned`, `supplier.orders.acknowledge`, `supplier.documents.submit` | Supplier organization membership and assigned purchase-order IDs. |
| Partner | `partner.projects.read_assigned`, `partner.projects.update_shared`, `partner.documents.read_shared`, `partner.documents.upload` | Explicitly shared project and document scopes. |

## Migration design decisions

The applied Kedu People migrations add local Kedu People tables to the Kedu Holdings database. They reference staff through `(identity_tenant_id, identity_principal_id)` values replicated or verified through the trusted Identity integration. They deliberately create no foreign key into the separate Identity project. Child records use composite local foreign keys with `identity_tenant_id` so a timesheet, leave request, advance, or payslip cannot reference a staff profile from another local tenant boundary.

The SQL keeps browser access denied and grants data access only to the server-side `service_role` pathway. Because Supabase `service_role` bypasses RLS, the API must still resolve live Identity permissions and scope before each read or write. The migration does not create salary rules, employment-law entitlements, direct-debit data, bank account fields, or an automatic payroll disbursement. It records amounts in integer minor units with an explicit currency.

## Post-apply checks and remaining implementation gates

1. The user authorized production changes. The target was confirmed as Kedu Holdings (`hjvbuknlrtcwpjvdtdwk`), not Kedu Identity. No disposable branch was available on the current Free plan; the migration was additive and created no business rows.
2. Post-apply checks confirmed nine new tables with RLS enabled, deny-all direct-client policies, service-role DML limited to required operations, audit events restricted to select/insert with no truncate, and the corrected event-key constraint. The existing `kedu_apartments_staff_payroll_profiles` table is separate and was not modified.
3. Implement server APIs that resolve Identity principal, current role, tenant, and scope on every request. Fail closed if Identity is unavailable; service-role access bypasses RLS.
4. Add positive and negative tests for cross-tenant IDs, coworker access, reviewer/preparer separation, expired access, changed assignments, and replayed writes before real HR data is entered.
5. Approve payroll ownership, currency, earning/deduction definitions, leave categories, retention, privacy notices, and payout process before processing real payroll or leave data.
6. Do not treat this schema migration as an operational staff workflow: authenticated HR APIs/UI and tenant invoice/receipt endpoints remain absent.

## Repository references

- `supabase/migrations/20261226092618_kedu_identity_foundation.sql` — Identity tables and tenant-scoped foreign keys.
- `supabase/migrations/20261226093615_kedu_identity_first_admin_bootstrap.sql` — first Identity administrator and initial permission catalog.
- `supabase/migrations/20261226143421_kedu_identity_invitations.sql` — invitation creation, acceptance, revocation, and audit.
- `supabase/migrations/20261227120000_kedu_apartments_tenant_portal.sql` — Holdings-side renter profiles, leases, notices, and maintenance requests.
- `supabase/migrations/20261227124500_kedu_apartments_tenant_portal_rls.sql` — direct-client denial and commented future RLS pattern.
- `supabase/kedu-identity-migrations/20261226215500_kedu_apartments_sync_outbox.sql` — Identity-side transactional outbox.
- `supabase/kedu-apartments-migrations/20261226220000_kedu_apartments_identity_sync_inbox.sql` — Holdings-side inbox and non-authoritative projection.
- `supabase/kedu-apartments-migrations/20261227100000_kedu_apartments_staff_work_and_identity_bridge.sql` — Holdings-side staff work, external Identity UUIDs, and local FKs.
- `supabase/kedu-apartments-migrations/20261227124049_kedu_people_timesheets_leave_payroll.sql` — applied Holdings-side timesheet, leave, advance, payroll, payslip, and audit schema.
- `supabase/kedu-apartments-migrations/20261227124154_kedu_people_privilege_and_event_key_hardening.sql` — applied service-role privilege and audit event-key hardening.
- `docs/identity/ROLLOUT-ENVIRONMENT-FACTS.md` — repository note recording live project boundaries and migration status as of 27 December 2026.

## Migration targeting caution

The repository root `supabase/migrations` contains both Identity-core migrations and Kedu Holdings application migrations. The Identity-specific and Apartments-specific integration directories are also present outside that root. A standard migration command pointed at the root could therefore target files intended for different Supabase projects. Use an explicitly curated, project-specific migration path and confirm the linked project reference before any `db push`; do not bulk-apply the mixed root directory to either project.
