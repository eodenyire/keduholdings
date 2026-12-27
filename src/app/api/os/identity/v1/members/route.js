import { NextResponse } from 'next/server';
import {
  getIdentityDirectoryForCurrentSession,
  requestIdentityEmailChangeForCurrentSession,
  requestIdentityPasswordResetForCurrentSession,
  resendIdentityEmailVerificationForCurrentSession,
  updateIdentityProfileForCurrentSession,
} from '@/lib/kedu-identity/server';

export const dynamic = 'force-dynamic';

const HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const json = (body, status = 200) => NextResponse.json(body, { status, headers: HEADERS });

function sameOrigin(request) {
  try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; }
}

function mapError(status) {
  if (status === 'unauthenticated') return [401, 'authentication_required'];
  if (status === 'forbidden' || status === 'mfa_required') return [403, 'access_denied'];
  if (status === 'invalid') return [400, 'invalid_request'];
  if (status === 'duplicate') return [409, 'email_already_in_use'];
  return [503, 'identity_unavailable'];
}

export async function GET(request) {
  const tenantId = new URL(request.url).searchParams.get('tenantId');
  if (!tenantId) return json({ error: 'invalid_request' }, 400);
  try {
    const result = await getIdentityDirectoryForCurrentSession(tenantId);
    if (result.status !== 'ok') {
      const [status, error] = mapError(result.status);
      return json({ error }, status);
    }
    return json({ members: result.members, permissions: result.permissions, truncated: result.truncated });
  } catch {
    return json({ error: 'identity_unavailable' }, 503);
  }
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'request_denied' }, 403);
  if (Number(request.headers.get('content-length') || 0) > 20_000) return json({ error: 'invalid_request' }, 413);
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'invalid_request' }, 400);
    const common = { tenantId: body.tenantId, principalId: body.principalId };
    let result;
    if (body.action === 'update_profile') {
      result = await updateIdentityProfileForCurrentSession({ ...common, displayName: body.displayName });
      if (result.status === 'updated') return json({ ok: true });
    } else if (body.action === 'request_email_change') {
      result = await requestIdentityEmailChangeForCurrentSession({ ...common, email: body.email, origin: new URL(request.url).origin });
      if (result.status === 'link_created') return json({ ok: true, destination: result.destination, emailDelivered: result.emailDelivered, actionLink: result.actionLink });
      if (result.status === 'unchanged') return json({ ok: true, destination: result.destination, emailDelivered: false, actionLink: null, unchanged: true });
    } else if (body.action === 'resend_email_verification') {
      result = await resendIdentityEmailVerificationForCurrentSession({ ...common, origin: new URL(request.url).origin });
      if (result.status === 'link_created') return json({ ok: true, destination: result.destination, emailDelivered: result.emailDelivered, actionLink: result.actionLink });
      if (result.status === 'already_verified') return json({ ok: true, destination: result.destination, alreadyVerified: true });
    } else if (body.action === 'request_password_reset') {
      result = await requestIdentityPasswordResetForCurrentSession({ ...common, origin: new URL(request.url).origin });
      if (result.status === 'link_created') return json({ ok: true, destination: result.destination, emailDelivered: result.emailDelivered, actionLink: result.actionLink });
    } else {
      return json({ error: 'invalid_request' }, 400);
    }
    const [status, error] = mapError(result?.status || 'unavailable');
    return json({ error }, status);
  } catch {
    return json({ error: 'invalid_request' }, 400);
  }
}
