import { NextResponse } from 'next/server';
import { createTenantMaintenanceRequest, getTenantPortalData } from '@/lib/kedu-apartments/tenant-portal';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }
function statusCode(status) { return ({ unauthenticated: 401, forbidden: 403, mfa_required: 403, invalid: 422, setup_required: 503 })[status] || 503; }
function message(status) { return status === 'mfa_required' ? 'Complete Identity MFA before opening the tenant portal.' : status === 'forbidden' ? 'This account does not have an active tenant assignment.' : 'The tenant portal is temporarily unavailable.'; }

export async function GET(request) {
  const result = await getTenantPortalData({ page: new URL(request.url).searchParams.get('page') });
  if (result.status !== 'ok') return json({ error: { code: result.status, message: message(result.status) } }, statusCode(result.status));
  return json(result);
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: { code: 'request_denied', message: 'Cross-origin requests are not allowed.' } }, 403);
  let body;
  try { if (Number(request.headers.get('content-length') || 0) > 12_000) return json({ error: { code: 'invalid_request', message: 'Request body is too large.' } }, 413); body = await request.json(); } catch { return json({ error: { code: 'invalid_request', message: 'Request body is invalid.' } }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.action !== 'create_maintenance') return json({ error: { code: 'invalid_request', message: 'Unsupported tenant action.' } }, 422);
  const result = await createTenantMaintenanceRequest(body);
  if (result.status === 'created') return json({ id: result.id }, 201);
  return json({ error: { code: result.status, message: message(result.status) } }, statusCode(result.status));
}
