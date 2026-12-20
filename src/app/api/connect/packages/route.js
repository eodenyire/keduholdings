import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!databaseReady()) {
    return NextResponse.json({ configured: false, packages: [], message: 'Kwetu Connect is preparing its service catalogue.' }, { status: 503 });
  }
  const db = getServiceClient();
  const { data, error } = await db
    .from('kwetu_packages')
    .select('id, name, service_type, price_kes, duration_minutes, data_limit_mb, download_mbps, upload_mbps, location:kwetu_locations!inner(id, slug, name, ssid, status)')
    .eq('active', true)
    .eq('service_type', 'hotspot')
    .eq('location.status', 'live')
    .order('price_kes', { ascending: true })
    .limit(60);
  if (error) return NextResponse.json({ configured: false, packages: [], message: 'Service catalogue is temporarily unavailable.' }, { status: 503 });
  return NextResponse.json({ configured: true, packages: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
}
