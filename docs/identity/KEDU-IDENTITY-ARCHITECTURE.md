# Kedu Identity architecture

**Status:** Free pilot foundation with email/password sign-up, optional Google sign-in, verified first-admin bootstrap, and invitations; not production-ready or yet usable end to end
**Platform route:** `/OS/identity`
**API namespace:** `/api/os/identity/v1`

## Placement in Kedu OS

Kedu Identity runs inside the existing Kedu Holdings Next.js/Vercel platform. It is a dedicated Identity service area under Kedu OS, not a separate public application. It owns its routes, data model, policy module, provider adapter, tests, audit events, and release gates.

The same application origin does not make every route trusted. Public pages remain public. Identity and all protected OS actions must authenticate the request and authorize the actor on the server for every operation. The existing demo cookie is not an Identity credential. The Kedu Rides Auth system remains a separate client until a deliberate, tested migration connects it to Kedu Identity.

## Trust boundaries

```text
Browser
  -> Kedu OS route and API
  -> Identity authentication adapter
          -> dedicated Supabase Auth pilot project (separate from shared Kedu Holdings data)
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

A deny response must not reveal whether another tenant, user, role, or resource exists. UI controls are not security controls. A permission change cannot take effect based only on stale browser claims. The policy evaluator distinguishes the tenant UUID from its root-scope node UUID.

## Provider and protocol boundary

Supabase Auth is the selected initial provider. The Identity UI supports email/password sign-up and sign-in, optional Google OAuth sign-in through a fixed same-origin callback, and TOTP MFA enrollment/challenge. First-admin eligibility is restricted to a confirmed Supabase account with the exact authorized email `eodenyire@gmail.com`; the server also requires AAL2 before bootstrapping. Credential method is not authority: all access remains gated by the one-time bootstrap or a valid invitation.

The recommended operational boundary is a dedicated Supabase project for Kedu Identity, separate from Kedu Rides, with separate Auth users, data, keys, migrations, backup/restore and operations. The Free pilot project **Kedu Identity Pilot** is provisioned in `ap-south-1`; its foundation, one-time bootstrap, ACL hardening, and invitation lifecycle migrations are applied. No first-admin user, tenant, membership, role assignment, or audit record has been created. Identity-specific Vercel environment variables and email confirmation settings remain unconfigured, so authentication is unavailable in the current deployment. Google provider credentials are optional.

Kedu Technologies will continue benchmarking relevant identity products and standards for roadmap capabilities, security, tenant isolation, Kenya/Africa availability, data location, MFA, delegated administration, audit, enterprise SSO, SCIM, APIs, support, cost, and customer portability. SAML 2.0 federation, SCIM provisioning, passkeys, service/workload identities, user-managed tenant domains, and customer application self-service remain planned capabilities whose availability depends on provider choice, testing, support, and approved commercial packaging.

## Data access and database controls

All Identity data access is server-side through a dedicated data-access layer. It performs input validation, authentication, authorization, tenant filtering, and DTO minimization. Browser code must not query Identity tables directly.

Identity tables have default-deny browser grants, row-level security, referential constraints, uniqueness for provider subjects within issuer, tenant-scoped indexes, and migration tests. No policies are defined yet: with no browser grants and no policies, the tables remain default-deny while access contracts are still being built. The bootstrap-state table is readable by the server role only; direct server-role writes are revoked and all state creation goes through the atomic, security-definer bootstrap function. The server secret key remains server-only.

The Identity store is not coupled to unrelated public website, Kedu Rides, or Kwetu Connect data. The pilot is a separate Supabase project; the shared Kedu Holdings Supabase project remains unchanged. The Free Identity project is for staging/pilot only, not the production data store.

## Pilot configuration checklist

Email/password authentication does not require Google OAuth. The pilot still requires owner-configured app settings and email confirmation:

1. Enable Supabase Auth email/password sign-up and require email confirmation. Configure a reliable sender before broad rollout; Supabase's default email service is suitable only for limited pilot testing.
2. In the pilot Supabase Auth URL configuration, allow the exact pilot/preview application URL ending in `/OS/identity/auth/callback`.
3. Set `NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL`, `NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY`, and the server-only `KEDU_IDENTITY_SUPABASE_SECRET_KEY` only in the approved pilot/preview environment. Do not put the secret key in a `NEXT_PUBLIC_` variable or the browser bundle, and never use the shared Kedu Holdings project keys.
4. Register using `eodenyire@gmail.com`, confirm the email, and enroll/verify TOTP. After AAL2, the server automatically runs the one-time bootstrap. The database function independently enforces the provider-neutral Supabase Auth subject, serializes concurrent attempts, creates only the Kedu Holdings Identity tenant/root-scope membership and Identity-scoped administrator role, records an append-only audit event, and writes the one-time state row.
5. Google sign-in may be enabled separately by configuring a Google Web OAuth client and its Supabase provider credentials; it is not required for password sign-up or first-admin bootstrap.
6. Other confirmed sign-ups receive no Identity access unless a valid invitation is accepted. Keep email confirmation enabled and rely on the server-side invitation, tenant, scope, and MFA checks—not on hiding the sign-up button.

## API shape

The initial versioned API namespace is `/api/os/identity/v1`.

Implemented endpoints:

- `GET /me` — current principal, active tenant memberships, and minimal profile.
- `POST /bootstrap` — same-origin, session/MFA-verified, one-time initial administrator creation.
- `GET/POST /invitations` — authorized, scoped invitation listing, creation, and revocation.
- `POST /invitations/accept` — one-use token redemption after confirmed Supabase email and MFA verification.

Planned resources:

- `GET /tenants` — tenants the actor may administer or access.
- `GET /tenants/{tenantId}/members` — scoped directory search.
- `POST /tenants/{tenantId}/invitations` — create a narrowly scoped, expiring invitation.
- `POST /invitations/{token}/accept` — consume a valid invitation after provider identity verification.
- `PATCH /tenants/{tenantId}/members/{membershipId}` — suspend, reactivate, or update effective access with required reason.
- `GET /tenants/{tenantId}/roles` and `POST /tenants/{tenantId}/role-assignments` — manage approved role definitions and scoped assignments.
- `GET /tenants/{tenantId}/audit-events` — restricted, paginated, exportable audit history.
- `GET /health/identity` — non-secret readiness, provider reachability state, and migration version; no account enumeration.

Mutating requests require CSRF/origin protection appropriate to the session model, bounded bodies, schema validation, rate limits, idempotency where retries may duplicate side effects, and structured audit records. API design remains provisional until provider and operator requirements are approved.

## Live Kedu app integration boundaries

The completed read-only audit found different current account models. Kedu Apartments and Kedu Properties have real staff authorization; Kedu Rides has Supabase Auth accounts whose UUIDs are referenced by operational records; Kedu Fashion and Kedu Farms currently have public/demo-only account experiences rather than real staff/customer account backends. No live app was modified. Preserve existing IDs, records, booking/payment/ride/property data, and sign-in flows during any future integration. Migrate one service at a time through explicit, tested contracts; do not assign the Identity administrator role in any business application.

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
3. **Internal staff vertical slice:** configure pilot email confirmation and app keys (Google OAuth is optional), bootstrap the one verified first administrator, enroll TOTP, and test allow/deny, effective scope, revocation, and audit behavior.
4. **Operations and security:** add audit review, session/revocation controls, monitoring, backups, restore, rate limits, security review, and incident procedures.
5. **Kedu service integrations:** migrate one internal Kedu OS service at a time to Identity using scoped contracts. Migrate Kedu Rides only after compatibility and data-ownership review.
6. **External tenant pilot:** onboard one approved external organization in a non-production pilot; test isolation, SSO, delegated administration, export/deletion, and support.
7. **Commercial release:** publish approved plans, terms, limits, support, and subscription controls. Keep paid activation off until billing and support operate end to end.

## Current implementation boundary

The canonical `/OS/identity` route and lowercase redirect remain inside Kedu OS. The sign-in UI supports email/password sign-up and sign-in, optional Google OAuth, and TOTP; the fixed callback exchanges the Supabase PKCE code into server cookies. `GET /api/os/identity/v1/me` returns a minimal server-validated Identity context. The bootstrap endpoint revalidates the exact owner email, confirmed Supabase account, and AAL2, then invokes a database function callable only through the service role. That function is concurrency-safe and one-time, creates only a Kedu Holdings Identity root-scope administrator, and writes an append-only audit event. The authorization evaluator and its tests now use the distinct tenant root-scope ID.

The pilot database has the foundation, first-admin bootstrap, ACL hardening, and invitation lifecycle migrations applied; the provider-neutral auth-method migration is tracked separately. All 12 Identity tables have RLS enabled, no `PUBLIC`, `anon`, or `authenticated` table privileges were found, and the bootstrap-state table is read-only to `service_role`. The Supabase advisor currently reports only informational default-deny RLS and unused-index notices; the remaining indexes are not yet exercised by pilot traffic. No Identity user/tenant records or five-business integration has been created. Production contains the Identity code, but pilot app variables and email confirmation still need configuration before sign-in works. This is a tested pilot foundation, not a production-ready operational service.

### Invitation pilot implementation (deployed; awaiting Identity pilot app configuration)

Invitation management is implemented at `/OS/identity` and `GET/POST /api/os/identity/v1/invitations`; acceptance is at `/OS/identity/accept` and `POST /api/os/identity/v1/invitations/accept`. Create/revoke actions require a confirmed AAL2 session and server-resolved Identity permission/scope. Raw links contain a cryptographically random, one-use token, are displayed only once to an authorized inviter, and are never stored; the database stores only SHA-256. Links expire in seven days. Acceptance requires the signed-in, confirmed Supabase account email to match the invitation and MFA; the database transition/audit write is atomic. No email sender is configured; the inviter must copy and send the link securely. Migration `20261226143421_kedu_identity_invitations.sql` is applied only to the dedicated Free Identity pilot. The feature is deployed to Vercel Production, but sign-in and end-to-end invitation testing remain blocked until pilot app variables and email confirmation are configured.

After email confirmation and the pilot-only Vercel Preview environment have been configured, register `eodenyire@gmail.com`; complete email verification and TOTP, then the exact-email first-admin bootstrap runs automatically. Test: (1) invite a second test account with the least-privileged role and scope available, accept from that exact confirmed email after MFA; (2) try the link from a different confirmed email and confirm denial; (3) revoke a pending invitation and confirm denial; (4) accept once, then replay and confirm denial; (5) allow a link to expire and confirm denial; (6) try creation/revocation while signed out, without AAL2, without the invitation permission, and for an unassigned scope; (7) use an inactive/foreign-tenant role or scope and confirm it cannot be created. Review append-only audit entries for create, accepted, revoked, expired, and denied outcomes. Do not use real staff addresses for test accounts. Google OAuth may be enabled as an additional sign-in method but is not required for this pilot test.
