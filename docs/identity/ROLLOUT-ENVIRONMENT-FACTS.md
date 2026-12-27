# Kedu Identity / Apartments live rollout facts

Observed through authenticated Supabase MCP read-only project/schema calls on 2026-12-27 (project organization `vercel_icfg_jym8mDMMRLToJ4jEyyWMaIx1`). This note intentionally contains no database credentials, user UUIDs, or secret values.

## Project boundaries

- Dedicated Kedu Identity Supabase project: `ykelnvkbdsmmtqlppxex`.
- Shared Kedu Holdings / Apartments Supabase project: `hjvbuknlrtcwpjvdtdwk`.
- Both target projects report the same organization ID above. No development branches existed at inspection time.
- Two disposable branches could not be created on the current plan. After explicitly reviewing the bypass risk and receiving the user's direct authorization, the exact approved migrations were applied to the confirmed live projects.

## Identity project state

- Migration history includes the Identity foundation, first-admin bootstrap, bootstrap ACL hardening, invitations, auth methods, permission-key format and audit-event-key format migrations.
- The repository root drafts `supabase/migrations/20261226212200_kedu_identity_permission_key_format.sql` and `supabase/migrations/20261226212800_kedu_identity_audit_event_key_format.sql` are already represented in the live history with different recorded versions; do not apply either root draft again.
- Live public schema contains the Identity tables. `kedu-holdings` is active and has the tenant/root scope, principal, membership, role assignment and first Identity administrator. Apartments scope and role catalog were not present at inspection time.
- Read-only `pg_get_functiondef` inspection found `kedu_identity_create_invitation` writes its original `identity.invite.created` audit event in the same function transaction. The web adapter nevertheless wrote a second Apartments audit row outside the transaction; new application invitation RPCs should include reason/audit once atomically rather than perform that separate insert.

## Shared Kedu Holdings / Apartments project state

- Its migration history did not include `supabase/migrations/20261222085000_kedu_apartments_operations.sql`.
- A bounded public catalog query returned no `kedu_apartment_staff_access` table and prior inspection found no public tables with names beginning `kedu_apartment` or `kedu_apartments`.
- The base operations SQL creates the property table with column `property_name` and seeds the current entries `Chala Town`, `Taveta Town`, and `Half London`; dependent migrations must join using `property_name`, not `name`.
- The base operations migration is not idempotent and includes property and inventory seeds. Its live history was absent and its target tables were absent during preflight; it was applied only after explicit user authorization to proceed without disposable branches.

## Required rollout gate

The Kedu Identity integration workflow normally requires disposable migration testing, verified targets, tested recovery, and production authorization before live DDL. Supabase returned a branch quote of **$0.01344 per branch per hour** (**$0.02688/hour for two branches**, or **$0.64512 for 24 hours**); the user approved the quote. Supabase rejected branch creation with `PaymentRequiredException: Branching is supported only on the Pro plan or above`; no branches were created and no branch charges accrued. The user then explicitly authorized direct production migration application without the platform-managed disposable branches. This was a conscious bypass of that test gate; local PostgreSQL does not reproduce Supabase Auth internals or live production data.

## Live migrations and onboarding verification

- Dedicated Identity project `ykelnvkbdsmmtqlppxex` (confirmed `ACTIVE_HEALTHY`): applied `kedu_apartments_access_catalog` (recorded version `20261227052341`), `kedu_apartments_staff_mutations` (`20261227052409`), and `kedu_apartments_sync_outbox` (`20261227052433`). The repository drafts' original timestamps are not the versions Supabase recorded; do not reapply them manually.
- Shared Holdings/Apartments project `hjvbuknlrtcwpjvdtdwk` (confirmed `ACTIVE_HEALTHY`): applied `kedu_apartments_operations` (`20261227052513`), `kedu_apartments_identity_sync_inbox` (`20261227052525`), and `kedu_apartments_staff_work_and_identity_bridge` (`20261227052553`). This includes the intended three property rows and three inventory seeds.
- Live postconditions: 4 active Apartments scopes; 6 active application roles; one explicit Apartments Admin assignment to the first Identity administrator; 3 active properties; 3 expected inventory rows; and 3 property-to-scope mappings. Invite/assign/suspend, work, incident, and legacy-link RPCs exist. Service-role grants are present and `authenticated` cannot execute the checked mutation/link RPCs; bridge tables have RLS enabled.
- A live staff invitation RPC smoke test succeeded using the real first administrator, caretaker role and Chala Town scope inside a transaction that was explicitly rolled back. No smoke-test invitation or audit event persisted; no staff account was created and no email was sent. Local SQL behavior tests remain synthetic.
- A live production work-queue RPC smoke test used a synthetic actor and Chala Town mapping inside a rollback-only transaction. Creation, accept/start, incomplete-checklist denial, checklist update and completion all behaved as expected; the work item and its audit events were rolled back. This validates database state transitions, not deployed Identity authorization or UI behavior.
- Enqueued **23** tenant-scoped snapshot events in the Identity outbox. A fresh bounded query confirmed **23 pending, 0 delivered**; delivery remains pending deployment configuration. No production app code was pushed or deployed.
- Supabase post-DDL issue checks: Identity reports leaked-password protection disabled (warning), RLS-without-policy informational findings (consistent with deny-by-default tables), and an unindexed outbox tenant foreign key. The shared project reports existing advisory findings including a public `SECURITY DEFINER` Technologies enquiry RPC and mutable search paths on two Kwetu functions, plus informational RLS/unindexed-FK findings. No unrelated issue was changed here. Remediation links: [password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection), [database linter](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), [SECURITY DEFINER linter](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [mutable search path linter](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable), and [unindexed foreign keys](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys).

## Isolated verification completed

- Locally replayed the Identity foundation migrations and applied the Apartments access catalog, transactional staff mutation RPCs, and sync outbox migration to an isolated PostgreSQL 16 test database. Synthetic tests passed for invitation audit atomicity, denied invitation no-partial-writes, ancestor-scope assignment, and suspension audit.
- Applied the shared Apartments operations/inbox/work-bridge chain locally. Synthetic tests passed for all three property-to-scope mappings; task creation, accept/start/checklist/complete; incomplete completion denial; work and security-incident audit; one-to-one legacy crosswalk conflict prevention; dual-session proof requirement; and append-only audit.
- Fixed invalid underscore-containing audit event keys in both new SQL integration migrations and aligned the application regression assertion.
- Application checks: `npm test` **87/87 passed**, `npm run lint` passed, `npm run typecheck` passed, and `npm run build` passed.
- These local tests used fictional records and minimal local Auth stubs. They verify database/application behavior but do not prove deployed UI or sync operation. The separate rolled-back live RPC smoke test verified the production permission/scope path without retaining test data.
