import { NextResponse } from 'next/server';
import { paymentReadiness } from '@/lib/kwetu-connect/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const state = paymentReadiness();
  return NextResponse.json({
    livePaymentsEnabled: process.env.KEDU_RIDES_LIVE_PAYMENTS_ENABLED === 'true',
    darajaEnvironment: process.env.DARAJA_ENVIRONMENT || 'not configured',
    darajaConfigured: state.ready.daraja,
    callbackConfigured: Boolean(process.env.DARAJA_CALLBACK_URL && process.env.DARAJA_CALLBACK_TOKEN),
    missing: state.missing.filter((key) => key.startsWith('DARAJA_') || key === 'KWETU_WORKER_TOKEN or CRON_SECRET'),
    tested: false,
    note: 'Readiness only. This endpoint never sends an STK Push or marks a payment paid.',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
