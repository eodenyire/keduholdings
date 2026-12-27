# Kedu Apartments access design with Kedu Identity

**Status:** Design draft. This document does not apply database migrations or change production access.

## Product and customer model

Kedu Technologies owns and develops Kedu Identity as a technology service. Kedu Holdings is its first internal customer. Kedu Apartments is the first Kedu Holdings application to use Identity for access control.

Kedu Holdings remains the Identity tenant. Kedu Apartments is an application and business-unit scope inside that tenant, not a separate tenant. Its properties are site scopes beneath the Kedu Apartments business unit. Future external customers should receive separate Identity tenants. Their identities and assignments must never be mixed with Kedu Holdings records.

Identity Administrator and Apartments Administrator are separate roles. The Identity Administrator manages Identity itself. The Apartments Administrator manages Kedu Apartments access and operations. Neither role implies the other.

## Current implementation boundary

Kedu Identity currently authenticates through its dedicated Supabase project and stores principals, memberships, roles, scopes, assignments, invitations, and audit events there. Its current request context enforces confirmed email, MFA, active principal, and tenant membership. It does not yet evaluate Kedu Apartments permissions for the application.

Kedu Apartments currently authenticates through the shared Kedu Holdings Supabase Auth project. Its `kedu_apartment_staff_access` table uses legacy Auth user UUIDs and the roles `group_admin`, `property_manager`, and `finance`. Booking, payment, and expense rows also reference `auth.users`. Existing database functions check the legacy staff table before performing operations.

The current staff roles do not include caretakers, cleaners, or security. Their task screens and workflows are also not implemented. Identity integration therefore needs both an authorization adapter and new operational surfaces for these roles.

## Scope hierarchy

Create or confirm this hierarchy in the Identity project:

```text
Tenant: Kedu Holdings
└── Business unit: Kedu Apartments
    ├── Site: Chala Town
    ├── Site: Taveta Town
    └── Site: Half London
```

Each Apartments property row must map to exactly one active Identity site scope. Store that relationship in the Apartments database because the databases are separate. The mapping table should contain `property_id`, `identity_scope_id`, status, and timestamps. `property_id` references the local Apartments property. `identity_scope_id` is a UUID from the Identity project and has no cross-project foreign key.

A business-unit assignment can cover its active descendant sites only when the server resolves and verifies the scope ancestry. A site assignment covers that site only. New scopes and assignments default to no access.

## Permission names

Use stable, action-oriented permission keys. Do not use job titles as permission names. Keep destructive actions separate from read and update actions.

| Permission key | Meaning |
|---|---|
| `apartments.staff.read` | View the Apartments staff directory and access assignments. |
| `apartments.staff.invite` | Invite a person into Kedu Apartments. |
| `apartments.staff.assign_roles` | Assign only roles and scopes the actor is allowed to grant. |
| `apartments.staff.suspend` | Suspend or reactivate an Apartments access assignment. |
| `apartments.properties.read` | View assigned property details. |
| `apartments.properties.manage` | Create or edit property configuration. |
| `apartments.inventory.read` | View permitted unit and availability information. |
| `apartments.inventory.manage` | Update inventory counts and availability. |
| `apartments.bookings.read` | View booking information needed for the role. |
| `apartments.bookings.create` | Create a booking. |
| `apartments.bookings.manage` | Update permitted booking states. |
| `apartments.payments.read` | View payment evidence and verification state. |
| `apartments.payments.evidence.record` | Record payment evidence without verifying it. |
| `apartments.payments.verify` | Verify a payment against the Till record. |
| `apartments.finance.read` | View finance summaries and expenses. |
| `apartments.expenses.record` | Record an expense. |
| `apartments.care.tasks.read` | View assigned caretaker tasks. |
| `apartments.care.tasks.update` | Update or complete assigned caretaker tasks. |
| `apartments.maintenance.requests.create` | Submit a maintenance request. |
| `apartments.cleaning.tasks.read` | View assigned cleaning tasks. |
| `apartments.cleaning.tasks.update` | Update or complete assigned cleaning tasks. |
| `apartments.security.visitors.read` | View visitor entries for the assigned site. |
| `apartments.security.visitors.write` | Check visitors in or out. |
| `apartments.security.incidents.read` | View incident records for the assigned site. |
| `apartments.security.incidents.write` | Create or update an incident report. |
| `apartments.audit.read` | Review Apartments access and operational audit events. |

These permission names are proposed. Add them to the Identity permission catalog through a reviewed migration. Do not grant permissions through client-supplied role, tenant, scope, or principal IDs.

## Role-to-permission mapping

Every assignment is made at a scope. The table describes the permission set; scope limits which records the role can reach.

