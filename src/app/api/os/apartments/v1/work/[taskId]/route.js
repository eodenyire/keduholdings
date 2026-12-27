import { NextResponse } from 'next/server';
import { updateApartmentsWorkItem } from '@/lib/kedu-apartments/identity-work';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }

export async function PATCH(request, { params }) {
  if (!sameOrigin(request)) return json({ error: { code: 'request_denied', message: 'Cross-origin requests are not allowed.' } }, 403);
  let body;
  try {
    const length = Number(request.headers.get('content-length') || 0);
    if (length > 16_000) return json({ error: { code: 'invalid_request', message: 'Request body is too large.' } }, 413);
    body = await request.json();
  } catch { return json({ error: { code: 'invalid_request', message: 'Request body is invalid.' } }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: { code: 'invalid_request', message: 'Request body is invalid.' } }, 400);
  const { taskId } = await params;
  const result = await updateApartmentsWorkItem({
    taskId, action: body.action, completionNote: body.completionNote, checklist: body.checklist, reason: body.reason,
  });
  if (result.status === 'updated') return json({ ok: true });
  const status = ({ unauthenticated: 401, forbidden: 403, mfa_required: 403, invalid: 422, invalid_transition: 409, not_found: 404 })[result.status] || 503;
  return json({ error: { code: result.status || 'identity_unavailable', message: result.status === 'forbidden' ? 'Your current Kedu Identity access does not permit this work update.' : 'This work item could not be updated.' } }, status);
}
