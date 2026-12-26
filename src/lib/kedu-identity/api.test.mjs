import test from 'node:test';
import assert from 'node:assert/strict';
import { identityMeResponse } from './api.mjs';

const authorized = {
  mode: 'authorized',
  authenticated: true,
  principal: { id: 'principal-1', displayName: 'A. Kedu', email: 'private@example.test' },
  memberships: [{
    id: 'membership-1',
    tenant: { id: 'tenant-1', slug: 'kedu-holdings', displayName: 'Kedu Holdings', secret: 'must-not-leak' },
    internalNotes: 'must-not-leak',
  }],
};

async function body(response) {
  return response.json();
}

test('returns only the minimal profile and active-membership DTO', async () => {
  const response = identityMeResponse(authorized);
  assert.equal(response.status, 200);
  assert.deepEqual(await body(response), {
    principal: { id: 'principal-1', displayName: 'A. Kedu' },
    memberships: [{
      id: 'membership-1',
      tenant: { id: 'tenant-1', slug: 'kedu-holdings', displayName: 'Kedu Holdings' },
    }],
  });
});

test('prevents personalized identity responses from being cached', () => {
  const response = identityMeResponse(authorized);
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.equal(response.headers.get('vary'), 'Cookie');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
});

test('returns a generic authentication error when no session is present', async () => {
  const response = identityMeResponse({ mode: 'sign_in', authenticated: false });
  assert.equal(response.status, 401);
  assert.deepEqual(await body(response), { error: 'authentication_required' });
});

test('does not disclose why an authenticated user lacks active Identity access', async () => {
  for (const mode of ['verification_required', 'mfa_required', 'access_pending']) {
    const response = identityMeResponse({ mode, authenticated: true, principal: null, memberships: [] });
    assert.equal(response.status, 403);
    assert.deepEqual(await body(response), { error: 'access_denied' });
  }
});

test('returns an unavailable response without leaking provider errors', async () => {
  for (const context of [null, { mode: 'sign_in_unavailable', authenticated: false }, { mode: 'service_unavailable', debug: 'secret' }]) {
    const response = identityMeResponse(context);
    assert.equal(response.status, 503);
    assert.deepEqual(await body(response), { error: 'identity_unavailable' });
  }
});

test('fails closed for incomplete server-resolved membership data', async () => {
  const response = identityMeResponse({ ...authorized, memberships: [{ id: 'membership-1', tenant: null }] });
  assert.equal(response.status, 503);
  assert.deepEqual(await body(response), { error: 'identity_unavailable' });
});
