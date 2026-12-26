import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../../../supabase/migrations/20261226120000_kedu_identity_foundation.sql', import.meta.url), 'utf8');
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
