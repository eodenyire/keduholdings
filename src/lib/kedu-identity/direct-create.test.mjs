import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(
  new URL('../../../supabase/migrations/20261227172000_kedu_identity_admin_create_identity.sql', import.meta.url),
  'utf8',
);
const server = readFileSync(new URL('./server.js', import.meta.url), 'utf8');
const route = readFileSync(
  new URL('../../app/api/os/identity/v1/invitations/route.js', import.meta.url),
  'utf8',
);
const manager = readFileSync(
  new URL('../../app/os/identity/InvitationManager.jsx', import.meta.url),
  'utf8',
);
const identityPage = readFileSync(
  new URL('../../app/os/identity/IdentityPage.jsx', import.meta.url),
  'utf8',
);

test('direct-create RPC is service-role only and creates the full identity atomically', () => {
  assert.match(migration, /create or replace function public\.kedu_identity_admin_create_identity/i);
  assert.match(migration, /security definer[\s\S]+set search_path = pg_catalog/i);
  assert.match(migration, /revoke all on function public\.kedu_identity_admin_create_identity[\s\S]+from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.kedu_identity_admin_create_identity[\s\S]+to service_role/i);
  assert.doesNotMatch(migration, /grant [^;]+ to (anon|authenticated)\b/i);
  assert.match(migration, /insert into public\.kedu_identity_principals/i);
  assert.match(migration, /insert into public\.kedu_identity_provider_identities/i);
  assert.match(migration, /insert into public\.kedu_identity_memberships[\s\S]+'active'/i);
  assert.match(migration, /insert into public\.kedu_identity_role_assignments/i);
  // Event key must satisfy kedu_identity_audit_event_key_format
  // (^[a-z][a-z0-9]*([.][a-z][a-z0-9]*){1,6}$): no underscores.
  assert.match(migration, /identity\.principal\.createdbyadmin/i);
  assert.doesNotMatch(migration, /identity\.principal\.created_by_admin/i);
  assert.match(migration, /insert into public\.kedu_identity_audit_events/i);
});

