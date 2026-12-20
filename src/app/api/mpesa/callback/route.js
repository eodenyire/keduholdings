import { NextResponse } from 'next/server';
import { activateNetworkService, databaseReady, getServiceClient, paymentReadiness, queryStkPayment, safeTokenEqual } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function metadataValue(items, name) {
  return items?.find((item) => item.Name === name)?.Value;
}

export async function POST(request) {
  const expectedToken = process.env.DARAJA_CALLBACK_TOKEN;
  const suppliedToken = new URL(request.url).searchParams.get('token');
  if (!safeTokenEqual(suppliedToken, expectedToken)) return NextResponse.json({ ResultCode: 1, ResultDesc: 'Not authorized' }, { status: 401 });
  if (!databaseReady()) return NextResponse.json({ ResultCode: 1, ResultDesc: 'Service unavailable' }, { status: 503 });

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid callback' }, { status: 400 });
  }
  const callback = payload?.Body?.stkCallback;
  const checkoutRequestId = callback?.CheckoutRequestID;
  if (!checkoutRequestId) return NextResponse.json({ ResultCode: 1, ResultDesc: 'Missing transaction reference' }, { status: 400 });

  const db = getServiceClient();
  const { data: payment, error } = await db.from('kwetu_payments')
    .select('id, location_id, package_id, phone_e164, amount_kes, status, checkout_request_id, location:kwetu_locations(id, slug, status), package:kwetu_packages(id, name, service_type, duration_minutes, data_limit_mb, download_mbps, upload_mbps)')
    .eq('checkout_request_id', checkoutRequestId)
    .maybeSingle();
  if (error || !payment) return NextResponse.json({ ResultCode: 0, ResultDesc: 'Callback received' });
  if (['active', 'paid_awaiting_network'].includes(payment.status)) return NextResponse.json({ ResultCode: 0, ResultDesc: 'Already processed' });
  if (payment.status !== 'stk_pending') return NextResponse.json({ ResultCode: 0, ResultDesc: 'Transaction is no longer pending' });

  const resultCode = Number(callback.ResultCode);
  if (resultCode !== 0) {
    const failedStatus = resultCode === 1032 ? 'cancelled' : 'failed';
    await db.from('kwetu_payments').update({
      status: failedStatus,
      failure_reason: String(callback.ResultDesc || 'M-PESA payment was not completed').slice(0, 180),
      callback_received_at: new Date().toISOString(),
    }).eq('id', payment.id).eq('status', 'stk_pending');
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Payment outcome recorded' });
  }

  const items = callback.CallbackMetadata?.Item || [];
  const amount = Number(metadataValue(items, 'Amount'));
  const receipt = String(metadataValue(items, 'MpesaReceiptNumber') || '');
  const phone = String(metadataValue(items, 'PhoneNumber') || '');
  if (!Number.isFinite(amount) || amount !== Number(payment.amount_kes) || receipt.length < 6 || phone !== payment.phone_e164) {
    await db.from('kwetu_payments').update({ status: 'review_required', failure_reason: 'Payment callback did not match the order.' }).eq('id', payment.id).eq('status', 'stk_pending');
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Transaction requires review' });
  }

  try {
    const query = await queryStkPayment(checkoutRequestId);
    if (Number(query.ResultCode) !== 0) {
      await db.from('kwetu_payments').update({ status: 'review_required', failure_reason: 'M-PESA status query did not confirm the payment.' }).eq('id', payment.id).eq('status', 'stk_pending');
      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Transaction requires review' });
    }
  } catch {
    // Do not activate on a callback alone when the independent Safaricom status query fails.
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Could not verify transaction; retry callback' }, { status: 503 });
  }

  const verifiedAt = new Date().toISOString();
  const { data: claimed, error: claimError } = await db.from('kwetu_payments').update({
    status: 'paid_awaiting_network',
    mpesa_receipt_number: receipt,
    callback_received_at: verifiedAt,
    payment_verified_at: verifiedAt,
    provider_result: callback,
  }).eq('id', payment.id).eq('status', 'stk_pending').select('id').maybeSingle();
  if (claimError) return NextResponse.json({ ResultCode: 1, ResultDesc: 'Payment record could not be updated' }, { status: 503 });
  if (!claimed) return NextResponse.json({ ResultCode: 0, ResultDesc: 'Already processed' });

  const location = Array.isArray(payment.location) ? payment.location[0] : payment.location;
  const packageInfo = Array.isArray(payment.package) ? payment.package[0] : payment.package;
  if (!paymentReadiness().ready.network || location?.status !== 'live') {
    await db.from('kwetu_payments').update({ status: 'review_required', failure_reason: 'Paid transaction is awaiting an authorized network activation setup.' }).eq('id', payment.id);
    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Payment verified; activation is pending setup' });
  }

  const now = new Date();
  const end = new Date(now.getTime() + Number(packageInfo.duration_minutes || 0) * 60_000);
  const { data: subscription, error: subscriptionError } = await db.from('kwetu_subscriptions').upsert({
    payment_id: payment.id,
    location_id: payment.location_id,
    package_id: payment.package_id,
    phone_e164: payment.phone_e164,
    status: 'provisioning',
    starts_at: now.toISOString(),
    expires_at: end.toISOString(),
  }, { onConflict: 'payment_id' }).select('id').single();
  if (subscriptionError || !subscription) return NextResponse.json({ ResultCode: 0, ResultDesc: 'Payment verified; activation is pending' });

  try {
    const activation = await activateNetworkService({ payment, packageInfo, location });
    await db.from('kwetu_subscriptions').update({ status: 'active', network_reference: activation.reference || null, activated_at: new Date().toISOString() }).eq('id', subscription.id);
    await db.from('kwetu_payments').update({ status: 'active', network_reference: activation.reference || null }).eq('id', payment.id).eq('status', 'paid_awaiting_network');
  } catch {
    // Payment remains verified; the administration console can retry provisioning without charging again.
    await db.from('kwetu_payments').update({ failure_reason: 'Payment verified; network activation needs retry.' }).eq('id', payment.id).eq('status', 'paid_awaiting_network');
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: 'Payment verified and activation request processed' });
}
