import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!databaseReady()) {
    return NextResponse.json({ configured: false, locations: [], message: 'Kedu Connect site configuration is not ready.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  const { data, error } = await getServiceClient().from('kwetu_locations')
    .select('id, slug, name, town, ssid, status')
    .eq('status', 'live')
    .order('town').order('name').limit(100);
  if (error) {
    return NextResponse.json({ configured: false, locations: [], message: 'Kedu Connect site configuration is temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  return NextResponse.json({ configured: true, locations: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
}