| Permission area | Apartments Administrator | Property Manager | Finance | Caretaker | Cleaner | Security |
|---|---:|---:|---:|---:|---:|---:|
| Staff directory, invitations, role assignment, suspension | Yes | No | No | No | No | No |
| Property configuration | Yes | Yes, assigned sites | No | No | No | No |
| Inventory read | Yes | Yes | Limited as needed for reconciliation | Assigned site, minimal fields | Assigned site, room status only | No by default |
| Inventory management | Yes | Yes, assigned sites | No | No | No | No |
| Booking read/create/manage | Yes | Yes, assigned sites | Read only when needed | No | No | No |
| Payment evidence and verification | Yes | No by default | Yes, assigned scope | No | No | No |
| Finance summaries and expense recording | Yes | No | Yes, assigned scope | No | No | No |
| Caretaker task read/update and maintenance request | Yes | Assign/review at assigned sites | No | Assigned tasks only | No | No |
| Cleaning task read/update | Yes | Assign/review at assigned sites | No | No | Assigned tasks only | No |
| Visitor log and security incidents | Yes | Review at assigned sites | No | No | No | Assigned site only |
| Audit review | Yes | No by default | No by default | No | No | No |

### Role keys and initial scope rules

- `apartments_admin`: all Apartments permissions at the Kedu Apartments business-unit scope. This is an application administrator role, not the Identity Administrator role.
- `apartments_manager`: property, inventory, booking, and task-management permissions at explicitly assigned sites. It does not grant staff administration or finance verification.
- `apartments_finance`: payment and expense permissions at the approved business-unit or site scope. Keep finance assignments separate from property operations where practical.
- `apartments_caretaker`: caretaker task permissions at one or more assigned sites. It does not grant access to payments, staff data, or full booking records.
- `apartments_cleaner`: cleaning task permissions at assigned sites. It receives only unit identifiers, task details, and status needed to complete work.
- `apartments_security`: visitor and incident permissions at assigned sites. It does not grant finance, bookings, or staff-management access.

The first Apartments Administrator must receive an explicit, audited `apartments_admin` assignment at the Kedu Apartments scope. Do not automatically turn every Identity Administrator into an Apartments Administrator. The first assignment should be made through a reviewed bootstrap step for the designated Kedu Apartments owner. Later assignments use the staff-management workflow and must not exceed the inviter’s own role or scope.

## Server-side authorization contract

For each Apartments request, the server must:

1. Validate the current Kedu Identity session, email confirmation, and required MFA assurance.
2. Resolve the Identity provider subject to one active Identity principal.
3. Resolve the active Kedu Holdings membership and the requested Apartments role assignments from the Identity database.
4. Resolve the target property to its active Identity site scope. Build the trusted ancestor chain from server-controlled rows.
5. Evaluate the exact permission against the target resource and scope. Deny on missing, stale, ambiguous, inactive, or cross-tenant data.
6. Call the Apartments data layer with the server-resolved principal as actor. Never accept an actor ID or access decision from the browser.
7. Record an audit event with the Identity principal, action, target property, scope, result, and correlation ID.

The existing `GET /api/kedu-apartments/admin` and `POST /api/kedu-apartments/admin` routes should move from the legacy staff-role helper to an Apartments authorization adapter. Database functions remain server-only. Critical payment verification remains separate from payment-evidence entry, and every database write continues to validate business invariants.

For the first integration, the applications share a Next.js deployment, so a server-only Identity adapter can resolve access using the dedicated Identity project’s secret key. The browser must never receive that key. External Kedu applications will need a versioned service contract or standards-based federation before they can use the same policy service.

## Migration plan for existing Supabase users

The migration is additive and reversible. It preserves all existing Auth users, staff rows, bookings, payment records, expenses, and audit history. Identity UUIDs come from a separate Supabase project, so the Apartments database cannot enforce a foreign key to them.

### Phase 0: inventory and recovery baseline

- Take and verify a restorable backup of the Kedu Apartments database.
- Export a restricted migration inventory of current `kedu_apartment_staff_access` rows and their linked legacy Auth user UUIDs. Do not export passwords, refresh tokens, or credential hashes.
- Record current counts and constraints for staff, bookings, payments, expenses, and audit rows.
- Reconcile each current staff account with a named, authorized person. Email match alone is a candidate, not proof of account ownership.
- Keep the existing login and authorization path unchanged during this phase.

### Phase 1: seed Identity scopes and roles

- Add the Kedu Apartments business-unit scope beneath the Kedu Holdings tenant.
- Add one site scope per existing Apartments property.
- Add the proposed permission keys, role definitions, and role-permission assignments in an idempotent Identity migration.
- Assign the first `apartments_admin` role explicitly and record the reason in the Identity audit log.
- Do not modify any Apartments Auth user or operational record.

