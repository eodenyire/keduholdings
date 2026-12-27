import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../../../supabase/migrations/20261226092618_kedu_identity_foundation.sql', import.meta.url), 'utf8');
const bootstrapMigration = readFileSync(new URL('../../../supabase/migrations/20261226093615_kedu_identity_first_admin_bootstrap.sql', import.meta.url), 'utf8');
const aclHardeningMigration = readFileSync(new URL('../../../supabase/migrations/20261226093806_kedu_identity_bootstrap_state_acl_hardening.sql', import.meta.url), 'utf8');
const invitationMigration = readFileSync(new URL('../../../supabase/migrations/20261226143421_kedu_identity_invitations.sql', import.meta.url), 'utf8');
const authMethodsMigration = readFileSync(new URL('../../../supabase/migrations/20261226202018_kedu_identity_auth_methods.sql', import.meta.url), 'utf8');
const directoryMigration = readFileSync(new URL('../../../supabase/migrations/20261227221500_kedu_identity_admin_directory.sql', import.meta.url), 'utf8');
const tables = [
  'kedu_identity_tenants', 'kedu_identity_principals', 'kedu_identity_provider_identities',
  'kedu_identity_scopes', 'kedu_identity_memberships', 'kedu_identity_permissions',
  'kedu_identity_roles', 'kedu_identity_role_permissions', 'kedu_identity_role_assignments',
  'kedu_identity_invitations', 'kedu_identity_audit_events',
];

test('creates each Identity table with row-level security enabled', () => {
  for (const table of tables) {
    assert.match(migration, new RegExp(`create table if not exists public\\.${table}\\s*\\(`, 'i'), `missing ${table}`);
    assert.match(migration, new RegExp(`alter table public\\.${table} enable row level security`, 'i'), `RLS missing for ${table}`);
  }
});

test('grants no browser role access and defines no browser policies', () => {
  assert.match(migration, /revoke all on public\.kedu_identity_tenants[\s\S]+from public, anon, authenticated;/i);
  assert.doesNotMatch(migration, /create policy/i);
  assert.doesNotMatch(migration, /grant [^;]+ to (anon|authenticated)\b/i);
});

test('maps provider identities by issuer and subject, not email', () => {
  assert.match(migration, /unique \(issuer, subject\)/i);
  assert.doesNotMatch(migration, /^\s*(password|password_hash|refresh_token|access_token|recovery_code)\s+(text|varchar|bytea)\b/im);
});

test('stores only a one-way invitation token hash', () => {
  assert.match(migration, /token_hash text not null unique/i);
  assert.match(migration, /token_hash ~ '\^\[a-f0-9\]\{64\}\$'/i);
  assert.doesNotMatch(migration, /^\s*(invite_token|raw_token)\s+text\b/im);
});

test('protects audit events from update and delete', () => {
  assert.match(migration, /before update or delete on public\.kedu_identity_audit_events/i);
  assert.match(migration, /append-only/i);
  assert.match(migration, /grant select, insert on public\.kedu_identity_audit_events/i);
});

test('constrains role grants and invitation references to the same tenant', () => {
  assert.match(migration, /foreign key \(tenant_id, membership_id\)[\s\S]+references public\.kedu_identity_memberships\(tenant_id, id\)/i);
  assert.match(migration, /foreign key \(tenant_id, role_id\)[\s\S]+references public\.kedu_identity_roles\(tenant_id, id\)/i);
  assert.match(migration, /foreign key \(tenant_id, scope_id\)[\s\S]+references public\.kedu_identity_scopes\(tenant_id, id\)/i);
});

test('prevents audit events from referencing another tenant’s scope', () => {
  assert.match(migration, /constraint kedu_identity_audit_scope_requires_tenant check \(scope_id is null or tenant_id is not null\)/i);
  assert.match(migration, /foreign key \(tenant_id, scope_id\)[\s\S]+references public\.kedu_identity_scopes\(tenant_id, id\)/i);
});

test('restricts the one-time bootstrap state and function to the server role', () => {
  assert.match(bootstrapMigration, /create table if not exists public\.kedu_identity_bootstrap_state/i);
  assert.match(bootstrapMigration, /alter table public\.kedu_identity_bootstrap_state enable row level security/i);
  assert.match(bootstrapMigration, /revoke all on table public\.kedu_identity_bootstrap_state from public, anon, authenticated/i);
  assert.match(bootstrapMigration, /grant select on table public\.kedu_identity_bootstrap_state to service_role/i);
  assert.match(bootstrapMigration, /security definer[\s\S]+set search_path = pg_catalog/i);
  assert.match(bootstrapMigration, /grant execute on function public\.kedu_identity_bootstrap_first_admin[\s\S]+to service_role/i);
  assert.doesNotMatch(bootstrapMigration, /grant [^;]+ to (anon|authenticated)\b/i);
});

