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
  const locationId = String(input.locationId || '');
  const serviceType = String(input.serviceType || 'hotspot');
  const priceKes = Number(input.priceKes);
  const durationMinutes = input.durationMinutes === '' || input.durationMinutes == null ? null : Number(input.durationMinutes);
  const dataLimitMb = input.dataLimitMb === '' || input.dataLimitMb == null ? null : Number(input.dataLimitMb);
  const downloadMbps = input.downloadMbps === '' || input.downloadMbps == null ? null : Number(input.downloadMbps);
  const uploadMbps = input.uploadMbps === '' || input.uploadMbps == null ? null : Number(input.uploadMbps);
  if (!name || !/^[0-9a-f-]{36}$/i.test(locationId) || !['hotspot', 'home_broadband', 'office_broadband'].includes(serviceType) || !Number.isInteger(priceKes) || priceKes < 1) {
    return NextResponse.json({ error: 'Enter a package name, location, service type and valid whole-number KES price.' }, { status: 400 });
  }
  if (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes < 1)) return NextResponse.json({ error: 'Duration must be a positive number of minutes.' }, { status: 400 });
  if (dataLimitMb !== null && (!Number.isInteger(dataLimitMb) || dataLimitMb < 1)) return NextResponse.json({ error: 'Data limit must be a positive number of MB.' }, { status: 400 });
  if (context.profile.role === 'site_manager' && context.profile.location_id !== locationId) return NextResponse.json({ error: 'You can only manage packages at your assigned location.' }, { status: 403 });

  const db = getServiceClient();
  const { data: location, error: locationError } = await db.from('kwetu_locations').select('id, status').eq('id', locationId).maybeSingle();
  if (locationError || !location) return NextResponse.json({ error: 'Location not found.' }, { status: 404 });
  const { data, error } = await db.from('kwetu_packages').insert({
    location_id: locationId,
    name,
    service_type: serviceType,
    price_kes: priceKes,
    duration_minutes: durationMinutes,
    data_limit_mb: dataLimitMb,
    download_mbps: Number.isFinite(downloadMbps) && downloadMbps > 0 ? downloadMbps : null,
    upload_mbps: Number.isFinite(uploadMbps) && uploadMbps > 0 ? uploadMbps : null,
    active: false,
  }).select('id, name, price_kes, active').single();
  if (error) return NextResponse.json({ error: 'Package could not be saved. Check for a duplicate name at this site.' }, { status: 409 });
  return NextResponse.json({ package: data, note: location.status === 'live' ? 'Saved as a draft. Activate it only after confirming the service and price.' : 'Saved as a draft; the location is not live, so customers cannot buy it.' }, { status: 201 });
}
