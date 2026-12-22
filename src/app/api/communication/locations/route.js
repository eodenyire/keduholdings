import { NextResponse } from 'next/server';
import { getServiceClient, getStaffContext } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const siteAdministrators = new Set(['group_admin', 'communication_manager']);

async function authorize({ manage = false } = {}) {
  const staff = await getStaffContext();
  if (!staff.configured) return { response: NextResponse.json({ error: 'Admin services are not configured.' }, { status: 503 }) };
  if (!staff.user || !staff.profile) return { response: NextResponse.json({ error: 'Staff authorization required.' }, { status: 403 }) };
  if (manage && !siteAdministrators.has(staff.profile.role)) {
    return { response: NextResponse.json({ error: 'A group or communication administrator is required to manage hotspot sites.' }, { status: 403 }) };
  }
  return { staff };
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, maxLength);
}

export async function GET() {
  const auth = await authorize();
  if (auth.response) return auth.response;
  const db = getServiceClient();
  let query = db.from('kwetu_locations')
    .select('id, slug, name, town, county, ssid, status, regulatory_approved, upstream_resale_authorized, network_tested, created_at')
    .order('town').order('name').limit(100);
  if (auth.staff.profile.role === 'site_manager') {
    if (!auth.staff.profile.location_id) return NextResponse.json({ locations: [] }, { headers: { 'Cache-Control': 'no-store' } });
    query = query.eq('id', auth.staff.profile.location_id);
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Hotspot sites are unavailable.' }, { status: 503 });
  return NextResponse.json({ locations: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  const auth = await authorize({ manage: true });
  if (auth.response) return auth.response;
  let input;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'Invalid hotspot site details.' }, { status: 400 }); }

  const name = cleanText(input.name, 60);
  const town = cleanText(input.town, 80);
  const ssid = cleanText(input.ssid, 32);
  const slug = cleanText(input.slug, 64).toLowerCase();
  if (name.length < 2 || town.length < 2 || !ssid || Buffer.byteLength(ssid, 'utf8') > 32 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return NextResponse.json({ error: 'Enter a site name, town, SSID (up to 32 bytes), and a unique URL slug using letters, numbers and hyphens.' }, { status: 400 });
  }

  const db = getServiceClient();
  const { data, error } = await db.from('kwetu_locations').insert({
    slug,
    name,
    town,
    county: 'Taita Taveta',
    ssid,
    status: 'planned',
    regulatory_approved: false,
    upstream_resale_authorized: false,
    network_tested: false,
  }).select('id, slug, name, town, county, ssid, status').single();
  if (error) {
    return NextResponse.json({ error: error.code === '23505' ? 'That site URL slug is already in use.' : 'Hotspot site could not be saved.' }, { status: error.code === '23505' ? 409 : 503 });
  }
  return NextResponse.json({ location: data, note: 'Site saved as planned. It is not visible as live coverage and cannot accept sales until separately tested and approved.' }, { status: 201 });
}
