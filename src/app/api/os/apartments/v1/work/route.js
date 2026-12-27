import { NextResponse } from 'next/server';
import { createApartmentsWorkItem, listApartmentsWork, recordApartmentsSecurityIncident } from '@/lib/kedu-apartments/identity-work';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }
function statusCode(status) { return ({ unauthenticated: 401, forbidden: 403, mfa_required: 403, invalid: 422, invalid_transition: 409, not_found: 404, scope_unavailable: 404, setup_required: 503 })[status] || 503; }
function publicCode(status) { return ({ unauthenticated: 'authentication_required', forbidden: 'access_denied', mfa_required: 'mfa_required', invalid: 'invalid_request', invalid_transition: 'invalid_transition', not_found: 'not_found', scope_unavailable: 'scope_unavailable', setup_required: 'apartments_access_not_configured' })[status] || 'identity_unavailable'; }
async function readBody(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 20_000) return null;
  const body = await request.json();
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}
function failure(result, fallback) {
  return json({ error: { code: publicCode(result.status), message: result.status === 'forbidden' ? 'Your current Kedu Identity access does not permit this action.' : fallback } }, statusCode(result.status));
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const result = await listApartmentsWork({ page: params.get('page'), incidentPage: params.get('incidentPage') });
  if (result.status !== 'ok') return failure(result, 'The work area could not be loaded.');
  return json(result);
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: { code: 'request_denied', message: 'Cross-origin requests are not allowed.' } }, 403);
  let body;
  try { body = await readBody(request); } catch { return json({ error: { code: 'invalid_request', message: 'Request body is invalid.' } }, 400); }
  if (!body) return json({ error: { code: 'invalid_request', message: 'Request body is invalid or too large.' } }, 400);
  const result = body.action === 'report_incident'
    ? await recordApartmentsSecurityIncident(body)
    : body.action === 'create_work_item'
      ? await createApartmentsWorkItem(body)
      : { status: 'invalid' };
  if (result.status === 'created') return json({ id: result.workItemId || result.incidentId }, 201);
  return failure(result, 'The requested work action could not be completed.');
}
