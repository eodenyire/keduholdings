import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_ADMIN_EMAIL, firstAdminDisplayName, hasConfirmedAccountEmail, isEligibleFirstAdmin } from './bootstrap.mjs';

const validUser = {
  id: 'auth-user-uuid',
  email: FIRST_ADMIN_EMAIL,
  email_confirmed_at: '2026-12-26T12:00:00.000Z',
  app_metadata: { provider: 'email' },
};

test('allows the exact first-admin email after Supabase confirms ownership, regardless of auth provider', () => {
  assert.equal(isEligibleFirstAdmin(validUser), true);
  assert.equal(isEligibleFirstAdmin({ ...validUser, email: 'EODENYIRE@GMAIL.COM', app_metadata: { provider: 'google' } }), true);
  assert.equal(isEligibleFirstAdmin({ ...validUser, identities: [{ provider: 'email' }] }), true);
  assert.equal(isEligibleFirstAdmin({ ...validUser, identities: [{ provider: 'google' }] }), true);
});

test('denies other addresses, malformed users, and unconfirmed accounts', () => {
  assert.equal(isEligibleFirstAdmin(null), false);
  assert.equal(isEligibleFirstAdmin({ ...validUser, email: 'other@example.com' }), false);
  assert.equal(isEligibleFirstAdmin({ ...validUser, email_confirmed_at: null }), false);
  assert.equal(isEligibleFirstAdmin({ ...validUser, email: '   ' }), false);
  assert.equal(isEligibleFirstAdmin({ email: FIRST_ADMIN_EMAIL, email_confirmed_at: '2026-12-26T12:00:00.000Z' }), true);
});

test('requires an email address and Supabase confirmation before the account email is trusted', () => {
  assert.equal(hasConfirmedAccountEmail(validUser), true);
  assert.equal(hasConfirmedAccountEmail({ ...validUser, email_confirmed_at: null }), false);
  assert.equal(hasConfirmedAccountEmail({ ...validUser, email: '' }), false);
  assert.equal(hasConfirmedAccountEmail({ email: FIRST_ADMIN_EMAIL }), false);
});

test('sanitizes provider display names and uses a safe fallback', () => {
  assert.equal(firstAdminDisplayName({ user_metadata: { full_name: '  Emmanuel\nOdenyire\u0000 ' } }), 'Emmanuel Odenyire');
  assert.equal(firstAdminDisplayName({ user_metadata: { name: '   ' } }), 'Kedu Identity Administrator');
  assert.equal(firstAdminDisplayName({ user_metadata: { name: 42 } }), 'Kedu Identity Administrator');
  assert.equal(firstAdminDisplayName({ user_metadata: { name: 'x'.repeat(200) } }).length, 160);
});
