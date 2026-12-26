import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeIdentityAction } from './authorization.mjs';

const context = {
  principalId: 'person-1',
  tenant: { id: 'kedu-holdings', status: 'active' },
  action: 'identity.members.read',
  resource: {
    tenantId: 'kedu-holdings',
    type: 'site',
    id: 'taveta-shop',
    ancestors: [
      { type: 'business_unit', id: 'kedu-retail' },
      { type: 'organization', id: 'kedu-holdings' },
    ],
  },
  memberships: [{ principalId: 'person-1', tenantId: 'kedu-holdings', role: 'site_admin', status: 'active' }],
  roles: [{ name: 'site_admin', status: 'active', permissions: ['identity.members.read'] }],
  assignments: [{ principalId: 'person-1', tenantId: 'kedu-holdings', role: 'site_admin', scopeType: 'site', scopeId: 'taveta-shop', status: 'active' }],
};

test('allows an active principal with matching permission and exact site scope', () => {
  assert.deepEqual(authorizeIdentityAction(context), { allowed: true, reason: 'granted' });
});

test('denies a role without the requested permission', () => {
  const input = { ...context, action: 'identity.roles.assign' };
  assert.equal(authorizeIdentityAction(input).allowed, false);
});

test('denies a different tenant even when role names and permissions match', () => {
  const input = {
    ...context,
    tenant: { id: 'client-co', status: 'active' },
    resource: { ...context.resource, tenantId: 'client-co', id: 'client-site', ancestors: [] },
    memberships: [{ ...context.memberships[0], tenantId: 'kedu-holdings' }],
  };
  assert.equal(authorizeIdentityAction(input).allowed, false);
});

test('denies suspended memberships', () => {
  const input = { ...context, memberships: [{ ...context.memberships[0], status: 'suspended' }] };
  assert.equal(authorizeIdentityAction(input).allowed, false);
});

test('allows a business-unit role assignment only within descendant sites', () => {
  const input = {
    ...context,
    assignments: [{ ...context.assignments[0], scopeType: 'business_unit', scopeId: 'kedu-retail' }],
  };
  assert.equal(authorizeIdentityAction(input).allowed, true);
});

test('denies a scope that is not an ancestor of the requested resource', () => {
  const input = {
    ...context,
    assignments: [{ ...context.assignments[0], scopeType: 'business_unit', scopeId: 'kedu-properties' }],
  };
  assert.equal(authorizeIdentityAction(input).allowed, false);
});

test('denies inactive tenants and missing context', () => {
  assert.equal(authorizeIdentityAction({ ...context, tenant: { ...context.tenant, status: 'suspended' } }).allowed, false);
  assert.equal(authorizeIdentityAction({ ...context, principalId: null }).allowed, false);
});