### Phase 2: add local mapping tables

Add an Identity-to-legacy-account link table in the Apartments database. A draft shape is:

```text
kedu_apartments_identity_links
- identity_principal_id UUID PRIMARY KEY  -- UUID from the Identity project; no cross-project FK
- legacy_auth_user_id UUID UNIQUE NULL REFERENCES auth.users(id) ON DELETE RESTRICT
- link_status TEXT                         -- pending, active, suspended, revoked
- link_method TEXT                         -- dual-session, approved-admin, or another reviewed method
- linked_at TIMESTAMPTZ NULL
- linked_by_identity_principal_id UUID NULL
- created_at / updated_at TIMESTAMPTZ
```

Add a separate `kedu_apartments_property_scopes` table with a local property foreign key and a unique Identity scope UUID. Restrict both tables to server-side access. An Identity principal may have no legacy Auth account after the actor-data transition; a nullable legacy ID supports that future state.

### Phase 3: link existing staff accounts

- Create a one-to-one mapping for each current Apartments staff user who has been approved to migrate.
- Prefer a linking flow that proves control of both the legacy Apartments account and the Kedu Identity account. Require recent authentication to both accounts and matching verified email, then record the link method and approving principal.
- If dual-session proof is unavailable, use a documented administrator verification process. Do not silently link accounts by email alone.
- Map `group_admin` to `apartments_admin`, `property_manager` to `apartments_manager`, and `finance` to `apartments_finance` only after reviewing the person’s permitted properties and finance scope. The old table has no property scope, so do not assume each legacy role applies to every future site.
- Preserve the old `kedu_apartment_staff_access` row and `auth.users` UUID during the pilot. Mark it as a compatibility record; do not delete it or rewrite historical actor IDs.

### Phase 4: shadow evaluation and staged cutover

- Add a feature flag for Identity authorization. In shadow mode, calculate the Identity decision for each request while the existing role gate remains authoritative. Compare outcomes and log only non-sensitive decision metadata.
- Resolve every mismatch before enabling Identity decisions.
- Pilot with a designated administrator and test accounts at one property. Test both allowed and denied actions, scope isolation, suspended membership, expired assignment, MFA failure, and missing Identity service.
- Cut over one property at a time. During the initial compatibility period, linked legacy users may need their existing Auth UUID mapped to legacy database functions. Identity authorization must be an additional required gate, never a bypass around the old check.
- Do not onboard caretaker, cleaner, or security users to the current legacy operations until their Identity-only task tables and actor audit fields are ready.

### Phase 5: make Identity principals the canonical actor

Before new Identity-only staff can perform the existing booking, payment, or expense operations, update the Apartments schema and functions to support Identity principals as actors.

- Add Identity-principal actor columns to booking, payment, expense, and audit records. Keep all existing `auth.users` columns and values intact for history.
- Allow the legacy actor columns to be null only after all write paths require a server-verified Identity principal and the new actor column. Add constraints that require at least one valid actor reference.
- Update server-only database functions to receive the server-resolved Identity principal and write it to the new actor column. Keep the existing role checks during the compatibility window, then retire them only after Identity authorization is authoritative and tested.
- Update audit triggers and operational history views to show the Identity principal, with a legacy-user lookup for old rows.
- Keep the legacy Auth records available for rollback until the agreed retention and recovery period ends. Never delete them as part of the access migration.

### Rollback and release gates

Rollback uses the feature flag and additive schema. It does not delete Identity accounts or reverse historical links. Suspend or revoke assignments instead of deleting them. Do not cut over if backups have not been restored in a test, if role mappings are unresolved, or if denial tests fail.

## Staff-management screen

```text
KEDU APARTMENTS · ACCESS
Staff                         [Invite staff]

Search name or email   [________________]
Property [All assigned sites v]   Status [Active v]

Name            Role             Scope                Status     Actions
A. N.           Caretaker        Taveta Town          Active     View
B. K.           Cleaner          Chala Town           Invited    Resend / Revoke
C. M.           Security         Half London          Active     View
```

The invite form collects the verified email, display name, role, property scope, start date, and optional end date. It previews the exact permission summary before the administrator confirms. Only an Apartments Administrator can invite, suspend, or assign roles. The interface must not offer `Kedu Identity Administrator` as an Apartments role. Current Identity invitations produce a one-use acceptance link but do not send email automatically; until delivery is added, the UI must say clearly that the administrator must send the link securely.

The staff detail page shows current assignments, effective dates, invitation state, last successful access, and a scoped audit history. Suspend and revoke actions require a reason and take effect on the next server authorization check. Avoid exposing authentication secrets or full identity-provider payloads.

## Caretaker wireframe and workflow

