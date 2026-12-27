import { invitationEmailConfig } from './invitation-email.mjs';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const ACTIONS = {
  email_change: {
    subject: 'Confirm your new Kedu Identity email',
    label: 'Confirm new email',
    intro: 'An administrator requested a login email change for your Kedu Identity account.',
    expiry: 'This secure link expires according to your Kedu Identity email-link settings. If you did not expect this change, ignore this message and contact your administrator.',
  },
  email_verification: {
    subject: 'Confirm your Kedu Identity email',
    label: 'Confirm email',
    intro: 'Confirm this email address to continue using your Kedu Identity account.',
    expiry: 'This secure link expires according to your Kedu Identity email-link settings. If you did not request it, ignore this message.',
  },
  password_reset: {
    subject: 'Reset your Kedu Identity password',
    label: 'Reset password',
    intro: 'An administrator requested a secure password-reset link for your Kedu Identity account. The administrator cannot see or set your password.',
    expiry: 'This secure link expires according to your Kedu Identity email-link settings. If you did not request it, ignore this message.',
  },
};

const VERIFICATION_TYPES = new Set(['signup', 'email', 'email_change', 'recovery']);

export function buildIdentityAuthCallbackLink({ origin, tokenHash, verificationType }) {
  if (typeof tokenHash !== 'string' || !/^[A-Za-z0-9_-]{20,256}$/.test(tokenHash)) return null;
  if (!VERIFICATION_TYPES.has(verificationType)) return null;
  try {
    const appOrigin = new URL(origin);
    if (appOrigin.protocol !== 'https:' && !(appOrigin.protocol === 'http:' && appOrigin.hostname === 'localhost')) return null;
    const callback = new URL('/OS/identity/auth/callback', appOrigin.origin);
    callback.searchParams.set('token_hash', tokenHash);
    callback.searchParams.set('type', verificationType);
    if (verificationType === 'recovery') callback.searchParams.set('mode', 'recovery');
    return callback.toString();
  } catch {
    return null;
  }
}

export function buildIdentityActionEmail({ to, link, action }) {
  const copy = ACTIONS[action];
  if (!copy) throw new TypeError('Unsupported Identity email action');
  const safeLink = escapeHtml(link);
  const text = [
    'Hello,',
    '',
    copy.intro,
    '',
    `${copy.label}: ${link}`,
    '',
    copy.expiry,
    '',
    '— Kedu Identity',
  ].join('\n');
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#16232e;line-height:1.6">
<p>Hello,</p><p>${escapeHtml(copy.intro)}</p>
<p><a href="${safeLink}" style="display:inline-block;background:#16232e;color:#fff;padding:12px 20px;text-decoration:none;border-radius:6px">${escapeHtml(copy.label)}</a></p>
<p style="color:#536574;font-size:13px">${escapeHtml(copy.expiry)}<br>If the button does not work, copy this address into your browser:<br><span style="word-break:break-all">${safeLink}</span></p>
<p>— Kedu Identity</p></body></html>`;
  return { to, subject: copy.subject, text, html };
}

export async function sendIdentityActionEmail(
  { to, link, action },
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  const config = invitationEmailConfig(env);
  if (!config.configured) return { delivered: false, reason: 'email_not_configured' };
  let message;
  try {
    message = buildIdentityActionEmail({ to, link, action });
  } catch {
    return { delivered: false, reason: 'invalid_action' };
  }
  try {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.from, to: [to], subject: message.subject, text: message.text, html: message.html }),
    });
    if (!response.ok) return { delivered: false, reason: 'send_failed' };
    const payload = await response.json().catch(() => ({}));
    return { delivered: true, id: typeof payload?.id === 'string' ? payload.id : null };
  } catch {
    return { delivered: false, reason: 'send_failed' };
  }
}
