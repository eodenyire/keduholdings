# Kedu Identity architecture

**Status:** Initial Supabase Auth integration foundation; not production-ready
**Platform route:** `/OS/identity`
**API namespace:** `/api/os/identity`

## Placement in Kedu OS

Kedu Identity runs inside the existing Kedu Holdings Next.js/Vercel platform. It is a dedicated Identity service area under Kedu OS, not a separate public application. It owns its routes, data model, policy module, provider adapter, tests, audit events, and release gates.

The same application origin does not make every route trusted. Public pages remain public. Identity and all protected OS actions must authenticate the request and authorize the actor on the server for every operation. The existing demo cookie is not an Identity credential. The Kedu Rides Auth system remains a separate client until a deliberate, tested migration connects it to Kedu Identity.

## Trust boundaries

```text
Browser
  -> Kedu OS route and API
  -> Identity authentication adapter
          -> dedicated Supabase Auth project (selected; not yet provisioned)
      -> Identity policy service
          -> tenant, membership, role, permission and scope data
      -> append-only audit writer
      -> Kedu OS service integrations through versioned contracts
```

The browser receives only the minimum profile and access result needed by its screen. It never receives provider client secrets, service credentials, refresh tokens, recovery secrets, signing keys, or unrestricted database credentials.

A trusted provider handles credential verification, MFA, WebAuthn/passkeys, session cryptography, recovery, and standards flows. Kedu Identity resolves the provider subject to a Kedu principal, checks active tenant membership, evaluates action and scope, then records sensitive decisions. Kedu application code does not implement a password database or custom token issuer.

## Domain model

- **Tenant:** a customer or internal organization boundary. Kedu Holdings is the initial internal tenant.
- **Principal:** a person or machine identity represented inside Kedu Identity. A principal can have memberships in more than one tenant where explicitly approved.
- **Provider identity:** an immutable `(issuer, subject)` mapping to a principal. Email is a verified contact attribute, not the permanent key.
- **Membership:** active, invited, suspended, or ended access for a principal in a tenant.
- **Scope node:** a tenant-owned hierarchy node such as a group, legal entity, business unit, site, or department. A marketing label is not automatically a legal entity.
- **Role:** a named permission bundle owned by a tenant or controlled by the platform.
- **Permission:** a stable action identifier, such as `identity.members.read` or `identity.roles.assign`.
- **Assignment:** a role granted to one active membership at a specific scope and effective time range.
- **Invitation:** a one-use, expiring, hashed invitation credential bound to a tenant, address, and intended access process.
- **Audit event:** an append-only record of security and administrative actions. It excludes raw credentials and unnecessary personal data.
- **Application registration:** a future Kedu service/client record with exact redirect and logout URIs, granted scopes, environment, owner, and lifecycle.

Authentication identities, authorization memberships, and operating records remain separate concepts. Removing or suspending a membership must not silently erase the audit history or ownership history.

## Authorization evaluation

Each protected server operation follows this sequence:

1. Validate the provider session and its issuer, audience, signature, expiry, and required authentication assurance using a maintained provider library.
2. Resolve the stable provider subject to a Kedu principal. Reject unknown, suspended, or disabled principals.
3. Resolve an active membership in the requested tenant. Do not trust a browser-supplied tenant, role, membership, or scope value.
4. Load the role permissions and effective scope assignment from server-controlled data.
5. Evaluate the requested action against the target resource's tenant and verified scope ancestry.
6. Apply the same tenant and scope to database reads and writes. Fail closed if ancestry, role, policy, or provider data is incomplete.
7. Write an audit event for sensitive access and every administrative mutation, including actor, tenant, action, target, scope, reason, time, and correlation ID.

A deny response must not reveal whether another tenant, user, role, or resource exists. UI controls are not security controls. A permission change cannot take effect based only on stale browser claims.

## Provider and protocol boundary

The owner selected Supabase Auth. The current adapter uses Supabase Auth session validation, password sign-in, TOTP MFA enrollment/challenge UX, and an Identity-only project configuration namespace. The provider adapter must not leak provider-specific claims into business modules without normalization. A broader capability benchmark remains product roadmap work; it does not change the current provider decision.

Supabase Auth is the selected initial provider. The recommended operational boundary is a dedicated Supabase project for Kedu Identity, separate from Kedu Rides, with separate Auth users, data, keys, migrations, backup/restore and operations. The project has not been provisioned or approved for paid use. Kedu Technologies will continue benchmarking relevant identity products and standards for roadmap capabilities, security, tenant isolation, Kenya/Africa availability, data location, MFA, delegated administration, audit, enterprise SSO, SCIM, APIs, support, cost, and customer portability.

SAML 2.0 federation, SCIM provisioning, passkeys, service/workload identities, user-managed tenant domains, and customer application self-service are planned capabilities. Their availability depends on provider choice, testing, support, and approved commercial packaging.

