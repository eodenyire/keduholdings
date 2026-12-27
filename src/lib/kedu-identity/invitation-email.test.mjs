import assert from 'node:assert/strict';
import test from 'node:test';
import { buildInvitationEmail, invitationEmailConfig, sendInvitationEmail } from './invitation-email.mjs';

test('email config is unconfigured without an API key', () => {
  const config = invitationEmailConfig({});
  assert.equal(config.configured, false);
  assert.equal(config.apiKey, '');
});

test('email config uses the key and custom from address when present', () => {
  const config = invitationEmailConfig({ RESEND_API_KEY: 're_test_123', KEDU_IDENTITY_INVITE_FROM: 'Kedu <invites@keduholdings.co.ke>' });
  assert.equal(config.configured, true);
  assert.equal(config.apiKey, 're_test_123');
  assert.equal(config.from, 'Kedu <invites@keduholdings.co.ke>');
});

test('invitation email contains the link, expiry, and invitee address', () => {
  const message = buildInvitationEmail({ to: 'tenant@example.com', link: 'https://keduholdings.vercel.app/OS/identity/accept?token=abc', roleLabel: 'Tenant', scopeLabel: 'Taveta Town' });
  assert.equal(message.to, 'tenant@example.com');
  assert.match(message.subject, /Tenant/);
  assert.match(message.text, /token=abc/);
  assert.match(message.text, /7 days/);
  assert.match(message.html, /token=abc/);
});

test('sending is skipped gracefully when email is not configured', async () => {
  let called = false;
  const result = await sendInvitationEmail(
    { to: 'tenant@example.com', link: 'https://example.com/accept?token=x' },
    { env: {}, fetchImpl: async () => { called = true; } },
  );
  assert.equal(called, false);
  assert.deepEqual(result, { delivered: false, reason: 'email_not_configured' });
});

test('sending posts to Resend with bearer auth when configured', async () => {
  let captured;
  const result = await sendInvitationEmail(
    { to: 'staff@example.com', link: 'https://example.com/accept?token=y' },
    {
      env: { RESEND_API_KEY: 're_test_123' },
      fetchImpl: async (url, options) => {
        captured = { url, options };
        return { ok: true, json: async () => ({ id: 'email_1' }) };
      },
    },
  );
  assert.deepEqual(result, { delivered: true, id: 'email_1' });
  assert.equal(captured.url, 'https://api.resend.com/emails');
  assert.equal(captured.options.headers.Authorization, 'Bearer re_test_123');
  const body = JSON.parse(captured.options.body);
  assert.deepEqual(body.to, ['staff@example.com']);
  assert.match(body.text, /token=y/);
});

test('a Resend failure reports send_failed instead of throwing', async () => {
  const result = await sendInvitationEmail(
    { to: 'staff@example.com', link: 'https://example.com/accept?token=z' },
    { env: { RESEND_API_KEY: 're_test_123' }, fetchImpl: async () => ({ ok: false, json: async () => ({}) }) },
  );
  assert.deepEqual(result, { delivered: false, reason: 'send_failed' });
});
