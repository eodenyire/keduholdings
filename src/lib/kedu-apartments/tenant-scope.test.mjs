import test from 'node:test';
import assert from 'node:assert/strict';
import { isScopePathWithinApp, propertyScopeKey, resolveTenantPropertyScope } from './tenant-scope.mjs';

const scopes = [
  { id: 'holdings', parent_scope_id: null, scope_key: 'kedu-holdings', scope_type: 'tenant', status: 'active' },
  { id: 'app', parent_scope_id: 'holdings', scope_key: 'kedu-apartments', scope_type: 'business_unit', status: 'active' },
  { id: 'west', parent_scope_id: 'app', scope_key: 'kedu-apartments.west', scope_type: 'region', status: 'active' },
  { id: 'chala', parent_scope_id: 'west', scope_key: 'kedu-apartments.chala-town', scope_type: 'site', status: 'active' },
  { id: 'taveta', parent_scope_id: 'app', scope_key: 'kedu-apartments.taveta-town', scope_type: 'site', status: 'active' },
  { id: 'half-london', parent_scope_id: 'app', scope_key: 'kedu-apartments.half-london', scope_type: 'site', status: 'active' },
  { id: 'half-london-room', parent_scope_id: 'half-london', scope_key: 'kedu-apartments.half-london.room-1', scope_type: 'unit', status: 'active' },
];
const properties = [
  { id: 'property-chala', property_name: 'Chala Town', is_active: true },
  { id: 'property-taveta', property_name: 'Taveta Town', is_active: true },
  { id: 'property-half-london', property_name: 'Half London', is_active: true },
  { id: 'property-inactive', property_name: 'Inactive House', is_active: false },
];

test('a site assignment grants only its mapped property and never a sibling site', () => {
  const result = resolveTenantPropertyScope({ scopes, appScopeId: 'app', assignmentScopeIds: ['chala'], properties });
  assert.equal(result.ok, true);
  assert.deepEqual(result.propertyIds, ['property-chala']);
});

test('a descendant assignment resolves only to its mapped property site', () => {
  const result = resolveTenantPropertyScope({ scopes, appScopeId: 'app', assignmentScopeIds: ['half-london-room'], properties });
  assert.equal(result.ok, true);
  assert.deepEqual(result.propertyIds, ['property-half-london']);
});

test('an app-scope tenant assignment grants every active property mapped into the app tree', () => {
  const result = resolveTenantPropertyScope({ scopes, appScopeId: 'app', assignmentScopeIds: ['app'], properties });
  assert.equal(result.ok, true);
  assert.deepEqual(result.propertyIds, ['property-chala', 'property-taveta', 'property-half-london']);
});

test('a child scope grants mapped sites in its subtree, but inactive intermediate scopes invalidate assignment ancestry', () => {
  const result = resolveTenantPropertyScope({ scopes, appScopeId: 'app', assignmentScopeIds: ['west'], properties });
  assert.deepEqual(result.propertyIds, ['property-chala']);

  const inactiveScopes = scopes.map((scope) => scope.id === 'west' ? { ...scope, status: 'suspended' } : scope);
  const rejected = resolveTenantPropertyScope({ scopes: inactiveScopes, appScopeId: 'app', assignmentScopeIds: ['west'], properties });
  assert.deepEqual(rejected, { ok: false, propertyIds: [] });
});

test('a mapped property scope behind an inactive intermediate node is not allowed', () => {
  const nestedScopes = scopes.map((scope) => scope.id === 'chala' ? { ...scope, parent_scope_id: 'inactive-node' } : scope);
  nestedScopes.push({ id: 'inactive-node', parent_scope_id: 'app', scope_key: 'kedu-apartments.inactive-node', scope_type: 'department', status: 'archived' });
  const result = resolveTenantPropertyScope({ scopes: nestedScopes, appScopeId: 'app', assignmentScopeIds: ['app'], properties });
  assert.equal(result.ok, true);
  assert.deepEqual(result.propertyIds, ['property-taveta', 'property-half-london']);
});

test('unrelated properties without a canonical site scope do not get included', () => {
  const result = resolveTenantPropertyScope({
    scopes,
    appScopeId: 'app',
    assignmentScopeIds: ['chala'],
    properties: [{ id: 'unrelated', property_name: 'Outside Property', is_active: true }],
  });
  assert.deepEqual(result, { ok: false, propertyIds: [] });
  assert.equal(propertyScopeKey('  CHALA   TOWN '), 'kedu-apartments.chala-town');
});

test('cycles and missing ancestors are rejected rather than treated as in-tree scopes', () => {
  const cyclicScopes = scopes.map((scope) => scope.id === 'west' ? { ...scope, parent_scope_id: 'chala' } : scope);
  assert.equal(isScopePathWithinApp('chala', cyclicScopes, 'app'), false);
  assert.deepEqual(resolveTenantPropertyScope({ scopes: cyclicScopes, appScopeId: 'app', assignmentScopeIds: ['chala'], properties }), { ok: false, propertyIds: [] });

  const missingParentScopes = scopes.map((scope) => scope.id === 'chala' ? { ...scope, parent_scope_id: 'missing' } : scope);
  assert.equal(isScopePathWithinApp('chala', missingParentScopes, 'app'), false);
});
