import { NextResponse } from 'next/server';
import { acceptInvitationFromCurrentSession } from '@/lib/kedu-identity/server';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status) => NextResponse.json(body, { status, headers });
export async function POST(request) {
  try {
    if (new URL(request.headers.get('origin')).origin !== new URL(request.url).origin) return json({ error: 'request_denied' }, 403);
  } catch { return json({ error: 'request_denied' }, 403); }
  try {
    const body = await request.json();
    const result = await acceptInvitationFromCurrentSession(body?.token);
    if (result.status === 'accepted') return json({ ok: true }, 200);
    const failures = { unauthenticated: [401, 'authentication_required'], forbidden: [403, 'access_denied'], mfa_required: [403, 'mfa_required'], provider_required: [403, 'verified_google_required'], invalid: [400, 'invitation_unavailable'] };
    const [status, error] = failures[result.status] ?? [503, 'identity_unavailable'];
    return json({ error }, status);
  } catch { return json({ error: 'identity_unavailable' }, 503); }
}
