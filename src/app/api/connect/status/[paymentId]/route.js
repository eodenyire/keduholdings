import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient, safeTokenEqual, sha256 } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, context) {
  if (!databaseReady()) return NextResponse.json({ error: 'Service setup is incomplete.' }, { status: 503 });
  const { paymentId } = await context.params;
  const token = new URL(request.url).searchParams.get('token') || '';
  if (!/^[0-9a-f-]{36}$/i.test(paymentId) || token.length < 32) return NextResponse.json({ error: 'Payment status not found.' }, { status: 404 });

  const db = getServiceClient();
  const { data, error } = await db
    .from('kwetu_payments')
    .select('id, status, amount_kes, mpesa_receipt_number, created_at, checkout_request_id, package:kwetu_packages(name, duration_minutes), location:kwetu_locations(name, ssid)')
    .eq('id', paymentId)
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: 'Payment status not found.' }, { status: 404 });
  const { data: tokenRow, error: tokenError } = await db.from('kwetu_payments').select('status_token_hash').eq('id', paymentId).maybeSingle();
  if (tokenError || !tokenRow || !safeTokenEqual(sha256(token), tokenRow.status_token_hash)) return NextResponse.json({ error: 'Payment status not found.' }, { status: 404 });

  const packageInfo = Array.isArray(data.package) ? data.package[0] : data.package;
  const location = Array.isArray(data.location) ? data.location[0] : data.location;
  const orphanedStkRequest = data.status === 'stk_pending' && !data.checkout_request_id && Date.now() - Date.parse(data.created_at) > 120000;
  const responseStatus = orphanedStkRequest ? 'review_required' : data.status;
  const messages = {
    stk_pending: 'Check your phone and approve the M-PESA request. Do not enter your PIN on this website.',
    paid_awaiting_network: 'Payment verified. The network is completing activation; if this takes more than a minute, contact support with your receipt.',
    active: 'Payment verified and internet access activated.',
    failed: 'Payment was not completed. No internet package was activated.',
    cancelled: 'Payment was cancelled. No internet package was activated.',
    review_required: 'This payment request needs staff review. Do not pay again; contact Kedu Connect support and share your reference.',
  };
  return NextResponse.json({
    status: responseStatus,
    amountKes: data.amount_kes,
    receipt: data.mpesa_receipt_number,
    packageName: packageInfo?.name || null,
    locationName: location?.name || null,
    ssid: location?.ssid || null,
    message: messages[responseStatus] || 'Your request is being checked.',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
