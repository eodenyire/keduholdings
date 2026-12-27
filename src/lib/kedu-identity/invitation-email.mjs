// Invitation email delivery for Kedu Identity.
//
// Invitations are created in the database with a one-time token whose
// plaintext link is returned to the inviting admin exactly once. This
// module emails that link to the invitee via Resend when RESEND_API_KEY
// is configured. When email is not configured (or sending fails), the
// admin UI falls back to showing the copyable link, so invitations are
// never silently lost.

export function invitationEmailConfig(env = process.env) {
  const apiKey = typeof env.RESEND_API_KEY === 'string' ? env.RESEND_API_KEY.trim() : '';
  const from = typeof env.KEDU_IDENTITY_INVITE_FROM === 'string' && env.KEDU_IDENTITY_INVITE_FROM.trim()
    ? env.KEDU_IDENTITY_INVITE_FROM.trim()
    : 'Kedu Identity <onboarding@resend.dev>';
  return { apiKey, from, configured: Boolean(apiKey) };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildInvitationEmail({ to, link, roleLabel, scopeLabel }) {
  const roleText = roleLabel ? ` as ${roleLabel}` : '';
  const scopeText = scopeLabel ? ` for ${scopeLabel}` : '';
  const subject = `You've been invited to Kedu${roleText}`;
  const text = [
    `Hello,`,
    ``,
    `You have been invited to join Kedu Holdings${scopeText}${roleText}.`,
    ``,
    `Accept your invitation (link expires in 7 days and can be used once):`,
    link,
    ``,
    `For your protection, this link only works for ${to}. If you were not expecting this invitation, you can ignore this email.`,
    ``,
    `— Kedu Holdings`,
  ].join('\n');
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#16232e;line-height:1.6">
<p>Hello,</p>
<p>You have been invited to join <strong>Kedu Holdings</strong>${escapeHtml(scopeText)}${escapeHtml(roleText)}.</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#16232e;color:#fff;padding:12px 20px;text-decoration:none;border-radius:6px">Accept invitation</a></p>
<p style="color:#536574;font-size:13px">This link expires in 7 days, can be used once, and only works for ${escapeHtml(to)}. If the button does not work, copy this address into your browser:<br><span style="word-break:break-all">${escapeHtml(link)}</span></p>
<p style="color:#536574;font-size:13px">If you were not expecting this invitation, you can ignore this email.</p>
<p>— Kedu Holdings</p>
</body></html>`;
  return { to, subject, text, html };
}

export async function sendInvitationEmail(
  { to, link, roleLabel, scopeLabel },
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  const config = invitationEmailConfig(env);
  if (!config.configured) return { delivered: false, reason: 'email_not_configured' };
  const message = buildInvitationEmail({ to, link, roleLabel, scopeLabel });
  try {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: config.from, to: [to], subject: message.subject, text: message.text, html: message.html }),
    });
    if (!response.ok) return { delivered: false, reason: 'send_failed' };
    const payload = await response.json().catch(() => ({}));
    return { delivered: true, id: typeof payload?.id === 'string' ? payload.id : null };
  } catch {
    return { delivered: false, reason: 'send_failed' };
  }
}
