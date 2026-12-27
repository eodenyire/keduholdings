import { NextResponse } from 'next/server';
import { suspendApartmentsAssignment } from '@/lib/kedu-identity/apartments-staff';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }

export async function PATCH(request, { params }) {
  if (!sameOrigin(request)) return json({ error: { code: 'request_denied', message: 'Cross-origin requests are not allowed.' } }, 403);
  let body;
  try { body = await request.json(); } catch { return json({ error: { code: 'invalid_request', message: 'Request body is invalid.' } }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.status !== 'suspended') return json({ error: { code: 'invalid_request', message: 'Only suspension is supported by this endpoint.' } }, 422);
  const { principalId, assignmentId } = await params;
  const result = await suspendApartmentsAssignment({ principalId, assignmentId, reason: body.reason });
  if (result.status === 'suspended') return json({ ok: true });
  const code = ({ unauthenticated: 401, forbidden: 403, mfa_required: 403, invalid: 422, duplicate: 409 })[result.status] || 503;
  return json({ error: { code: result.status, message: 'This access assignment could not be suspended.' } }, code);
}