test('removes inherited server-role write grants from bootstrap state and indexes its references', () => {
  assert.match(aclHardeningMigration, /revoke all on table public\.kedu_identity_bootstrap_state from service_role/i);
  assert.match(aclHardeningMigration, /grant select on table public\.kedu_identity_bootstrap_state to service_role/i);
  assert.match(aclHardeningMigration, /kedu_identity_bootstrap_state_principal_idx/i);
  assert.match(aclHardeningMigration, /kedu_identity_bootstrap_state_membership_idx/i);
  assert.match(aclHardeningMigration, /kedu_identity_assignments_scope_idx/i);
  assert.doesNotMatch(aclHardeningMigration, /grant [^;]+\b(insert|update|delete)\b[^;]*kedu_identity_bootstrap_state/i);
});

test('makes the bootstrap atomic, exact-email, provider-neutral, scoped, and auditable', () => {
  assert.match(bootstrapMigration, /pg_advisory_xact_lock/i);
  assert.match(bootstrapMigration, /eodenyire@gmail\.com/i);
  assert.match(bootstrapMigration, /p_provider_key\s+is distinct from\s+'google'/i);
  assert.match(bootstrapMigration, /kedu_identity_scopes\s*\([^)]*scope_type[^)]*\)[\s\S]+values\s*\(v_tenant_id,\s*null,\s*'tenant'/i);
  assert.match(bootstrapMigration, /identity\.bootstrap\.completed/i);
  assert.match(bootstrapMigration, /kedu_identity_role_assignments/i);
  assert.match(authMethodsMigration, /kedu_identity_bootstrap_first_admin\(uuid,text,text,text,text\)/i);
  assert.match(authMethodsMigration, /kedu_identity_accept_invitation\(text,uuid,text,text,text\)/i);
  assert.match(authMethodsMigration, /replace\(v_definition, '''google''', '''supabase_auth'''\)/i);
  assert.match(authMethodsMigration, /pg_get_functiondef/i);
});

test('invitation lifecycle is atomic, server-only, email-bound, expiring, and auditable', () => {
  assert.match(invitationMigration, /kedu_identity_create_invitation/i);
  assert.match(invitationMigration, /kedu_identity_revoke_invitation/i);
  assert.match(invitationMigration, /kedu_identity_accept_invitation/i);
  assert.match(invitationMigration, /for update/i);
  assert.match(invitationMigration, /lower\(pg_catalog\.btrim\(p_email\)\) <> pg_catalog\.lower\(v_inv\.invitee_email\)/i);
  assert.match(invitationMigration, /status='expired'/i);
  assert.match(invitationMigration, /identity\.invite\.accepted/i);
  assert.match(invitationMigration, /identity\.invite\.revoked/i);
  assert.match(invitationMigration, /identity\.invite\.accept_denied/i);
  assert.match(invitationMigration, /revoke all on function public\.kedu_identity_accept_invitation[\s\S]+from public,anon,authenticated/i);
  assert.match(invitationMigration, /grant execute on function public\.kedu_identity_accept_invitation[\s\S]+to service_role/i);
  assert.doesNotMatch(invitationMigration, /grant [^;]+ to (anon|authenticated)\b/i);
});

test('grants email and password recovery permissions only to the scoped Identity administrator role', () => {
  assert.match(directoryMigration, /identity\.members\.email\.manage/i);
  assert.match(directoryMigration, /identity\.credentials\.reset/i);
  assert.match(directoryMigration, /where t\.slug = 'kedu-holdings'/i);
  assert.match(directoryMigration, /r\.role_key = 'identity_administrator'/i);
  assert.doesNotMatch(directoryMigration, /grant [^;]+ to (anon|authenticated)\b/i);
});

test('profile edits are atomic with audit, and admin audit actions are allowlisted and server-only', () => {
  assert.match(directoryMigration, /create or replace function public\.kedu_identity_admin_update_principal/i);
  assert.match(directoryMigration, /security definer\s+set search_path = pg_catalog/i);
  assert.match(directoryMigration, /identity\.member\.profile_updated/i);
  assert.match(directoryMigration, /insert into public\.kedu_identity_audit_events/i);
  assert.match(directoryMigration, /create or replace function public\.kedu_identity_admin_record_action/i);
  assert.match(directoryMigration, /identity\.credentials\.reset_link_requested/i);
  assert.match(directoryMigration, /revoke all on function public\.kedu_identity_admin_update_principal[\s\S]+from public, anon, authenticated/i);
  assert.match(directoryMigration, /grant execute on function public\.kedu_identity_admin_update_principal[\s\S]+to service_role/i);
  assert.match(directoryMigration, /grant execute on function public\.kedu_identity_admin_record_action[\s\S]+to service_role/i);
  assert.match(directoryMigration, /create or replace function public\.kedu_identity_sync_verified_email/i);
  assert.match(directoryMigration, /identity\.member\.email_verified/i);
  assert.match(directoryMigration, /grant execute on function public\.kedu_identity_sync_verified_email[\s\S]+to service_role/i);
  assert.doesNotMatch(directoryMigration, /auth\.users|password_hash|refresh_token/i);
});
