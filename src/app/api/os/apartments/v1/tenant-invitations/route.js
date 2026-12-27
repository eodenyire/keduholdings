import { NextResponse } from 'next/server';
import { createApartmentsTenantInvitation } from '@/lib/kedu-apartments/tenant-onboarding';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }
const code = (status) => ({ unauthenticated: 401, forbidden: 403, mfa_required: 403, invalid: 422, duplicate: 409, setup_required: 503 })[status] || 503;
export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: { code: 'request_denied', message: 'Cross-origin requests are not allowed.' } }, 403);
  let body; try { if (Number(request.headers.get('content-length') || 0) > 8000) return json({ error: { code: 'invalid_request', message: 'Request body is too large.' } }, 413); body = await request.json(); } catch { return json({ error: { code: 'invalid_request', message: 'Request body is invalid.' } }, 400); }
  const result = await createApartmentsTenantInvitation({ ...body, origin: new URL(request.url).origin });
  if (result.status === 'created') return json({ invitation: result.invitation }, 201);
  return json({ error: { code: result.status, message: result.status === 'duplicate' ? 'A pending invitation already exists for this tenant.' : 'The tenant invitation could not be created.' } }, code(result.status));
}
