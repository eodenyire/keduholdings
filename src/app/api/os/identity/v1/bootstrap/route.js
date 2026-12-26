import { NextResponse } from 'next/server';
import { bootstrapFirstAdminFromCurrentSession } from '@/lib/kedu-identity/server';

export const dynamic = 'force-dynamic';

const HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

function json(body, status) {
  return NextResponse.json(body, { status, headers: HEADERS });
}

function sameOriginRequest(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function POST(request) {
  if (!sameOriginRequest(request)) return json({ error: 'request_denied' }, 403);

  try {
    const result = await bootstrapFirstAdminFromCurrentSession();
    if (result.status === 'created') return json({ ok: true }, 201);
    if (result.status === 'unauthenticated') return json({ error: 'authentication_required' }, 401);
    if (result.status === 'forbidden' || result.status === 'mfa_required') return json({ error: 'access_denied' }, 403);
    if (result.status === 'unavailable') return json({ error: 'identity_unavailable' }, 503);
    return json({ error: 'bootstrap_not_available' }, 409);
  } catch {
    return json({ error: 'identity_unavailable' }, 503);
  }
}
