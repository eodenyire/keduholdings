import { NextResponse } from 'next/server';
import { getCurrentApartmentsLegacyLinkStatus, linkCurrentIdentityToLegacyApartmentsAccount } from '@/lib/kedu-apartments/identity-bridge';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }
const httpStatus = (status) => ({ unauthenticated: 401, legacy_auth_required: 401, mfa_required: 403, forbidden: 403, conflict: 409, unavailable: 503 })[status] || 503;

export async function GET() {
  const result = await getCurrentApartmentsLegacyLinkStatus();
  if (result.status !== 'ok') return json({ error: { code: result.status, message: 'Legacy account-link status is unavailable.' } }, httpStatus(result.status));
  return json({ linked: result.linked, linkedAt: result.linkedAt, method: result.method });
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: { code: 'request_denied', message: 'Cross-origin requests are not allowed.' } }, 403);
  const result = await linkCurrentIdentityToLegacyApartmentsAccount();
  if (['linked', 'already_linked'].includes(result.status)) return json({ linked: true, alreadyLinked: result.status === 'already_linked' }, result.status === 'linked' ? 201 : 200);
  const messages = {
    legacy_auth_required: 'Sign in to the existing Apartments account in this browser, then return here. Identity and legacy credentials are never combined or sent to this API.',
    conflict: 'This Identity account or legacy Auth account is already linked to a different account. Ask an Identity administrator to review it.',
    forbidden: 'An active Kedu Apartments Identity assignment is required before linking.',
  };
  return json({ error: { code: result.status, message: messages[result.status] || 'The accounts could not be linked.' } }, httpStatus(result.status));
}
