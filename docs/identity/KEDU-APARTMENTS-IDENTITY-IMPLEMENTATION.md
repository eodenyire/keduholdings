# Kedu Apartments and Kedu Identity implementation plan

**Status:** Implementation draft. SQL files are target-separated and have not been applied. API routes and frontend template are not yet connected to production.

## System boundary

Kedu Technologies owns Kedu Identity. Kedu Holdings is the first internal customer and owns the `kedu-holdings` Identity tenant. Kedu Apartments is the first application and a business-unit scope within that tenant. Its three current property rows map to site scopes.

The Identity and Apartments databases are separate Supabase projects. A PostgreSQL trigger in one project cannot synchronously write to the other project. The Identity database should use an outbox trigger to record changes in its own transaction. A server worker delivers signed events to an Apartments inbox endpoint. The Apartments database trigger applies each received event idempotently to a versioned local projection.

The projection supports mapping, diagnostics, and display. It is not the final authorization authority. Each protected Apartments request must check current Identity membership, role assignment, permission, and scope. If the Identity service is unavailable, the request fails closed. A delayed sync event must never preserve access after a role has been revoked.

## Target-separated SQL artifacts

- `supabase/kedu-identity-migrations/20261226215500_kedu_apartments_sync_outbox.sql` targets only the dedicated Identity project. It adds the event outbox, per-entity versions, triggers for Kedu Holdings tenant/scope/membership/role/permission/assignment changes, snapshot enqueueing, and worker claim/ack/retry RPCs.
- `supabase/kedu-apartments-migrations/20261226220000_kedu_apartments_identity_sync_inbox.sql` targets only the shared Kedu Holdings project. It adds namespaced inbox and projection tables, plus an idempotent insert trigger. It does not alter shared Supabase Auth or existing business tables.

These folders are deliberately outside `supabase/migrations` so an ordinary migration run cannot apply both project-specific schemas to the wrong database. Before applying either SQL file, review it against a disposable project and verify the target project ID. Seed the Kedu Apartments business-unit and property scopes and its roles before calling `kedu_identity_enqueue_apartments_snapshot()`.

The outbox includes only Kedu Holdings data. It excludes external-tenant rows and unnecessary personal data. Each event has an entity version. The worker claims a batch with a lease, sends the events, acknowledges successful delivery, and retries failures with backoff. Inbox event IDs and entity versions make retries and out-of-order delivery safe.

## Authentication contract for browser requests

Kedu Apartments remains on the same Kedu Holdings application origin. Its staff pages use the Kedu Identity Supabase Auth session created through the existing PKCE flow. The browser calls same-origin APIs. It does not query Identity or Apartments tables directly, and it never receives the Identity secret key or the Apartments service-role key.

For each request, the server validates the current session using the supported Supabase server client. It checks the expected Identity project issuer, authenticated user, confirmed email, and required MFA assurance. It resolves the immutable `(issuer, subject)` provider identity to a Kedu Identity principal. It then loads the current active Kedu Holdings membership and evaluates the requested `apartments.*` permission against the server-resolved property scope.

Do not authorize from a decoded JWT payload alone. Do not accept `principal_id`, `tenant_id`, role, permission, scope ancestry, or `actor_id` from the request body. Do not place roles or long-lived permissions in client-controlled storage. The UI may use capability data to show or hide controls, but every API route repeats the server-side authorization check.

For direct bearer-token APIs used by a separate application, require `Authorization: Bearer <Kedu Identity Supabase access token>`. Validate the signature with the Identity project’s current JWKS or the Supabase Auth server client. Verify issuer, audience, expiry, subject, and MFA assurance. The ID token is not an API bearer token. External application registrations, workload credentials, and a supported OIDC federation contract do not yet exist; do not advertise cross-application SSO until those are built and tested.

For the first Apartments integration in the shared Next.js app, prefer a server-only adapter imported by the Apartments route handlers. A future external app can use the versioned authorization endpoint below after service registration and workload authentication are implemented.

## Proposed API contracts