test('direct-create RPC validates tenant, role, scope and rejects duplicate identities', () => {
  assert.match(migration, /kedu_identity_tenants[\s\S]+status = 'active'/i);
  assert.match(migration, /kedu_identity_roles[\s\S]+status = 'active'/i);
  assert.match(migration, /kedu_identity_scopes[\s\S]+status = 'active'/i);
  assert.match(migration, /raise exception 'An identity already exists/i);
  assert.match(migration, /p_provider_key is distinct from 'supabase_auth'/i);
});

test('server direct-create requires verified admin, grant coverage and rollback on RPC failure', () => {
  assert.match(server, /createIdentityForCurrentSession/);
  assert.match(server, /currentVerifiedSession\(\)/);
  assert.match(server, /invitationAuthority\(session, tenantId, 'identity\.invites\.create'\)/);
  assert.match(server, /actorScopeCoverage\(session, tenantId, authority\)/);
  assert.match(server, /coverage\.coveredIds\.has\(scopeId\)/);
  assert.match(server, /coverage\.canGrantRoleAt/);
  assert.match(server, /return canGrantAt\(targetPerms, scopeId\)/);
  assert.match(server, /password\.length < 12/);
  assert.match(server, /cleanReason\.length < 5/);
  assert.match(server, /auth\.admin\.createUser/);
  assert.match(server, /kedu_password_change_required: true/);
  assert.match(server, /kedu_identity_admin_create_identity/);
  assert.match(server, /auth\.admin\.deleteUser\(authUserId\)/);
  assert.match(server, /type: 'signup'/);
  assert.doesNotMatch(server, /createIdentityForCurrentSession[\s\S]{0,4000}type: 'invite'/);
});

test('API route exposes a distinct create_identity action with a duplicate response', () => {
  assert.match(route, /action === 'create_identity'/);
  assert.match(route, /createIdentityForCurrentSession/);
  assert.match(route, /identity_already_exists/);
  assert.match(route, /content-length/);
});

test('admin UI offers direct creation alongside invitations', () => {
  assert.match(manager, /Create account directly/);
  assert.match(manager, /Send invitation/);
  assert.match(manager, /action: 'create_identity'/);
  assert.match(manager, /Temporary password/);
  assert.match(manager, /Reason for creating this account/);
  assert.match(manager, /change it and set up an authenticator on first sign-in/);
  // Failures must surface the specific reason, not a generic message.
  assert.match(manager, /identity_already_exists: 'An account or identity already exists/);
  assert.match(manager, /invalid_request: 'Some details are not valid/);
  assert.match(manager, /access_denied: 'Your administrator session is not permitted/);
  assert.match(manager, /identity_unavailable: 'Identity service is temporarily unavailable/);
  assert.match(manager, /role_label \|\| roleById\.get\(invite\.role_id\)/);
});

test('first sign-in forces a password change before MFA or access', () => {
  assert.match(identityPage, /kedu_password_change_required === true/);
  assert.match(identityPage, /change_password/);
  assert.match(identityPage, /auth\.updateUser\(\{ password: newPassword, data: \{ kedu_password_change_required: false \} \}\)/);
  assert.match(identityPage, /Change your temporary password/);
});

const secondRoleMigration = readFileSync(
  new URL('../../../supabase/migrations/20261227174000_kedu_identity_admin_create_identity_second_role.sql', import.meta.url),
  'utf8',
);

test('direct-create can grant an optional second role at the same scope', () => {
  assert.match(secondRoleMigration, /p_second_role_id uuid default null/i);
  assert.match(secondRoleMigration, /p_second_role_id = p_role_id/i);
  assert.match(secondRoleMigration, /if p_second_role_id is not null then[\s\S]+insert into public\.kedu_identity_role_assignments/i);
  assert.match(secondRoleMigration, /'second_role_id', p_second_role_id/i);
  // Grants are applied by name lookup (DO block) so no fragile
  // hand-typed argument list is needed.
  assert.match(secondRoleMigration, /revoke all on function %s from public, anon, authenticated/i);
  assert.match(secondRoleMigration, /grant execute on function %s to service_role/i);
  assert.match(secondRoleMigration, /p\.pronargs = 10/i);
  assert.match(server, /secondRoleId/);
  assert.match(server, /p_second_role_id: cleanSecondRoleId/);
  assert.match(server, /secondRoleLabel/);
  assert.match(route, /secondRoleId: body\.secondRoleId/);
  assert.match(manager, /Second role \(optional\)/);
  assert.match(manager, /secondRoleId: secondRoleId \|\| null/);
  assert.match(manager, /plus \$\{created\.secondRoleLabel\}/);
});

test('tenant self-service role is grantable by an identity administrator without tenant permissions', () => {
  // Regression: the Apartments Tenant role carries tenant-only
  // permissions (apartments.tenant.portal/.maintenance) that no staff
  // or identity-admin role holds, so strict permission containment
  // filtered it out of the role picker entirely ("Select role" only).
  assert.match(server, /APARTMENTS_TENANT_ROLE_KEY/);
  assert.match(server, /function canGrantRoleAt\(roleKey, targetPerms, scopeId\)/);
  assert.match(server, /roleKey === APARTMENTS_TENANT_ROLE_KEY\) return coverageHasInviteAt\(scopeId\)/);
  assert.match(server, /permissionsCovering\(scopeId\)\.has\('identity\.invites\.create'\)/);
  // All other roles keep strict containment, and every grant path
  // (options list, invitation, direct-create primary + second role)
  // goes through canGrantRoleAt.
  assert.match(server, /return canGrantAt\(targetPerms, scopeId\)/);
  assert.match(server, /coverage\.canGrantRoleAt\(role\.role_key, keys, scope\.id\)/);
  assert.match(server, /coverage\.canGrantRoleAt\(role\.role_key,/);
  assert.match(server, /coverage\.canGrantRoleAt\(second\.role_key,/);
});
