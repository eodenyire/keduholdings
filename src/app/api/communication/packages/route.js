import { NextResponse } from 'next/server';
import { getServiceClient, getStaffContext } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const managers = new Set(['group_admin', 'communication_manager', 'site_manager']);

async function authorized() {
  const context = await getStaffContext();
  if (!context.configured) return { response: NextResponse.json({ error: 'Admin services are not configured.' }, { status: 503 }) };
  if (!context.user || !context.profile || !managers.has(context.profile.role)) return { response: NextResponse.json({ error: 'Staff authorization required.' }, { status: 403 }) };
  return { context };
}

export async function GET() {
  const result = await authorized();
  if (result.response) return result.response;
  const { context } = result;
  const db = getServiceClient();
  let query = db.from('kwetu_packages').select('id, location_id, name, service_type, price_kes, duration_minutes, data_limit_mb, download_mbps, upload_mbps, active, location:kwetu_locations(name, slug, status)').order('created_at', { ascending: false }).limit(250);
  if (context.profile.role === 'site_manager') query = query.eq('location_id', context.profile.location_id);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Package list is unavailable.' }, { status: 503 });
  return NextResponse.json({ packages: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  const result = await authorized();
  if (result.response) return result.response;
  const { context } = result;
  let input;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'Invalid package details.' }, { status: 400 }); }
  const name = String(input.name || '').trim().slice(0, 60);
  const rawLocationIds = Array.isArray(input.locationIds) ? input.locationIds : [input.locationId];
  const locationIds = [...new Set(rawLocationIds.map((value) => String(value || '')))];
  const serviceType = String(input.serviceType || 'hotspot');
  const priceKes = Number(input.priceKes);
  const durationMinutes = input.durationMinutes === '' || input.durationMinutes == null ? null : Number(input.durationMinutes);
  const dataLimitMb = input.dataLimitMb === '' || input.dataLimitMb == null ? null : Number(input.dataLimitMb);
  const downloadMbps = input.downloadMbps === '' || input.downloadMbps == null ? null : Number(input.downloadMbps);
  const uploadMbps = input.uploadMbps === '' || input.uploadMbps == null ? null : Number(input.uploadMbps);
  if (!name || locationIds.length < 1 || locationIds.length > 30 || locationIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id)) || !['hotspot', 'home_broadband', 'office_broadband'].includes(serviceType) || !Number.isInteger(priceKes) || priceKes < 1) {
    return NextResponse.json({ error: 'Enter a package name, one or more valid sites, service type and whole-number KES price.' }, { status: 400 });
  }
  if (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes < 1)) return NextResponse.json({ error: 'Duration must be a positive number of minutes.' }, { status: 400 });
  if (dataLimitMb !== null && (!Number.isInteger(dataLimitMb) || dataLimitMb < 1)) return NextResponse.json({ error: 'Data limit must be a positive number of MB.' }, { status: 400 });
  if (context.profile.role === 'site_manager' && (locationIds.length !== 1 || context.profile.location_id !== locationIds[0])) return NextResponse.json({ error: 'You can only manage packages at your assigned location.' }, { status: 403 });

  const db = getServiceClient();
  const { data: locations, error: locationError } = await db.from('kwetu_locations').select('id, status').in('id', locationIds);
  if (locationError || !locations || locations.length !== locationIds.length) return NextResponse.json({ error: 'One or more sites could not be found.' }, { status: 404 });
  const drafts = locations.map((location) => ({
    location_id: location.id,
    name,
    service_type: serviceType,
    price_kes: priceKes,
    duration_minutes: durationMinutes,
    data_limit_mb: dataLimitMb,
    download_mbps: Number.isFinite(downloadMbps) && downloadMbps > 0 ? downloadMbps : null,
    upload_mbps: Number.isFinite(uploadMbps) && uploadMbps > 0 ? uploadMbps : null,
    active: false,
  }));
  const { data, error } = await db.from('kwetu_packages').insert(drafts).select('id, location_id, name, price_kes, duration_minutes, data_limit_mb, download_mbps, upload_mbps, active');
  if (error) return NextResponse.json({ error: 'Package drafts could not be saved. Check for duplicate names at the selected sites.' }, { status: 409 });
  const allSitesLive = locations.every((location) => location.status === 'live');
  return NextResponse.json({ packages: data || [], note: allSitesLive ? 'Draft packages saved to each selected site. Activate only after confirming the approved service and price.' : 'Draft packages saved to each selected site. Planned sites cannot sell until separately tested and approved.' }, { status: 201 });
}
