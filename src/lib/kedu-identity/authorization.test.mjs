import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeIdentityAction } from './authorization.mjs';

const now = '2026-12-26T12:00:00.000Z';
const TENANT_ID = 'tenant-uuid-1';
const TENANT_ROOT_SCOPE_ID = 'tenant-root-scope-uuid-1';
const context = {
  principalId: 'person-1',
  principalStatus: 'active',
  tenant: { id: TENANT_ID, status: 'active' },
  action: 'identity.members.read',
  now,
  resource: {
    tenantId: TENANT_ID,
    type: 'site',
    id: 'taveta-shop',
    status: 'active',
    ancestors: [
      { type: 'business_unit', id: 'kedu-retail', tenantId: TENANT_ID, status: 'active' },
      { type: 'tenant', id: TENANT_ROOT_SCOPE_ID, tenantId: TENANT_ID, status: 'active' },
    ],
  },
  memberships: [{
    id: 'membership-1', principalId: 'person-1', tenantId: TENANT_ID, status: 'active',
    validFrom: '2026-01-01T00:00:00.000Z', validUntil: null,
  }],
  roles: [{
    id: 'role-1', tenantId: TENANT_ID, roleKey: 'site_admin', status: 'active',
    permissions: ['identity.members.read'],
  }],
  assignments: [{
    id: 'assignment-1', tenantId: TENANT_ID, membershipId: 'membership-1',
    roleId: 'role-1', scopeId: 'taveta-shop', scopeType: 'site', scopeStatus: 'active',
    status: 'active', effectiveFrom: '2026-01-01T00:00:00.000Z', effectiveUntil: null,
  }],
};

const decision = (overrides = {}) => authorizeIdentityAction({ ...context, ...overrides });

test('allows an active principal with a permission on an exact site assignment', () => {
  assert.deepEqual(decision(), { allowed: true, reason: 'granted' });
});

test('allows a business-unit assignment only for a descendant site in the same tenant', () => {
  const assignment = { ...context.assignments[0], scopeType: 'business_unit', scopeId: 'kedu-retail' };
  assert.equal(decision({ assignments: [assignment] }).allowed, true);
  assert.equal(decision({ assignments: [{ ...assignment, scopeId: 'kedu-properties' }] }).allowed, false);
});

test('allows an active tenant-scoped assignment only at the distinct tenant root scope', () => {
  const assignment = { ...context.assignments[0], scopeType: 'tenant', scopeId: TENANT_ROOT_SCOPE_ID };
  assert.equal(decision({ assignments: [assignment] }).allowed, true);
  assert.equal(decision({ assignments: [{ ...assignment, scopeId: TENANT_ID }] }).allowed, false);
  assert.equal(decision({ assignments: [{ ...assignment, scopeId: 'another-root-scope' }] }).allowed, false);
});

test('denies a role without the requested permission or a role from another tenant', () => {
  assert.equal(decision({ action: 'identity.roles.assign' }).allowed, false);
  assert.equal(decision({ roles: [{ ...context.roles[0], tenantId: 'another-tenant' }] }).allowed, false);
});

test('denies tenant mismatches, inactive principals, and inactive tenants', () => {
  assert.equal(decision({ resource: { ...context.resource, tenantId: 'another-tenant' } }).allowed, false);
  assert.equal(decision({ principalStatus: 'suspended' }).allowed, false);
  assert.equal(decision({ tenant: { ...context.tenant, status: 'suspended' } }).allowed, false);
});

test('denies missing, suspended, ended, or out-of-window memberships', () => {
  assert.equal(decision({ memberships: [] }).allowed, false);
  assert.equal(decision({ memberships: [{ ...context.memberships[0], status: 'suspended' }] }).allowed, false);
  assert.equal(decision({ memberships: [{ ...context.memberships[0], validUntil: now }] }).allowed, false);
  assert.equal(decision({ memberships: [{ ...context.memberships[0], validFrom: '2027-01-01T00:00:00.000Z' }] }).allowed, false);
  assert.equal(decision({ memberships: [{ ...context.memberships[0], validUntil: 'not-a-date' }] }).allowed, false);
});

test('denies inactive, future, ended, or malformed role assignments', () => {
  assert.equal(decision({ assignments: [{ ...context.assignments[0], status: 'suspended' }] }).allowed, false);
  assert.equal(decision({ assignments: [{ ...context.assignments[0], effectiveFrom: '2027-01-01T00:00:00.000Z' }] }).allowed, false);
  assert.equal(decision({ assignments: [{ ...context.assignments[0], effectiveUntil: now }] }).allowed, false);
  assert.equal(decision({ assignments: [{ ...context.assignments[0], effectiveFrom: 'invalid' }] }).allowed, false);
});

test('denies assignments for another membership, tenant, or inactive scope', () => {
  assert.equal(decision({ assignments: [{ ...context.assignments[0], membershipId: 'membership-2' }] }).allowed, false);
  assert.equal(decision({ assignments: [{ ...context.assignments[0], tenantId: 'another-tenant' }] }).allowed, false);
  assert.equal(decision({ assignments: [{ ...context.assignments[0], scopeStatus: 'suspended' }] }).allowed, false);
});

test('denies inactive resources and ancestors from another tenant', () => {
  assert.equal(decision({ resource: { ...context.resource, status: 'archived' } }).allowed, false);
  const ancestors = [{ ...context.resource.ancestors[0], tenantId: 'another-tenant' }];
  const assignment = { ...context.assignments[0], scopeType: 'business_unit', scopeId: 'kedu-retail' };
  assert.equal(decision({ resource: { ...context.resource, ancestors }, assignments: [assignment] }).allowed, false);
});

test('uses the provided evaluation time instead of trusting caller role claims', () => {
  const assignment = { ...context.assignments[0], effectiveUntil: '2026-12-27T00:00:00.000Z' };
  assert.equal(decision({ assignments: [assignment], now: '2026-12-28T00:00:00.000Z' }).allowed, false);
  assert.equal(decision({ roles: [{ ...context.roles[0], permissions: ['identity.members.write'] }] }).allowed, false);
});
