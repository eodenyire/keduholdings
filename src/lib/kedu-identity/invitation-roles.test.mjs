import test from 'node:test';
import assert from 'node:assert/strict';
import {
  groupRolesForInvitation,
  isAdministratorRole,
  isTenantRole,
  pickDefaultInvitationRole,
  pickDefaultInvitationScope,
  roleOptionLabel,
} from './invitation-roles.mjs';

// Server order is alphabetical by display name, which is exactly how the
// administrator roles used to become the silent default.
const roles = [
  { id: 'r-admin', role_key: 'apartments_admin', display_name: 'Apartments Administrator' },
  { id: 'r-caretaker', role_key: 'apartments_caretaker', display_name: 'Caretaker' },
  { id: 'r-cleaner', role_key: 'apartments_cleaner', display_name: 'Cleaner' },
  { id: 'r-identity-admin', role_key: 'identity_administrator', display_name: 'Kedu Identity Administrator' },
  { id: 'r-manager', role_key: 'apartments_manager', display_name: 'Apartments Manager' },
  { id: 'r-tenant', role_key: 'apartments_tenant', display_name: 'Apartments Tenant' },
];

test('classifies tenant, staff, and administrator roles by key', () => {
  assert.equal(isTenantRole(roles.find((r) => r.id === 'r-tenant')), true);
  assert.equal(isTenantRole(roles.find((r) => r.id === 'r-caretaker')), false);
  assert.equal(isAdministratorRole(roles.find((r) => r.id === 'r-admin')), true);
  assert.equal(isAdministratorRole(roles.find((r) => r.id === 'r-identity-admin')), true);
  assert.equal(isAdministratorRole(roles.find((r) => r.id === 'r-manager')), false);
  assert.equal(isAdministratorRole(roles.find((r) => r.id === 'r-tenant')), false);
});

test('never defaults a new invitation to an administrator role', () => {
  assert.equal(pickDefaultInvitationRole(roles), 'r-tenant');
  const staffOnly = roles.filter((r) => r.id !== 'r-tenant');
  assert.equal(pickDefaultInvitationRole(staffOnly), 'r-caretaker');
  const adminsOnly = roles.filter((r) => isAdministratorRole(r));
  // Apartments administrator is less privileged than the identity-wide one.
  assert.equal(pickDefaultInvitationRole(adminsOnly), 'r-admin');
  assert.equal(pickDefaultInvitationRole([]), '');
});

test('keeps an explicit administrator choice instead of overriding it', () => {
  assert.equal(pickDefaultInvitationRole(roles, 'r-identity-admin'), 'r-identity-admin');
  assert.equal(pickDefaultInvitationRole(roles, 'r-manager'), 'r-manager');
  assert.equal(pickDefaultInvitationRole(roles, 'missing-role'), 'r-tenant');
});

test('groups roles as Tenants, Staff, then Administrators', () => {
  const groups = groupRolesForInvitation(roles);
  assert.deepEqual(groups.map((g) => g.label), ['Tenants', 'Staff', 'Administrators']);
  assert.deepEqual(groups[0].roles.map((r) => r.id), ['r-tenant']);
  assert.deepEqual(groups[2].roles.map((r) => r.id), ['r-admin', 'r-identity-admin']);
  assert.deepEqual(groupRolesForInvitation([]), []);
});

test('labels administrator options so their scope is unmistakable', () => {
  assert.match(roleOptionLabel(roles.find((r) => r.id === 'r-identity-admin')), /identity administration only/);
  assert.match(roleOptionLabel(roles.find((r) => r.id === 'r-admin')), /full Apartments access/);
  assert.equal(roleOptionLabel(roles.find((r) => r.id === 'r-tenant')), 'Apartments Tenant');
});

test('prefers the business-unit scope over the tenant root', () => {
  const scopes = [
    { id: 's-tenant', scope_type: 'tenant' },
    { id: 's-business', scope_type: 'business_unit' },
    { id: 's-site', scope_type: 'site' },
  ];
  assert.equal(pickDefaultInvitationScope(scopes), 's-business');
  assert.equal(pickDefaultInvitationScope(scopes, 's-site'), 's-site');
  assert.equal(pickDefaultInvitationScope([{ id: 's-tenant', scope_type: 'tenant' }]), 's-tenant');
  assert.equal(pickDefaultInvitationScope([]), '');
});
