import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/kwetu-connect/server';
import { getKeduPropertiesAdminContext } from '@/lib/kedu-properties/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const HEADERS = { 'Cache-Control': 'private, no-store, max-age=0' };
const TYPES = new Set(['residential', 'commercial', 'land', 'mixed_use', 'development', 'other']);
const STATUSES = new Set(['planned', 'under_development', 'operational', 'other']);
const json = (data, status = 200) => NextResponse.json(data, { status, headers: HEADERS });
const isUuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const clean = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max ? value.trim() : null;

async function staffContext() {
  const context = await getKeduPropertiesAdminContext();
  if (!context.configured) return { response: json({ error: 'Kedu Properties database services are not configured.' }, 503) };
  if (!context.authenticated || !context.user) return { response: json({ error: 'Staff sign-in required.' }, 401) };
  if (!context.staff) return { response: json({ error: 'Authorized Kedu Properties staff required.' }, context.reason === 'staff_access_unavailable' ? 503 : 403) };
  return { context };
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}

function errorMessage(error) {
  if (error?.code === '42501') return 'Your Kedu Properties staff role is not authorized for this action.';
  if (error?.code === '23505') return 'A property with that name already exists.';
  if (error?.code === 'P0002') return 'The active property record was not found.';
  if (error?.code === '22023') return error.message || 'The property details are invalid.';
  return 'The Kedu Properties register is unavailable. No changes were confirmed.';
}

export async function GET() {
  try {
    const { context, response } = await staffContext();
    if (response) return response;
    const { data, error } = await getServiceClient().from('kedu_properties_register')
      .select('id, property_name, property_type, directions, description, development_status, is_public, is_active, archived_at, created_at, updated_at')
      .order('created_at', { ascending: false }).limit(500);
    if (error) return json({ error: 'Kedu Properties records are unavailable. Confirm the portfolio migration has been applied.' }, 503);
    return json({ staff: { displayName: context.staff.display_name || context.user.email || 'Staff', role: context.staff.role }, records: data || [] });
  } catch {
    return json({ error: 'Kedu Properties records are unavailable. Check server configuration and migration status.' }, 503);
  }
}

export async function POST(request) {
  try {
    if (!sameOrigin(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
    if (Number(request.headers.get('content-length') || 0) > 20_000) return json({ error: 'Request is too large.' }, 413);
    const { context, response } = await staffContext();
    if (response) return response;
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Invalid request body.' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request body.' }, 400);

    const db = getServiceClient();
    const actor = context.user.id;
    let result;
    if (body.action === 'create' || body.action === 'update') {
    const propertyName = clean(body.propertyName, 120);
    const propertyType = TYPES.has(body.propertyType) ? body.propertyType : null;
    const directions = clean(body.directions, 500);
    const description = typeof body.description === 'string' && body.description.trim().length <= 3000 ? body.description.trim() : null;
    const status = STATUSES.has(body.developmentStatus) ? body.developmentStatus : null;
    const isPublic = typeof body.isPublic === 'boolean' ? body.isPublic : null;
    if (!propertyName || !propertyType || !directions || description === null || !status || isPublic === null || (isPublic && status !== 'operational')) {
      return json({ error: 'Enter a name, type, location, valid status, description, and public visibility. Only operational properties can be public.' }, 400);
    }
    if (body.action === 'create') {
      result = await db.rpc('kedu_properties_create_record', {
        p_actor: actor, p_property_name: propertyName, p_property_type: propertyType,
        p_directions: directions, p_description: description,
        p_development_status: status, p_is_public: isPublic,
      });
    } else {
      if (!isUuid(body.id)) return json({ error: 'A valid property record id is required.' }, 400);
      result = await db.rpc('kedu_properties_update_record', {
        p_actor: actor, p_id: body.id, p_property_name: propertyName, p_property_type: propertyType,
        p_directions: directions, p_description: description,
        p_development_status: status, p_is_public: isPublic,
      });
    }
    } else if (body.action === 'archive') {
      if (!isUuid(body.id)) return json({ error: 'A valid property record id is required.' }, 400);
      result = await db.rpc('kedu_properties_archive_record', { p_actor: actor, p_id: body.id });
    } else {
      return json({ error: 'Unknown Kedu Properties operation.' }, 400);
    }
    if (result.error) return json({ error: errorMessage(result.error) }, result.error.code === '42501' ? 403 : 400);
    return json({ ok: true, result: result.data });
  } catch {
    return json({ error: 'Kedu Properties change could not be confirmed. Check server configuration and migration status.' }, 503);
  }
}
