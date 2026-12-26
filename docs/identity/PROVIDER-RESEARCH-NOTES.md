# Identity provider research notes

**Reviewed:** 2026-12-26. This is a short provider-selection note, not a complete top-50 capability benchmark. Pricing and feature entitlements can change; verify the selected plan and region before provisioning.

## Decision in this project

The owner selected Supabase Auth. Recommended boundary: create a separate Supabase project for Kedu Identity, distinct from the existing Kedu Rides project, while keeping the user-facing application and route on `keduholdings.vercel.app/OS/identity`. This isolates Auth users, Identity tables, credentials, migrations, and operational settings. Kedu-owned tenant, membership, role, scope, authorization, and audit records remain in the Identity project. Rides accounts are not automatically merged; any later migration requires an explicit compatibility and ownership review.

## Official-source findings

- Supabase Auth documents password, magic-link, OTP, social sign-in, SAML SSO, MFA, and server-side SDK patterns. Its docs explain Auth uses the project Postgres database and integrates with RLS: <https://supabase.com/docs/guides/auth>
- Supabase's pricing page, reviewed on this date, lists Pro from $25/month, one micro compute instance covered by the included $10 credit, additional projects with their own compute cost, 100,000 included MAUs on Pro, and SAML/SSO MAU pricing. The same page says free projects can pause after one week of inactivity and have a limit of two active projects: <https://supabase.com/pricing>
- Auth0 Organizations documentation describes B2B organizations, members, organization roles, per-organization connections/branding, invitations, and organization-scoped APIs: <https://auth0.com/docs/manage-users/organizations>
- Auth0's official pricing page shows feature and plan gates for MFA, Organizations, enterprise connections, SSO and SCIM. It lists Essentials at $35/month and Professional at $240/month in the page reviewed; the B2B pricing/feature eligibility must be confirmed for an actual deployment: <https://auth0.com/pricing>
- ZITADEL's official docs describe OIDC, SAML, OAuth2, OTP/U2F/passkeys, multi-tenancy, audit history, and cloud/self-hosted deployment: <https://zitadel.com/docs>
- Keycloak's June 2024 announcement described its Organizations feature as an early CIAM/multi-tenancy capability; that announcement is dated and should not be treated as a current feature/GA assessment without checking versioned current docs: <https://www.keycloak.org/2024/06/announcement-keycloak-organizations>

## Implementation implications

Use a dedicated Identity environment-variable namespace, not the shared Kedu Rides Supabase settings. The browser may receive only the Identity project's public URL and publishable key. The Identity secret/service key must be server-only. Do not apply the migration or add production provider settings until a separate Identity Supabase project is provisioned and the owner approves the production data change. A full top-50 capability benchmark remains roadmap work for product scope and external subscriptions; it is not required to implement the internal-first Supabase Auth vertical slice.
