import { NextResponse } from 'next/server';
import { paymentReadiness } from '@/lib/kwetu-connect/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const readiness = paymentReadiness();
  return NextResponse.json({
    mode: readiness.missing.length ? 'setup' : 'ready',
    services: readiness.ready,
    locations: ['Chala', 'Taveta', 'Wundanyi', 'Voi', 'Mwatate'],
    acceptsPayments: readiness.missing.length === 0 && process.env.KWETU_LIVE_SALES_ENABLED === 'true',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
