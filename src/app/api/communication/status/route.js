import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient, paymentReadiness } from '@/lib/kwetu-connect/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const readiness = paymentReadiness();
  let locations = [];
  let databaseAvailable = false;
  if (databaseReady()) {
    try {
      const { data, error } = await getServiceClient().from('kwetu_locations').select('slug, name, town, ssid').eq('status', 'live').order('town').limit(100);
      if (!error) {
        databaseAvailable = true;
        locations = data || [];
      }
    } catch { /* Do not claim live sites when their configuration cannot be verified. */ }
  }
  const services = { ...readiness.ready, database: readiness.ready.database && databaseAvailable };
  const allReady = Object.values(services).every(Boolean);
  return NextResponse.json({
    mode: allReady ? 'ready' : 'setup',
    services,
    locations: locations.map((item) => item.ssid),
    sites: locations,
    acceptsPayments: allReady && process.env.KWETU_LIVE_SALES_ENABLED === 'true',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
