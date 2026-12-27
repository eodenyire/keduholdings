import { NextResponse } from 'next/server';
import { assignApartmentsRole, createApartmentsStaffInvitation, listApartmentsStaffForCurrentSession } from '@/lib/kedu-identity/apartments-staff';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function sameOrigin(request) { try { return new URL(request.headers.get('origin')).origin === new URL(request.url).origin; } catch { return false; } }
function statusCode(status) { return ({ unauthenticated: 401, forbidden: 403, mfa_required: 403, invalid: 422, duplicate: 409, setup_required: 503 })[status] || 503; }
function errorCode(status) { return ({ unauthenticated: 'authentication_required', forbidden: 'access_denied', mfa_required: 'mfa_required', invalid: 'invalid_request', duplicate: 'conflict', setup_required: 'apartments_access_not_configured' })[status] || 'identity_unavailable'; }
async function readBody(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 12_000) return null;
  const body = await request.json();
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const result = await listApartmentsStaffForCurrentSession({ page: params.get('page'), pageSize: params.get('pageSize'), invitationPage: params.get('invitePage'), search: params.get('q') || '' });
  if (result.status !== 'ok') return json({ error: { code: errorCode(result.status), message: 'Staff access could not be loaded for this account.' } }, statusCode(result.status));
  const optionsOnly = params.get('view') === 'options';
  if (optionsOnly) return json({ roles: result.roles, scopes: result.scopes, canInvite: result.canInvite, canAssign: result.canAssign, canSuspend: result.canSuspend });
  return json({ staff: result.staff, invitations: result.invitations, principal: result.principal, pagination: result.pagination, invitationPagination: result.invitationPagination });
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: { code: 'request_denied', message: 'Cross-origin requests are not allowed.' } }, 403);
  let body;
  try { body = await readBody(request); } catch { return json({ error: { code: 'invalid_request', message: 'Request body is invalid.' } }, 400); }
  if (!body) return json({ error: { code: 'invalid_request', message: 'Request body is invalid or too large.' } }, 400);
  let result;
  if (body.action === 'assign') {
    result = await assignApartmentsRole({ principalId: body.principalId, roleId: body.roleId, scopeId: body.scopeId, reason: body.reason });
    if (result.status === 'assigned') return json({ assignmentId: result.assignmentId }, 201);
  } else {
    result = await createApartmentsStaffInvitation({ email: body.email, roleId: body.roleId, scopeId: body.scopeId, reason: body.reason, origin: new URL(request.url).origin });
    if (result.status === 'created') return json({ invitation: result.invitation }, 201);
  }
  return json({ error: { code: errorCode(result.status), message: result.status === 'duplicate' ? 'This access already exists or an invitation is pending.' : 'The requested staff access could not be completed.' } }, statusCode(result.status));
}
