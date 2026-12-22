import { NextResponse } from 'next/server';
import { getServiceClient, getStaffContext } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request, context) {
  const staff = await getStaffContext();
  if (!staff.configured) return NextResponse.json({ error: 'Admin services are not configured.' }, { status: 503 });
  if (!staff.user || !staff.profile || !['group_admin', 'communication_manager'].includes(staff.profile.role)) return NextResponse.json({ error: 'A communication administrator is required.' }, { status: 403 });
  const { locationId } = await context.params;
  let input;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const db = getServiceClient();
  const { data: location, error: lookupError } = await db.from('kwetu_locations').select('id, name, status').eq('id', locationId).maybeSingle();
  if (lookupError || !location) return NextResponse.json({ error: 'Location not found.' }, { status: 404 });

  if (input.action === 'update-details') {
    if (location.status === 'live') return NextResponse.json({ error: 'Suspend this site before changing its name or SSID.' }, { status: 409 });
    const name = typeof input.name === 'string' ? input.name.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 60) : '';
    const town = typeof input.town === 'string' ? input.town.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 80) : '';
    const ssid = typeof input.ssid === 'string' ? input.ssid.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 32) : '';
    if (name.length < 2 || town.length < 2 || !ssid || Buffer.byteLength(ssid, 'utf8') > 32) {
      return NextResponse.json({ error: 'Enter a site name, town, and SSID of no more than 32 bytes.' }, { status: 400 });
    }
    const { data, error } = await db.from('kwetu_locations').update({ name, town, ssid }).eq('id', locationId).select('id, slug, name, town, ssid, status').single();
    if (error) return NextResponse.json({ error: 'Site settings could not be updated.' }, { status: 503 });
    return NextResponse.json({ location: data, note: 'Site identity updated. Recheck the router portal redirect before launching sales.' });
  }

  if (input.status === 'setup') {
    const { data, error } = await db.from('kwetu_locations').update({ status: 'setup' }).eq('id', locationId).select('id, status').single();
    if (error) return NextResponse.json({ error: 'Location status could not be updated.' }, { status: 503 });
    return NextResponse.json({ location: data });
  }
  if (input.status === 'suspended') {
    const { data, error } = await db.from('kwetu_locations').update({ status: 'suspended' }).eq('id', locationId).select('id, status').single();
    if (error) return NextResponse.json({ error: 'Location could not be suspended.' }, { status: 503 });
    return NextResponse.json({ location: data });
  }
  if (input.status !== 'live') return NextResponse.json({ error: 'Choose a supported site status.' }, { status: 400 });
  const allChecks = input.regulatoryApproved === true && input.upstreamResaleAuthorized === true && input.networkTested === true;
  if (!allChecks || input.confirmLocationName !== location.name) return NextResponse.json({ error: 'Complete every go-live check and confirm the exact location name.' }, { status: 409 });

  const { data, error } = await db.from('kwetu_locations').update({
    status: 'live',
    regulatory_approved: true,
    upstream_resale_authorized: true,
    network_tested: true,
    go_live_approved_at: new Date().toISOString(),
    go_live_approved_by: staff.user.id,
  }).eq('id', locationId).select('id, status, go_live_approved_at').single();
  if (error) return NextResponse.json({ error: 'Location could not be marked live.' }, { status: 503 });
  return NextResponse.json({ location: data, note: 'Site marked live. Package sales still require approved packages and the M-PESA/network integrations to be enabled.' });
}
