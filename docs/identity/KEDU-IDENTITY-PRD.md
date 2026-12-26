# Kedu Identity product requirements

**Status:** Initial Supabase Auth integration foundation; production environment and operations are not ready
**Owner:** Kedu Technologies
**Platform:** Kedu OS on the Kedu Holdings platform
**Route:** `/OS/identity` (canonical, exact casing; lowercase `/os/identity` redirects here)

## Product purpose

Kedu Identity is the shared identity, authentication, and access-management service for Kedu OS. Kedu Holdings will use it first for staff, administrators, and approved business partners. Kedu Technologies can later offer the same service to external organizations on a subscription basis.

Identity is a foundational Kedu Technologies service. It is not a Kedu Rides-only sign-in feature. The Rides Auth implementation is an integration that may be migrated to Kedu Identity after the shared service is ready.

## Platform decision

Kedu Identity lives inside the existing Kedu Holdings platform and is reached through `/OS/identity`. It has a dedicated service boundary inside the platform:

- Canonical UI route `/OS/identity`; lowercase `/os/identity` is a redirect alias.
- Versioned server API under `/api/os/identity`.
- Server-only Identity domain, policy, and provider-adapter modules.
- Identity-owned database tables and migrations with default-deny access.
- Shared Kedu OS organization, business-unit, site, and tenant identifiers.

The public website, Kedu OS demo identities, Kedu Rides customer accounts, and production Identity principals must remain distinct until an explicit migration is designed and tested. The fictional `/os` demo login is not an Identity provider.

## Product principles

1. Use the selected Supabase Auth service for password handling, MFA, session cryptography, and standards-based login. Kedu Identity owns its tenant model, account lifecycle, policy, entitlements, administration, and audit.
2. Keep provider integration replaceable. Model provider identities with stable `(issuer, subject)` identifiers. Do not use email as the permanent account key.
3. Separate authentication from authorization. A valid login does not itself grant business or tenant access.
4. Default-deny all tenant and organization access. Resolve permissions and organizational scope server-side on every protected operation.
5. Never expose provider secrets, service-role credentials, recovery secrets, or administrative tokens to browser code or logs.
6. Keep privileged changes traceable. Record actor, tenant, action, target, scope, time, reason, and correlation identifier in append-only audit events.
7. Build internal workflows first, while preserving tenant isolation and subscription entitlements for future external clients.
8. Continue benchmarking identity products and standards to shape the long-term feature set. Reuse patterns and standards; do not copy proprietary code, text, or branding.

## Initial internal release

The first operational release is invitation-only and intended for Kedu Holdings users. It should support:

- Bootstrap of the Kedu Holdings tenant through a controlled, one-time setup path.
- Invited user lifecycle: invite, accept, activate, suspend, reactivate, and offboard.
- One person with multiple memberships and roles across approved Kedu business units and sites.
- Role and permission assignments with group, entity, business-unit, and site scopes.
- MFA enforcement for platform administrators and other privileged roles, delegated to the selected provider.
- Session and access review controls, including prompt revocation after suspension or offboarding.
- Append-only security and administrative audit history.
- Operator-visible service, provider, and configuration readiness without displaying secrets.

There is no public self-registration for internal Kedu users. External tenants and paid subscriptions remain disabled until tenant lifecycle, isolation, support, billing, service terms, recovery, and operational readiness have passed release review.

## External client direction

The service model must permit multiple customer organizations. Each external tenant needs independently managed memberships, administrators, policies, domains, application registrations, audit access, data retention settings, and subscription entitlements. One tenant's users must not read or infer another tenant's identities, membership, audit events, applications, or policy data.

Subscription billing is a separate commercial capability. Identity must expose plan entitlements and usage measures through a documented interface, but it must not process payments or activate paid access until Kedu Technologies approves products, prices, terms, tax treatment, support, and billing operations.

## Enterprise capability roadmap

Capabilities to evaluate against relevant global providers and standards include:

- OIDC and OAuth 2.0 authorization, application registration, consent, scopes, claims, token lifecycle, and key rotation.
- SAML 2.0 federation and enterprise SSO.
- MFA policies, passkeys/WebAuthn, recovery, step-up authentication, and phishing-resistant methods.
- SCIM lifecycle provisioning and deprovisioning.
- Directory, user lifecycle, invitations, delegated tenant administration, groups, and membership reviews.
- RBAC plus scoped policy attributes, separation of duties, approval rules, and temporary access.
- Session inventory, revocation, risk signals, security alerts, and audit exports.
- Service identities, workload authentication, API credentials, and secret rotation.
- Tenant branding, verified domains, service configuration, availability, usage limits, and subscription entitlements.

These are product evaluation areas. They are not claims that every item belongs in the first release.

## Initial threat and privacy requirements

- No password storage or home-grown token-signing system in Kedu application code.
- No shared accounts. Each person has an individual identity and attributable membership.
- No relying on UI hiding, route names, email domains, or client-submitted tenant IDs for authorization.
- No cross-tenant access through guessed identifiers, search, pagination, exports, or audit queries.
- No privilege escalation from invitation acceptance, role names, stale claims, or suspended sessions.
- Do not log passwords, access tokens, refresh tokens, recovery codes, secrets, or unnecessary personal data.
- Minimize personal data and define notice, retention, access, correction, deletion, export, and incident workflows before real user onboarding.
- Review the production design with Kedu's appointed privacy/security owner against applicable Kenya and target-market requirements.

## Release gates

A release may be called production-ready only after all applicable evidence is recorded:

1. Provider and architecture decisions are approved, including data location, availability, backup, recovery, and support.
2. Production and non-production environments use separate credentials and data.
3. Tenant isolation, authorization, session invalidation, MFA enforcement, and audit behavior pass automated positive and negative tests.
4. Security review covers the threat model, webhooks, redirects, rate limits, brute-force protection, recovery, secrets, and incident response.
5. Backup restoration, logging, monitoring, alert ownership, support process, and rollback are exercised.
6. Internal onboarding and offboarding are tested with named Kedu owners and least-privilege scopes.
7. Public self-service, external tenant creation, and paid subscriptions remain disabled until separate commercial and operational approval.
8. A reviewed code change is deployed through the approved Vercel process. No production deployment is implied by a local implementation or preview.

## Current repository state

The existing `/os` role-management experience is a fictional demo backed by hard-coded demo accounts and browser-local state. Kedu Rides has a separate Supabase Auth integration for rider workflows. Neither is the shared Kedu Identity service. Kedu Identity now has branded invite-only sign-in, Supabase Auth client wiring behind separate Identity environment names, a TOTP MFA flow, server-validated sessions, and default-deny active-membership resolution. A dedicated Identity Supabase project is recommended but not provisioned; no Identity environment values, tenant bootstrap, admin/invitation/offboarding workflow, audit writer/reviewer, or operational records exist. The schema is unapplied and production access is not ready. See `docs/identity/IDENTITY-ENVIRONMENT.md` for setup and release gates.
