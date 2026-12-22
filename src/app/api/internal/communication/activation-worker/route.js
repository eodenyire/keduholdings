import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { activateNetworkService, databaseReady, getServiceClient, paymentReadiness, safeTokenEqual } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function workerAuthorized(request) {
  const expected = process.env.KWETU_WORKER_TOKEN || process.env.CRON_SECRET;
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  return safeTokenEqual(supplied, expected);
}

async function handle(request) {
  if (!workerAuthorized(request)) return NextResponse.json({ error: 'Worker authorization required.' }, { status: 401 });
  const readiness = paymentReadiness();
  if (!databaseReady() || !readiness.ready.network) return NextResponse.json({ error: 'Network activation is not configured.' }, { status: 503 });

  let requestedLimit = 3;
  if (request.method === 'POST') {
    try {
      const body = await request.json();
      if (body.limit !== undefined) requestedLimit = Number(body.limit);
    } catch { return NextResponse.json({ error: 'Invalid worker request.' }, { status: 400 }); }
  }
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 10) return NextResponse.json({ error: 'Limit must be between 1 and 10.' }, { status: 400 });

  const db = getServiceClient();
  const workerId = randomUUID();
  const { data: events, error: claimError } = await db.rpc('kwetu_claim_activation_events', { p_worker_id: workerId, p_limit: requestedLimit });
  if (claimError) return NextResponse.json({ error: 'Activation events could not be claimed.' }, { status: 503 });

  let delivered = 0;
  let retried = 0;
  let needsReview = 0;
  for (const event of events || []) {
    try {
      const { data: payment, error } = await db.from('kwetu_payments')
        .select('id, location_id, package_id, phone_e164, status, network_reference, location:kwetu_locations(id, slug, name, town, ssid, status), package:kwetu_packages(id, name, service_type, duration_minutes, data_limit_mb, download_mbps, upload_mbps)')
        .eq('id', event.payment_id)
        .maybeSingle();
      if (error || !payment) throw new Error('Verified payment or service record was not found');
      if (payment.status === 'active') {
        const { error: doneError } = await db.rpc('kwetu_finish_activation_event', { p_event_id: event.id, p_worker_id: workerId, p_network_reference: payment.network_reference || '' });
        if (doneError) throw new Error('Activation completion could not be recorded');
        delivered += 1;
        continue;
      }
      if (payment.status !== 'paid_awaiting_network') throw new Error('Payment is not in the verified activation state');
      const location = Array.isArray(payment.location) ? payment.location[0] : payment.location;
      const packageInfo = Array.isArray(payment.package) ? payment.package[0] : payment.package;
      if (!location || location.status !== 'live' || !packageInfo || packageInfo.service_type !== 'hotspot') throw new Error('The hotspot site or package is no longer eligible');

      const activation = await activateNetworkService({ payment, packageInfo, location });
      const { error: doneError } = await db.rpc('kwetu_finish_activation_event', {
        p_event_id: event.id,
        p_worker_id: workerId,
        p_network_reference: String(activation.reference || '').slice(0, 180),
      });
      if (doneError) throw new Error('Network accepted activation but the result could not be saved; the idempotent event will retry');
      delivered += 1;
    } catch (error) {
      const message = String(error?.message || 'Network activation failed').slice(0, 350);
      const { error: failError } = await db.rpc('kwetu_fail_activation_event', { p_event_id: event.id, p_worker_id: workerId, p_error: message });
      if (failError) retried += 1;
      else {
        const { data: failedEvent } = await db.from('kwetu_activation_outbox').select('status').eq('id', event.id).maybeSingle();
        if (failedEvent?.status === 'dead_letter') needsReview += 1;
        else retried += 1;
      }
    }
  }

  return NextResponse.json({ claimed: (events || []).length, delivered, retried, needsReview }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) { return handle(request); }
export async function GET(request) { return handle(request); }
