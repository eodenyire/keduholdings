import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient, safeTokenEqual } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function metadataValue(items, name) {
  return items?.find((item) => item.Name === name)?.Value;
}

export async function POST(request) {
  const suppliedToken = new URL(request.url).searchParams.get('token');
  if (!safeTokenEqual(suppliedToken, process.env.DARAJA_CALLBACK_TOKEN)) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Not authorized' }, { status: 401 });
  }
  if (!databaseReady()) return NextResponse.json({ ResultCode: 1, ResultDesc: 'Service unavailable' }, { status: 503 });

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid callback' }, { status: 400 });
  }

  const callback = payload?.Body?.stkCallback;
  const checkoutRequestId = String(callback?.CheckoutRequestID || '').trim();
  const merchantRequestId = String(callback?.MerchantRequestID || '').trim();
  const resultCode = Number(callback?.ResultCode);
  if (!checkoutRequestId || checkoutRequestId.length > 120 || !Number.isInteger(resultCode)) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Invalid transaction reference' }, { status: 400 });
  }

  const items = callback?.CallbackMetadata?.Item || [];
  const amount = metadataValue(items, 'Amount');
  const receipt = String(metadataValue(items, 'MpesaReceiptNumber') || '').trim().slice(0, 40);
  const phone = String(metadataValue(items, 'PhoneNumber') || '').trim().slice(0, 24);
  const eventPayload = {
    CheckoutRequestID: checkoutRequestId,
    MerchantRequestID: merchantRequestId.slice(0, 120),
    ResultCode: resultCode,
    ResultDesc: String(callback?.ResultDesc || '').slice(0, 180),
    Metadata: { Amount: amount ?? null, MpesaReceiptNumber: receipt || null, PhoneNumber: phone || null },
  };
  const fingerprint = createHash('sha256').update([checkoutRequestId, resultCode, receipt].join('|')).digest('hex');

  const db = getServiceClient();
  const { error } = await db.from('kwetu_provider_events').insert({
    provider_name: 'safaricom_daraja',
    event_key: `stk:${fingerprint}`,
    event_type: 'mpesa.stk.callback',
    checkout_request_id: checkoutRequestId,
    payload: eventPayload,
    status: 'received',
  });

  // Acknowledge only after durable storage or a unique-key duplicate has been confirmed.
  if (error && error.code !== '23505') {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Callback could not be stored; retry later' }, { status: 503 });
  }
  return NextResponse.json({ ResultCode: 0, ResultDesc: error ? 'Duplicate callback acknowledged' : 'Callback accepted for processing' });
}
