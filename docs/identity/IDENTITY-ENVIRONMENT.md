# Kedu Identity environment and project boundary

## Recommended boundary

Provision a dedicated Supabase project for Kedu Identity, separate from Kedu Rides. Keep the existing Kedu Holdings Next.js app and expose only `keduholdings.vercel.app/OS/identity` to users. This gives Identity a separate Auth user pool, database, keys, migration history, backup/restore and operational controls without adding another client-facing site. Identity records and Rides records must not share a project merely because both use Supabase. Identity-to-Rides integration should use a future, explicit, least-privilege interface.

A separate project has extra compute/plan cost and operating overhead. Supabase currently describes project-level compute and plan limits on its pricing page; confirm current pricing before provisioning. Do not create or upgrade a paid project without the owner's explicit approval.

## Environment variables

Configure these only after the dedicated project is provisioned and reviewed:

- `NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL`: project URL, public.
- `NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY`: publishable/anon key, public; it grants no table access under the current migration's revoked browser grants and absent browser policies.
- `KEDU_IDENTITY_SUPABASE_SECRET_KEY`: service-role/secret key, server-only. Never prefix it with `NEXT_PUBLIC_`, expose it to browser code, commit it, or reuse the Kedu Rides key.

Set the same Identity-specific values separately in local development and the appropriate Vercel environments, using the intended preview/production projects. This repository currently has no Identity-specific environment values configured. No values should be copied from the Rides configuration.

## Release gates before live use

1. Owner provisions and approves the dedicated Identity project and its plan/region.
2. Review the project’s Auth email confirmation, password policy, redirect URLs, rate limits, MFA options, SMTP deliverability, logging and retention.
3. Review and validate the Identity schema on a disposable project, then security-review it before applying anywhere persistent.
4. Bootstrap the first Kedu tenant and privileged admin through a controlled, audited, one-time server-side operation; do not seed a default admin or accept public registration.
5. Add invitation, revocation/offboarding, role/scope administration, audit review and tested recovery workflows before operational rollout.
6. Test tenant-isolation, CSRF/session handling, MFA enrollment/challenge, session revocation, backups/restoration, rate limiting and alerting.
7. Only then set production variables and deploy. None of these production gates has been completed by this code change.

## Implementation boundary today

The application now has an invite-only branded sign-in shell, Supabase Auth client wiring behind Identity-specific names, TOTP MFA enrollment/challenge UX, a server-side Auth user validation path, and default-deny Identity membership resolution. Without the new project, its environment values, approved schema, bootstrapped tenant/principals, and administrator lifecycle workflows, users cannot receive live Identity access. This is a secured foundation, not a production-ready operational identity service.
