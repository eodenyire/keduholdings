import { NextResponse } from 'next/server';
import { getServiceClient, getStaffContext } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request, context) {
  const staff = await getStaffContext();
  if (!staff.configured) return NextResponse.json({ error: 'Admin services are not configured.' }, { status: 503 });
  const allowed = ['group_admin', 'communication_manager', 'site_manager'];
  if (!staff.user || !staff.profile || !allowed.includes(staff.profile.role)) return NextResponse.json({ error: 'Staff authorization required.' }, { status: 403 });
  const { packageId } = await context.params;
  let input;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  if (typeof input.active !== 'boolean') return NextResponse.json({ error: 'Choose whether this package should be active.' }, { status: 400 });
  const db = getServiceClient();
  const { data: existing, error: lookupError } = await db.from('kwetu_packages').select('id, location_id, location:kwetu_locations(status)').eq('id', packageId).maybeSingle();
  if (lookupError || !existing) return NextResponse.json({ error: 'Package not found.' }, { status: 404 });
  if (staff.profile.role === 'site_manager' && staff.profile.location_id !== existing.location_id) return NextResponse.json({ error: 'You can only manage packages at your assigned location.' }, { status: 403 });
  const location = Array.isArray(existing.location) ? existing.location[0] : existing.location;
  if (input.active && location?.status !== 'live') return NextResponse.json({ error: 'A package cannot be activated until its location is marked live.' }, { status: 409 });
  const { data, error } = await db.from('kwetu_packages').update({ active: input.active }).eq('id', packageId).select('id, active').single();
  if (error) return NextResponse.json({ error: 'Package status could not be updated.' }, { status: 503 });
  return NextResponse.json({ package: data });
}
