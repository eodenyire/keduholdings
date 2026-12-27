# Kedu Identity / Apartments live rollout facts

Observed through authenticated Supabase and Vercel project operations on 2026-12-27. This note intentionally contains no database credentials, secret values, or staff personal data.

## Project boundaries

- Dedicated Kedu Identity Supabase project: `ykelnvkbdsmmtqlppxex`.
- Shared Kedu Holdings / Apartments Supabase project: `hjvbuknlrtcwpjvdtdwk`.
- Both target projects report organization ID `vercel_icfg_jym8mDMMRLToJ4jEyyWMaIx1`.
- Kedu Technologies remains the technology/service owner, Kedu Holdings the first tenant/customer, and Kedu Apartments the first integrated business unit/application.
- No disposable Supabase branches could be created on the current Free plan. After the user directly authorized production changes, approved migrations were applied to the confirmed live projects.

## Identity project state

- Identity foundation, first-admin bootstrap, invitations, auth methods, permission-key/audit-key migrations, Apartments access catalog, staff mutations, and transactional outbox migrations are present in production.
- The repository root drafts `supabase/migrations/20261226212200_kedu_identity_permission_key_format.sql` and `supabase/migrations/20261226212800_kedu_identity_audit_event_key_format.sql` are already represented in live history with different recorded versions; do not apply either root draft again.
- The active `kedu-holdings` tenant has UUID `65fadef3-0aa3-435b-8ebb-7ad771d90f81`. Identity owns IAM/Auth; the Apartments integration receives only the Holdings tenant's scoped identity projection.
- The Identity outbox has RLS enabled with no direct client policies and service-side claim/ack/retry routines. The outbox preserves transactional event creation; triggers do not make network calls.
- The Identity dispatcher uses an out-of-band Vercel production environment configuration. Its worker bearer credential is stored as an encrypted Supabase Vault secret. Secret values are not recorded here.
- Production runtime extensions are enabled in the Identity project: `pg_cron` 1.6.4 and `pg_net` 0.20.4. A locked-down `SECURITY DEFINER` wrapper uses an empty search path, reads the worker credential from Vault, and is not executable by `PUBLIC`, `anon`, `authenticated`, or `service_role`. Active Supabase Cron job ID 1 invokes it once per minute.

## Shared Kedu Holdings / Apartments project state

- The base operations and integration schema migrations are present in production. The intended three property rows are `Chala Town`, `Taveta Town`, and `Half London`, with three property-to-Identity-scope mappings.
- The shared schema contains the identity projection/inbox, one-to-one legacy account crosswalk, work queue, security incidents, and append-only identity audit. Cross-project Identity principal IDs are not represented as local Auth foreign keys.
- Staff invitations/assignment/suspension and work/incident/legacy-link RPCs exist. The checked mutation/link RPCs are server-side only; bridge tables have RLS enabled and no client policies.
- No real caretaker, cleaner, security, or other staff account has been invited. No legacy account has been linked. Email is not used as a matching key.

## Production migrations and verification

- Existing approved live migrations: Identity `kedu_apartments_access_catalog` (`20261227052341`), `kedu_apartments_staff_mutations` (`20261227052409`), `kedu_apartments_sync_outbox` (`20261227052433`); shared project `kedu_apartments_operations` (`20261227052513`), `kedu_apartments_identity_sync_inbox` (`20261227052525`), and `kedu_apartments_staff_work_and_identity_bridge` (`20261227052553`).
- Newly applied additive production follow-ups: Identity outbox tenant FK index (`kedu_apartments_sync_outbox_tenant_index`) and runtime support (`kedu_apartments_sync_runtime`); shared Apartments work-item and incident property FK indexes (`kedu_apartments_property_fk_indexes`) and identity-audit legacy-user FK index (`kedu_apartments_audit_legacy_user_index`). Live catalog checks confirmed the new indexes, dispatcher function, and both extensions.
- Post-migration Supabase issue checks no longer report the integration-owned unindexed foreign keys. The new indexes appear in “unused index” advisories until matching workload uses them; this is expected during initial rollout.
- Supabase post-DDL issue checks also report pre-existing findings outside this integration, including the public Technologies enquiry `SECURITY DEFINER` RPC, mutable search paths on two Kwetu functions, and unindexed foreign keys in other Holdings applications. Those unrelated objects were not changed.
- Identity still reports leaked-password protection disabled. Current Supabase documentation states this Auth feature is Pro plan and above; the organization is Free. No upgrade or Auth-password change was made, consistent with the user's direction to handle security matters later.

## Sync scheduling and current cutover status