All paths are under `/api/os/apartments/v1` unless marked internal. JSON errors use `{ "error": { "code": "...", "message": "..." } }`. Same-origin browser mutations require origin/CSRF validation, bounded bodies, input validation, and no-store responses.

### `GET /session`

Return the minimum user and access context needed to render the application. Do not return raw tokens or provider claims.

```json
{
  "principal": { "id": "<identity-principal-uuid>", "displayName": "<display-name>" },
  "tenant": { "slug": "kedu-holdings", "displayName": "Kedu Holdings" },
  "application": { "key": "kedu-apartments" },
  "assignments": [
    { "roleKey": "apartments_caretaker", "scopeKey": "kedu-apartments.taveta-town", "scopeName": "Taveta Town" }
  ],
  "capabilities": ["apartments.care.tasks.read", "apartments.care.tasks.update"]
}
```

### `GET /staff`

Require `apartments.staff.read`. Return only the staff identities and assignments within the caller’s authorized scope. Support bounded pagination and filters. Mask or omit legacy Auth IDs from the response.

### `GET /staff/options`

Require `apartments.staff.invite` or `apartments.staff.assign_roles`. Return only active role definitions and scopes the caller may grant. The server filters roles by privilege-subset rules and limits scope choices to the caller’s effective scope.

### `POST /staff/invitations`

Require `apartments.staff.invite` and permission to assign the requested role at the requested scope. The first version accepts one role and one scope per invitation, matching the current Identity invitation model.

```json
{
  "email": "staff@example.com",
  "roleKey": "apartments_cleaner",
  "scopeKey": "kedu-apartments.chala-town",
  "validFrom": "2026-12-27T00:00:00Z",
  "validUntil": null,
  "reason": "Housekeeping coverage for Chala Town"
}
```

The server resolves role and scope IDs. It must not trust IDs merely because they were present in a request. The response returns the invitation ID and expiry. If the one-time acceptance link is returned, return it only in the creation response, never log it, and do not include it in later list responses. Current Identity invitation creation does not send email; the UI must not claim that it did.

### `POST /staff/{principalId}/assignments`

Require `apartments.staff.assign_roles`. The target principal must have an active Kedu Holdings membership. Create a new effective-dated role assignment and audit event. Do not mutate an old assignment to a different role; end it and create a new assignment.

```json
{
  "roleKey": "apartments_security",
  "scopeKey": "kedu-apartments.half-london",
  "effectiveFrom": "2026-12-27T00:00:00Z",
  "effectiveUntil": null,
  "reason": "Approved security assignment"
}
```

### `PATCH /staff/{principalId}/assignments/{assignmentId}`

Suspend or end an assignment with a required reason. Do not support hard deletion. Recheck the caller’s role and scope before changing it. A successful revocation must affect the next protected request even if the local projection is behind.

### `POST /api/internal/identity-sync/kedu-apartments/events`

This server-to-server endpoint receives outbox batches. It is not a browser endpoint. Require an HMAC-SHA256 signature over the exact request body, timestamp, and nonce using a dedicated secret stored only in server environments. Reject stale timestamps and reused nonces. Validate the integration key and exact Kedu Holdings tenant ID from server configuration. Insert events into `kedu_apartments_identity_sync_inbox`; return per-event `applied`, `stale`, or `already_received` results. Never return staff email addresses or raw tokens.

The outbox worker calls `kedu_identity_claim_apartments_sync_events`, posts a batch, then calls the matching ack RPC for successful event IDs. Use the retry RPC for network or validation failures. The worker must send a safe error code, not response bodies or credentials.

### Error behavior

- `401 unauthenticated`: no valid Identity session or access token.
- `403 denied`: the principal, role, permission, tenant, or property scope does not authorize the action.
- `404 unavailable`: return a masked response for a resource outside the caller’s scope.
- `409 conflict`: duplicate invitation or assignment conflict.
- `422 invalid_request`: invalid role, scope, date range, or body.
- `503 identity_unavailable`: current Identity authorization could not be checked. Do not fall back to the legacy role alone.

