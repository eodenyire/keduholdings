import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_ADMIN_EMAIL, firstAdminDisplayName, hasVerifiedGoogleEmail, isEligibleFirstAdmin } from './bootstrap.mjs';

const validUser = {
  id: 'auth-user-uuid',
  email: FIRST_ADMIN_EMAIL,
  email_confirmed_at: '2026-12-26T12:00:00.000Z',
  identities: [{
    provider: 'google',
    identity_data: { email: FIRST_ADMIN_EMAIL, email_verified: true },
  }],
};

test('accepts only the confirmed first-admin email backed by a verified Google identity', () => {
  assert.equal(isEligibleFirstAdmin(validUser), true);
  assert.equal(isEligibleFirstAdmin({
    ...validUser,
    email: 'EODENYIRE@GMAIL.COM',
    identities: [{ provider: 'google', identity_data: { email: 'EODENYIRE@GMAIL.COM', email_verified: true } }],
  }), true);
});

test('denies wrong, unconfirmed, non-Google, or provider-unverified identities', () => {
  assert.equal(isEligibleFirstAdmin(null), false);
  assert.equal(isEligibleFirstAdmin({ ...validUser, email: 'other@example.com' }), false);
  assert.equal(isEligibleFirstAdmin({ ...validUser, email_confirmed_at: null }), false);
  assert.equal(isEligibleFirstAdmin({ ...validUser, identities: [] }), false);
  assert.equal(isEligibleFirstAdmin({
    ...validUser,
    identities: [{ provider: 'google', identity_data: { email: FIRST_ADMIN_EMAIL, email_verified: false } }],
  }), false);
  assert.equal(isEligibleFirstAdmin({
    ...validUser,
    identities: [{ provider: 'email', identity_data: { email: FIRST_ADMIN_EMAIL, email_verified: true } }],
  }), false);
  assert.equal(isEligibleFirstAdmin({
    ...validUser,
    identities: [{ provider: 'google', identity_data: { email: 'other@example.com', email_verified: true } }],
  }), false);
});

test('invitation acceptance requires a provider-verified Google email matching the confirmed Supabase account', () => {
  assert.equal(hasVerifiedGoogleEmail(validUser), true);
  assert.equal(hasVerifiedGoogleEmail({ ...validUser, identities: [] }), false);
  assert.equal(hasVerifiedGoogleEmail({ ...validUser, identities: [{ provider: 'email', identity_data: { email: FIRST_ADMIN_EMAIL, email_verified: true } }] }), false);
  assert.equal(hasVerifiedGoogleEmail({ ...validUser, identities: [{ provider: 'google', identity_data: { email: 'other@example.com', email_verified: true } }] }), false);
  assert.equal(hasVerifiedGoogleEmail({ ...validUser, identities: [{ provider: 'google', identity_data: { email: FIRST_ADMIN_EMAIL, email_verified: false } }] }), false);
  assert.equal(hasVerifiedGoogleEmail({ ...validUser, email_confirmed_at: null }), false);
});

test('sanitizes provider display names and uses a safe fallback', () => {
  assert.equal(firstAdminDisplayName({ user_metadata: { full_name: '  Emmanuel\nOdenyire\u0000 ' } }), 'Emmanuel Odenyire');
  assert.equal(firstAdminDisplayName({ user_metadata: { name: '   ' } }), 'Kedu Identity Administrator');
  assert.equal(firstAdminDisplayName({ user_metadata: { name: 42 } }), 'Kedu Identity Administrator');
  assert.equal(firstAdminDisplayName({ user_metadata: { name: 'x'.repeat(200) } }).length, 160);
});
