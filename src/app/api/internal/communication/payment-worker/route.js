import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient, paymentReadiness, queryStkPayment, safeTokenEqual } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function metadataValue(items, name) {
  return items?.find((item) => item.Name === name)?.Value;
}

function workerAuthorized(request) {
  const expected = process.env.KWETU_WORKER_TOKEN || process.env.CRON_SECRET;
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  return safeTokenEqual(supplied, expected);
}

async function handle(request) {
  if (!workerAuthorized(request)) return NextResponse.json({ error: 'Worker authorization required.' }, { status: 401 });
  const readiness = paymentReadiness();
  if (!databaseReady() || !readiness.ready.daraja) return NextResponse.json({ error: 'Payment verification is not configured.' }, { status: 503 });

  const db = getServiceClient();
  const workerId = randomUUID();
  const { data: events, error: claimError } = await db.rpc('kwetu_claim_provider_events', { p_worker_id: workerId, p_limit: 5 });
  if (claimError) return NextResponse.json({ error: 'Payment events could not be claimed.' }, { status: 503 });

  let processed = 0;
  let retried = 0;
  let review = 0;
  for (const event of events || []) {
    const callback = event.payload || {};
    const code = Number(callback.ResultCode);
    try {
      const { data: payment, error: paymentError } = await db.from('kwetu_payments')
        .select('id, phone_e164, amount_kes, status, checkout_request_id, merchant_request_id')
        .eq('checkout_request_id', event.checkout_request_id)
        .maybeSingle();
      if (paymentError) throw new Error('Payment lookup failed');
      if (!payment) {
        const exhausted = Number(event.attempts) >= 10;
        const { error: finishError } = await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: exhausted ? 'needs_review' : 'retry', p_error: 'Checkout reference not yet linked to the stored payment.' });
        if (finishError) throw new Error('Provider event could not be safely completed');
        if (exhausted) review += 1;
        else retried += 1;
        continue;
      }
      if (['active', 'paid_awaiting_network'].includes(payment.status)) {
        await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: 'processed', p_error: null });
        processed += 1;
        continue;
      }
      if (payment.status !== 'stk_pending') {
        await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: 'needs_review', p_error: `Payment is in state ${payment.status}.` });
        review += 1;
        continue;
      }

      if (code !== 0) {
        const status = code === 1032 ? 'cancelled' : 'failed';
        const { error: updateError } = await db.from('kwetu_payments').update({
          status,
          failure_reason: String(callback.ResultDesc || 'M-PESA payment was not completed').slice(0, 180),
          callback_received_at: new Date().toISOString(),
        }).eq('id', payment.id).eq('status', 'stk_pending');
        if (updateError) throw new Error('Payment failure state could not be saved');
        await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: 'processed', p_error: null });
        processed += 1;
        continue;
      }

      const metadata = callback.Metadata || {};
      const amount = Number(metadata.Amount);
      const receipt = String(metadata.MpesaReceiptNumber || '').trim();
      const phone = String(metadata.PhoneNumber || '').trim();
      const merchantMatches = !payment.merchant_request_id || !callback.MerchantRequestID || payment.merchant_request_id === callback.MerchantRequestID;
      if (!Number.isInteger(amount) || amount !== Number(payment.amount_kes) || receipt.length < 6 || phone !== payment.phone_e164 || !merchantMatches) {
        const { error: finishError } = await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: 'needs_review', p_error: 'Callback amount, phone, merchant or receipt did not match the order.' });
        if (finishError) throw new Error('Payment mismatch could not be safely recorded for review');
        review += 1;
        continue;
      }

      const query = await queryStkPayment(event.checkout_request_id);
      const queryReferenceMatches = !query.CheckoutRequestID || query.CheckoutRequestID === event.checkout_request_id;
      if (Number(query.ResultCode) !== 0 || !queryReferenceMatches) {
        const exhausted = Number(event.attempts) >= 10;
        const { error: finishError } = await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: exhausted ? 'needs_review' : 'retry', p_error: 'Independent M-PESA status query has not confirmed this transaction.' });
        if (finishError) throw new Error('Payment verification result could not be safely recorded');
        if (exhausted) review += 1;
        else retried += 1;
        continue;
      }

      const { error: confirmError } = await db.rpc('kwetu_confirm_verified_payment', {
        p_payment_id: payment.id,
        p_checkout_request_id: event.checkout_request_id,
        p_provider_event_id: event.id,
        p_worker_id: workerId,
        p_amount: amount,
        p_receipt: receipt,
        p_phone: phone,
        p_callback: {
          CheckoutRequestID: event.checkout_request_id,
          MerchantRequestID: callback.MerchantRequestID || null,
          ResultCode: code,
          Metadata: { Amount: amount, MpesaReceiptNumber: receipt, PhoneNumber: phone },
        },
      });
      if (confirmError) {
        const message = String(confirmError.message || 'Payment could not be confirmed').slice(0, 350);
        const permanent = /receipt is already allocated|different provider receipt|does not match|no longer pending|not live|reserved for hotspot/i.test(message);
        const exhausted = Number(event.attempts) >= 10;
        if (permanent || exhausted) {
          const { error: finishError } = await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: permanent ? 'needs_review' : 'dead_letter', p_error: message });
          if (finishError) throw new Error('Payment review state could not be safely recorded');
          review += 1;
        } else {
          const { error: finishError } = await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: 'retry', p_error: message });
          if (finishError) throw new Error('Payment verification retry could not be safely recorded');
          retried += 1;
        }
        continue;
      }
      processed += 1;
    } catch (error) {
      const message = String(error?.message || 'Payment event processing failed').slice(0, 350);
      const exhausted = Number(event.attempts) >= 10;
      const { error: finishError } = await db.rpc('kwetu_finish_provider_event', { p_event_id: event.id, p_worker_id: workerId, p_status: exhausted ? 'dead_letter' : 'retry', p_error: message });
      if (finishError) {
        retried += 1;
        continue;
      }
      if (exhausted) review += 1;
      else retried += 1;
    }
  }

  return NextResponse.json({ claimed: (events || []).length, processed, retried, needsReview: review }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) { return handle(request); }
export async function GET(request) { return handle(request); }