- Vercel Hobby Cron jobs are restricted to once per day, so the dispatcher uses the Identity project's `pg_cron` scheduler instead. The production Vercel project received production-only worker settings; the worker token is also stored in Identity Vault. No generated secret values are stored in this file.
- Supabase Cron supports recurring jobs from every second to once a year and recommends no more than eight concurrent jobs, each running under ten minutes. Supabase documents `pg_net` as beta. Its HTTP requests are asynchronous and begin after transaction commit; request headers are transiently present in the network request queue while in flight. These limitations were reviewed before using this route.
- Production commit `60d5e83` reached `READY` before dispatch. The initial 23 Identity snapshot events were acknowledged; the outbox now has 23 delivered and 0 pending. The Apartments inbox has 23 events and its projection has 23 entities; all 23 are `applied`, with none stale or otherwise unapplied.
- The initial `pg_net` response hit its 10-second client timeout, but the worker completed and acknowledged the full batch. A forward-only Identity migration, `kedu_apartments_sync_runtime_timeout`, raised the request timeout to 60 seconds. One later no-op probe returned an HTTP/2 framing error. The first scheduled run succeeded and its async HTTP response was 200 with `claimed: 0`, `acknowledged: 0`, and `retrying: 0`.
- Supabase Cron job ID 1 is active at `* * * * *`; its first recorded run succeeded. The schedule is currently idle between events and the Identity outbox has no pending events.
- Production checks returned 200 for `/` and `/OS/identity`. Unauthenticated POSTs to both internal sync routes returned 401; unauthenticated GETs returned 405 as expected for POST-only routes.
- Source references for the plan and implementation decisions: [Vercel Cron limits](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs); [Supabase Cron](https://supabase.com/docs/guides/cron); [Supabase pg_net](https://supabase.com/docs/guides/database/extensions/pg_net); [Supabase Vault](https://supabase.com/docs/guides/database/vault); [Supabase password security](https://supabase.com/docs/guides/auth/password-security).

## Isolated verification completed

- Local PostgreSQL tests passed for staff invitation audit atomicity, denied invitation no-partial-writes, ancestor-scope assignment, suspension audit, all three property mappings, task lifecycle/checklist enforcement, incident audit, legacy crosswalk uniqueness, dual-session proof, and append-only audit.
- A live staff-invitation RPC smoke test used the real first administrator, caretaker role, and Chala Town scope inside a transaction explicitly rolled back. No test invitation, audit event, account, or email persisted.
- A live work-queue RPC smoke test used a synthetic actor in a rollback-only transaction. Task creation, accept/start, incomplete-checklist denial, checklist update, and completion behaved as expected; test work items and audit rows were rolled back.
- Prior application checks passed: `npm test` 87/87, lint, typecheck, and production build. These checks used no real staff onboarding or legacy account data.


## Kedu People production schema (2026-12-27)

- After the user's explicit production authorization, additive migrations were applied only to Kedu Holdings (`hjvbuknlrtcwpjvdtdwk`): `kedu_people_timesheets_leave_payroll` (`20261227124049`) and `kedu_people_privilege_and_event_key_hardening` (`20261227124154`). Kedu Identity (`ykelnvkbdsmmtqlppxex`) was not changed.
- The migrations create nine tables: `kedu_people_staff_profiles`, `kedu_people_timesheets`, `kedu_people_timesheet_entries`, `kedu_people_leave_requests`, `kedu_people_salary_advance_requests`, `kedu_people_payroll_runs`, `kedu_people_payslips`, `kedu_people_payslip_items`, and `kedu_people_audit_events`. The pre-existing `kedu_apartments_staff_payroll_profiles` table is separate and was not modified.
- Live catalog verification confirmed RLS is enabled on all nine tables; each `anon`/`authenticated` policy is deny-all; service_role has only SELECT/INSERT on audit events and cannot UPDATE, DELETE, or TRUNCATE them; other new tables have the intended SELECT/INSERT/UPDATE/DELETE grants and no TRUNCATE. The audit event-key check uses literal dot-separated segments, and the immutable-audit trigger is installed. No rows were inserted.
- No disposable Supabase branch was available on the current Free plan. The migration was additive and directly authorized by the user; post-apply catalog checks verified the resulting security state.
- These are database tables only. There are no matching authenticated timesheet, leave, advance, payroll, or payslip APIs/UI, no payroll calculation or statutory-rule implementation, and no automatic disbursement. The tenant portal still lacks authenticated invoice/receipt workflows. Do not treat these migrations as delivering those user-facing features.
- The opt-in Playwright runner is checked in as a read-only test, but was not executed because secure administrator/staff/tenant test accounts and credentials are not configured in this workspace.


## GitHub and Vercel release (2026-12-27)

Commit `78c2751058849dc304584611059bb827796fec19` (`Add Kedu People schema and identity E2E verification`) was pushed to `eodenyire/keduholdings` on `main`. Vercel production deployment `dpl_FcWrvAs4CZ7bFPMpJjMYSuFF8Dhe` for the same SHA reached `READY` and received the `keduholdings.vercel.app` alias. Post-release HTTP checks returned 200 for `/` and `/OS/identity`; unauthenticated `/os/apartments-staff` and `/os/apartments-tenant` requests returned 307 redirects.