```text
KEDU APARTMENTS · CARETAKER              Property: Taveta Town v
Today · My assigned work

[Open tasks 3] [Urgent 1]

Unit / Area      Task                  Due        Status       Action
Studio 04        Reported water leak   10:30      Assigned     Start
Block gate       Check lighting        13:00      In progress  Update

[Report an issue]
```

The caretaker sees only assigned properties and tasks. A task detail shows the unit or shared area, issue summary, priority, due time, and the minimum contact or access instructions needed. Actions are `Start`, `Add progress`, `Complete`, and `Escalate`. Completion captures a note and timestamp. The caretaker can create a maintenance request with category, description, priority, and optional restricted evidence. The task system records assignment, status changes, and actor.

The caretaker cannot see payment evidence, finance summaries, staff records, or unrelated booking details. Unit occupancy should be shown only where needed to perform the assigned task.

## Cleaner wireframe and workflow

```text
KEDU APARTMENTS · HOUSEKEEPING           Property: Chala Town v
My shift · 4 tasks

Unit         Checklist                   Due       Status
Room 02      Clean / supplies / inspect  11:00     Ready
Room 06      Turnover clean              14:00     In progress

[Open task]
```

A cleaning task contains a unit identifier, turnover window, checklist, supplies note, and current room state. The cleaner starts the task, checks items off, records an exception, and marks it complete. The room state changes to `cleaning` and then `ready_for_inspection`; only a manager or authorized caretaker confirms it as available if operational policy requires a second check.

The cleaner sees no customer phone, email, payment evidence, finance data, or staff directory. A task should not display a guest name unless the operational process requires it and a privacy review approves that field.

## Security wireframe and workflow

```text
KEDU APARTMENTS · SECURITY               Property: Half London v
Shift: 18:00–06:00

[Check in visitor] [Report incident]

Recent site log
Time       Entry                 Status
18:12      Visitor · Unit 3      Checked in
19:05      Delivery              Checked out

[Search this site's entries]
```

Security staff can record a visitor with the minimum fields needed for site safety: visitor name, destination or host reference, purpose category, arrival time, and expected departure. Check-in and check-out actions are timestamped. Access is limited to the assigned property and active shift where shift scheduling is available.

Incident reporting captures category, severity, location, time, description, immediate action, and escalation status. Sensitive details are visible only to designated managers. Security staff can update their own open report and view only the site records needed for the shift. Do not expose full booking or payment records to validate a visitor; use a narrow server-side host/unit confirmation response.

## Operational workflows

### Invite and activate a worker

1. An Apartments Administrator opens Staff and selects Invite staff.
2. The administrator chooses one role and the narrowest suitable property scope. The UI previews that role’s permissions.
3. Identity creates the invitation and records the audit event. The invitation is bound to the exact email, role, scope, and expiry.
4. The worker signs in with the invited email, confirms it, completes MFA, and accepts the invitation.
5. Identity creates or activates the principal membership and scoped role assignment. Apartments access becomes available after the server checks the assignment.
6. The administrator verifies the worker appears with the correct role and property. Until automated email exists, the invite link must be sent privately by the administrator.

### Complete a caretaker, cleaning, or security task

1. The worker signs in and passes Identity session, MFA, membership, role, and property-scope checks.
2. The server returns only tasks and fields allowed for that role.
3. The worker changes a task through a server action. The server rechecks the assignment and target property on every write.
4. The write and audit event record the principal, action, target, scope, time, and correlation ID.
5. A suspended or ended assignment is denied on the next request. The application does not rely on stale browser claims.

### Offboard a worker

An authorized Apartments Administrator suspends the Apartments assignment and records a reason. Identity access is revoked or the membership is suspended according to the organization’s policy. Existing operational and audit records remain. Any active sessions are revoked or forced to revalidate before further writes. Rehire requires a new, approved assignment rather than restoring permissions from an old browser session.

## Acceptance criteria before production cutover

- Kedu Holdings is the only tenant used for this internal pilot; Apartments has its own business-unit and property scopes.
- An Identity Administrator with no Apartments assignment is denied all Apartments data and writes.
- A caretaker cannot read finance, payment, staff-directory, or unassigned-property data.
- A cleaner sees only assigned cleaning tasks and cannot read guest contact or payment data.
- A security user can record visitor and incident events for assigned sites but cannot access booking, finance, or staff-management endpoints.
- A manager cannot grant staff permissions unless explicitly assigned that permission and scope.
- Payment evidence entry and payment verification remain separate permissions.
- Every staff invite, acceptance, role change, suspension, task update, visitor entry, incident update, and denied privileged action is auditable.
- Existing booking, payment, expense, property, and user UUIDs remain unchanged through the first cutover.
- A tested rollback returns legacy linked staff to the current access path without deleting Identity assignments or historical data.