## Staff dashboard implementation

The UI template is `templates/kedu-apartments/StaffDashboard.jsx` with `StaffDashboard.module.css`. It is intentionally not registered as a Next.js route. Connect it only after the authenticated APIs above exist and pass authorization tests.

The screen provides a staff directory, a scoped invitation form, an assignment form, and a suspend action. Role and scope options come from `/staff/options`; they are not hard-coded as trusted access data. The form submits an email, role key, scope key, validity dates, and reason. The browser never submits the actor ID. After invitation creation, show the one-time link in a private copy panel and warn that email delivery is not configured. Role changes and suspensions require a reason and refresh the directory after success.

## Technical implementation sequence

1. **Keep the production access path unchanged.** Create a disposable target for each Supabase project. Confirm backups and recovery before schema work.
2. **Seed Identity catalog data.** Add the Kedu Apartments business-unit and three site scopes, application permissions, role definitions, and role-permission grants. Make migrations idempotent. Designate the first Apartments Administrator explicitly; the Identity Administrator role does not grant Apartments access.
3. **Apply and test the Identity outbox migration in a disposable Identity project.** Verify one insert, update, suspension, role change, role-permission change, and assignment revocation each create a versioned outbox event. Verify an external tenant creates no Kedu Apartments event.
4. **Apply and test the Apartments inbox migration in a disposable shared-data project.** Verify duplicate events, stale versions, out-of-order events, scope tombstones, and event payload validation. Keep the projection read-only to browser roles.
5. **Build the sync worker and signed inbox endpoint.** Add rate limits, replay checks, secret rotation, retries, lease expiry, health metrics, and dead-letter visibility. Keep sync projections non-authoritative for access.
6. **Build the Identity authorization adapter.** Extend the current Identity context to resolve role assignments, permission keys, and the full server-verified scope ancestry. Add an authorization decision helper for the requested Apartments resource.
7. **Add the legacy identity link.** Preserve existing Supabase Auth UUIDs. Link current staff only after proof of control or documented administrator verification. Never auto-link on email alone. Keep legacy IDs in historical rows.
8. **Create the staff APIs and connect the dashboard template.** Add invitation, role-assignment, suspension, staff-directory, and audit endpoints. Bind each operation to the current Identity principal and selected application scope.
9. **Add actor provenance for new writes.** Existing `created_by`, `verified_by`, `recorded_by`, and audit `actor_id` fields reference the shared project’s `auth.users`. Add Identity-principal actor fields without rewriting old values. Relax legacy `NOT NULL` constraints only after all write functions require a server-verified Identity actor.
10. **Test in shadow mode.** Compare the current staff decision to Identity’s decision without changing production authorization. Resolve all mismatches and perform positive and negative tests for every role.
11. **Cut over one property at a time.** Start with a test account and one low-risk site. Feature-flag the new path. Keep a rollback path that does not delete Identity mappings or historical data.
12. **Move caretaker, cleaner, and security operations to their own task tables.** Add scoped assignment, status transitions, privacy filtering, audit events, and role-specific UI. Do not grant these workers access to legacy finance or booking functions.

## Acceptance tests

- A valid Identity user without an Apartments assignment gets `403` and no Apartments data.
- A suspended membership or assignment is denied on the next request.
- A caretaker can update only assigned care tasks at assigned sites.
- A cleaner cannot retrieve booking contacts or payment records.
- Security can record and review only the permitted visitor and incident fields at assigned sites.
- A manager cannot grant a role with permissions they do not hold or at a scope they cannot administer.
- Finance can verify a payment only after separate evidence recording and a server-side Till reconciliation confirmation.
- An outbox retry does not duplicate a projection or audit operation. A stale event cannot overwrite a newer assignment state.
- Identity downtime causes a controlled `503`; the API never falls back to the old role table as the sole gate.
- Existing property, booking, payment, expense, and legacy Auth UUIDs remain unchanged after pilot cutover.
