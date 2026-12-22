import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { databaseReady, getServiceClient, normalizeKenyanPhone, newAccessToken, paymentReadiness, sendStkPush, sha256 } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const readiness = paymentReadiness();
  if (!readiness.ready.database || !readiness.ready.daraja || !readiness.ready.network || !readiness.ready.worker) {
    return NextResponse.json({ error: 'Online payments are not enabled at this location yet.' }, { status: 503 });
  }
  if (process.env.KWETU_LIVE_SALES_ENABLED !== 'true') {
    return NextResponse.json({ error: 'Kedu Connect is not accepting live payments yet.' }, { status: 503 });
  }
  if (!databaseReady()) return NextResponse.json({ error: 'Service setup is incomplete.' }, { status: 503 });

  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Please refresh and try again.' }, { status: 400 });
  }

  const phone = normalizeKenyanPhone(input.phone);
  const packageId = String(input.packageId || '');
  const locationId = String(input.locationId || '');
  const idempotencyKey = String(input.idempotencyKey || '');
  if (!phone || !packageId || !locationId || !/^[0-9a-f-]{36}$/i.test(idempotencyKey)) {
    return NextResponse.json({ error: 'Enter a valid Kenyan mobile number and select an available package.' }, { status: 400 });
  }

  const db = getServiceClient();
  const { data: existing } = await db.from('kwetu_payments').select('id, status, status_token_hash').eq('idempotency_key', idempotencyKey).maybeSingle();
  if (existing) return NextResponse.json({ error: 'This payment request has already been submitted. Check your phone or refresh the portal.' }, { status: 409 });

  const { data: packageInfo, error: packageError } = await db
    .from('kwetu_packages')
    .select('id, name, service_type, price_kes, duration_minutes, data_limit_mb, download_mbps, upload_mbps, location:kwetu_locations!inner(id, slug, name, status)')
    .eq('id', packageId)
    .eq('location_id', locationId)
    .eq('active', true)
    .eq('service_type', 'hotspot')
    .eq('location.status', 'live')
    .maybeSingle();
  if (packageError || !packageInfo) return NextResponse.json({ error: 'That package is not currently available at this location.' }, { status: 404 });

  const location = Array.isArray(packageInfo.location) ? packageInfo.location[0] : packageInfo.location;
  const paymentId = randomUUID();
  const pollToken = newAccessToken();
  const accountReference = `KW${paymentId.replaceAll('-', '').slice(0, 10).toUpperCase()}`;
  const amount = Number(packageInfo.price_kes);
  if (!Number.isInteger(amount) || amount < 1) return NextResponse.json({ error: 'This package has an invalid price and cannot be purchased.' }, { status: 409 });

  const { error: insertError } = await db.from('kwetu_payments').insert({
    id: paymentId,
    location_id: location.id,
    package_id: packageInfo.id,
    phone_e164: phone,
    amount_kes: amount,
    account_reference: accountReference,
    idempotency_key: idempotencyKey,
    status: 'stk_pending',
    status_token_hash: sha256(pollToken),
  });
  if (insertError) return NextResponse.json({ error: 'We could not start the payment. Please try again shortly.' }, { status: 503 });

  let stk;
  try {
    stk = await sendStkPush({
      phone,
      amount,
      accountReference,
      description: `Kedu Connect ${location.slug} internet`,
    });
  } catch (error) {
    await db.from('kwetu_payments').update({ status: 'failed', failure_reason: String(error.message || 'Payment request failed').slice(0, 180) }).eq('id', paymentId).eq('status', 'stk_pending');
    return NextResponse.json({ error: 'Safaricom could not start the payment. No internet package was activated; you can retry.' }, { status: 502 });
  }

  let updateError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await db.from('kwetu_payments').update({
      merchant_request_id: stk.MerchantRequestID,
      checkout_request_id: stk.CheckoutRequestID,
      provider_response_description: stk.ResponseDescription || null,
    }).eq('id', paymentId).eq('status', 'stk_pending');
    updateError = result.error;
    if (!updateError) break;
  }
  return NextResponse.json({
    paymentId,
    pollToken,
    status: 'stk_pending',
    message: updateError
      ? 'The M-PESA request may have reached your phone. Do not submit another payment; check your phone and contact support if this page stays pending.'
      : 'Check your phone and approve the M-PESA request. Never share your M-PESA PIN with anyone.',
  }, { status: 202, headers: { 'Cache-Control': 'no-store' } });
}