## Data access and database controls

All Identity data access is server-side through a dedicated data-access layer. It performs input validation, authentication, authorization, tenant filtering, and DTO minimization. Browser code must not query Identity tables directly.

Identity tables must have default-deny grants, row-level security where supported, referential constraints, uniqueness for provider subjects within issuer, tenant-scoped indexes, and migration tests. If a privileged server key bypasses database row-level security, every operation must still pass through the Identity policy service. Such a key is confined to server-only code and is never the default authorization mechanism.

The Identity store must not be coupled to unrelated public website, Kedu Rides, or Kwetu Connect data. Use the dedicated Identity Supabase project rather than the Rides project; project creation, plan/region approval, environment configuration, and migration application remain pending. See `docs/identity/IDENTITY-ENVIRONMENT.md`. No production project is provisioned by this change.

## API shape

The initial versioned API namespace is `/api/os/identity/v1`. Proposed resources:

- `GET /me` — current principal, active tenant memberships, and minimal profile.
- `GET /tenants` — tenants the actor may administer or access.
- `GET /tenants/{tenantId}/members` — scoped directory search.
- `POST /tenants/{tenantId}/invitations` — create a narrowly scoped, expiring invitation.
- `POST /invitations/{token}/accept` — consume a valid invitation after provider identity verification.
- `PATCH /tenants/{tenantId}/members/{membershipId}` — suspend, reactivate, or update effective access with required reason.
- `GET /tenants/{tenantId}/roles` and `POST /tenants/{tenantId}/role-assignments` — manage approved role definitions and scoped assignments.
- `GET /tenants/{tenantId}/audit-events` — restricted, paginated, exportable audit history.
- `GET /health/identity` — non-secret readiness, provider reachability state, and migration version; no account enumeration.

All mutating requests require CSRF/origin protection appropriate to the session model, bounded bodies, schema validation, rate limits, idempotency where retries may duplicate side effects, and structured audit records. API design is provisional until provider and operator requirements are approved.

## Operational requirements

- Separate provider credentials and data between development, preview, and production.
- Protect preview deployments and use non-production providers and fixtures.
- Publish a key and secret rotation procedure, incident contacts, and recovery runbook.
- Track authentication failures, invitation delivery and acceptance, provisioning errors, revocations, tenant-policy denials, and provider latency without logging credentials or sensitive claims.
- Define availability, recovery objectives, backup retention, deletion rules, security response, and support coverage before external subscriptions.
- Exercise backup restoration and provider outage behavior before production access.
- Use an approved email/SMS provider for invitations and recovery only after sender identity, templates, consent, rate limits, and delivery monitoring are configured.

## Delivery sequence

1. **Design and benchmark:** settle the product feature set, threat model, provider, data boundary, environment model, and owner/admin bootstrap method.
2. **Platform foundation:** implement tenant/principal/provider-subject/membership/scope/role/permission/assignment/audit schema and fail-closed policy tests.
3. **Internal staff vertical slice:** configure the provider, invite one internal administrator, assign one site-scoped role, verify allow and deny cases, suspend the account, and prove access revocation.
4. **Operations and security:** add audit review, session/revocation controls, monitoring, backup, restore, rate limits, security review, and incident procedures.
5. **Kedu service integrations:** migrate one internal Kedu OS service at a time to Identity using scoped claims and versioned authorization contracts. Migrate Kedu Rides only after compatibility and data ownership review.
6. **External tenant pilot:** onboard one approved external organization in a non-production pilot; test isolation, SSO, delegated administration, export/deletion, and support.
7. **Commercial release:** publish approved plans, terms, limits, support and subscription controls. Keep paid activation off until billing and support operate end to end.

## Current implementation boundary

The canonical `/OS/identity` route renders an invite-only branded sign-in; lowercase `/os/identity` redirects to it. Identity-specific browser/server Auth clients provide password sign-in, TOTP enrollment/challenge UX, server-validated Supabase sessions, MFA assurance checks, and default-deny lookup of provider subject, active principal, valid membership, and active tenant. The versioned `GET /api/os/identity/v1/me` endpoint returns only the current authorized principal and active memberships, uses generic deny responses, and disables caching. The pure authorization evaluator now follows the schema's separate membership, role, assignment, scope, and effective-time fields; it has positive and negative unit coverage but is not yet wired to administrative mutations. The provider-neutral schema defines tenant, principal, provider-subject, scope, membership, role, assignment, invitation, and append-only audit records, with RLS enabled and no browser grants. The SQL has not been applied or validated against PostgreSQL; no Identity project, environment values, tenant bootstrap, invitation/admin lifecycle, audit writer/reviewer, or live account exists. This remains an implementation foundation, not a production-ready operational service.
