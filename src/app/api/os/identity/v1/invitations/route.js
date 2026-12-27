import { NextResponse } from 'next/server';
import { createIdentityForCurrentSession, createInvitationForCurrentSession, getInvitationOptionsForCurrentSession, listInvitationsForCurrentSession, resendInvitationForCurrentSession, revokeInvitationForCurrentSession } from '@/lib/kedu-identity/server';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }
function mapStatus(status) {
  if (status === 'unauthenticated') return [401, 'authentication_required'];
  if (status === 'forbidden' || status === 'mfa_required') return [403, 'access_denied'];
  if (status === 'invalid') return [400, 'invalid_request'];
  if (status === 'duplicate') return [409, 'invitation_already_pending'];
  return [503, 'identity_unavailable'];
}

export async function GET(request) {
  const tenantId = new URL(request.url).searchParams.get('tenantId');
  if (!tenantId || !/^[0-9a-f-]{36}$/i.test(tenantId)) return json({ error: 'invalid_request' }, 400);
  try {
    const [list, options] = await Promise.all([listInvitationsForCurrentSession(tenantId), getInvitationOptionsForCurrentSession(tenantId)]);
    if (list.status !== 'ok' || options.status !== 'ok') { const [status, error] = mapStatus(list.status !== 'ok' ? list.status : options.status); return json({ error }, status); }
    return json({ invitations: list.invitations, roles: options.roles, scopes: options.scopes });
  } catch { return json({ error: 'identity_unavailable' }, 503); }
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'request_denied' }, 403);
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'invalid_request' }, 400);
    let result;
    if (body.action === 'revoke') {
      result = await revokeInvitationForCurrentSession({ tenantId: body.tenantId, invitationId: body.invitationId });
      if (result.status === 'revoked') return json({ ok: true });
      if (result.status === 'not_pending') return json({ error: 'invitation_unavailable' }, 409);
    } else if (body.action === 'resend') {
      result = await resendInvitationForCurrentSession({ tenantId: body.tenantId, invitationId: body.invitationId, origin: new URL(request.url).origin });
      if (result.status === 'resent') return json({ ok: true, email: result.email, link: result.link, emailDelivered: result.emailDelivered }, 200);
      if (result.status === 'not_pending') return json({ error: 'invitation_unavailable' }, 409);
    } else if (body.action === 'create_identity') {
      if (Number(request.headers.get('content-length') || 0) > 20_000) return json({ error: 'invalid_request' }, 413);
      result = await createIdentityForCurrentSession({
        tenantId: body.tenantId, email: body.email, displayName: body.displayName, password: body.password,
        roleId: body.roleId, secondRoleId: body.secondRoleId, scopeId: body.scopeId, reason: body.reason, origin: new URL(request.url).origin,
      });
      if (result.status === 'created') return json({ identity: result.identity }, 201);
      if (result.status === 'duplicate') return json({ error: 'identity_already_exists' }, 409);
    } else {
      const origin = new URL(request.url).origin;
      result = await createInvitationForCurrentSession({ tenantId: body.tenantId, email: body.email, roleId: body.roleId, scopeId: body.scopeId, origin });
      if (result.status === 'created') return json({ invitation: result.invitation }, 201);
    }
    const [status, error] = mapStatus(result.status);
    return json({ error }, status);
  } catch { return json({ error: 'invalid_request' }, 400); }
}
