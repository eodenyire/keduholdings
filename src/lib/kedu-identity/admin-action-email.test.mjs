import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIdentityActionEmail, buildIdentityAuthCallbackLink, sendIdentityActionEmail } from './admin-action-email.mjs';

const message = { to: 'person@example.test', link: 'https://identity.example.test/action?token=secret', action: 'password_reset' };

test('builds callback links only for supported one-time Auth verification types', () => {
  const link = buildIdentityAuthCallbackLink({
    origin: 'https://keduholdings.vercel.app',
    tokenHash: 'a'.repeat(64),
    verificationType: 'recovery',
  });
  const url = new URL(link);
  assert.equal(url.origin, 'https://keduholdings.vercel.app');
  assert.equal(url.pathname, '/OS/identity/auth/callback');
  assert.equal(url.searchParams.get('token_hash'), 'a'.repeat(64));
  assert.equal(url.searchParams.get('mode'), 'recovery');
  assert.equal(buildIdentityAuthCallbackLink({ origin: 'https://keduholdings.vercel.app', tokenHash: 'short', verificationType: 'recovery' }), null);
  assert.equal(buildIdentityAuthCallbackLink({ origin: 'https://keduholdings.vercel.app', tokenHash: 'a'.repeat(64), verificationType: 'admin' }), null);
  assert.equal(buildIdentityAuthCallbackLink({ origin: 'http://evil.example', tokenHash: 'a'.repeat(64), verificationType: 'signup' }), null);
});

test('builds a password reset email that makes clear the admin cannot see the password', () => {
  const email = buildIdentityActionEmail(message);
  assert.equal(email.to, message.to);
  assert.match(email.subject, /Reset your Kedu Identity password/);
  assert.match(email.text, /cannot see or set your password/);
  assert.match(email.html, /href="https:\/\/identity\.example\.test\/action\?token=secret"/);
});

test('escapes untrusted email addresses and links in HTML', () => {
  const email = buildIdentityActionEmail({ to: 'x@example.test', link: 'https://id.test/?x="<script>', action: 'email_change' });
  assert.match(email.html, /&quot;&lt;script&gt;/);
  assert.doesNotMatch(email.html, /href="https:\/\/id\.test\/\?x="<script>/);
});

test('does not send when email delivery is unconfigured', async () => {
  let called = false;
  const result = await sendIdentityActionEmail(message, { env: {}, fetchImpl: async () => { called = true; } });
  assert.deepEqual(result, { delivered: false, reason: 'email_not_configured' });
  assert.equal(called, false);
});

test('reports delivery without returning or logging the bearer link', async () => {
  let sentBody;
  const result = await sendIdentityActionEmail(message, {
    env: { RESEND_API_KEY: 'test-key', KEDU_IDENTITY_INVITE_FROM: 'Kedu <identity@example.test>' },
    fetchImpl: async (_url, options) => {
      sentBody = JSON.parse(options.body);
      return { ok: true, json: async () => ({ id: 'mail-123' }) };
    },
  });
  assert.deepEqual(result, { delivered: true, id: 'mail-123' });
  assert.match(sentBody.text, /token=secret/);
});

test('rejects unsupported mail actions and surfaces provider failures generically', async () => {
  assert.throws(() => buildIdentityActionEmail({ ...message, action: 'other' }), TypeError);
  const result = await sendIdentityActionEmail(message, {
    env: { RESEND_API_KEY: 'test-key' },
    fetchImpl: async () => ({ ok: false }),
  });
  assert.deepEqual(result, { delivered: false, reason: 'send_failed' });
});
