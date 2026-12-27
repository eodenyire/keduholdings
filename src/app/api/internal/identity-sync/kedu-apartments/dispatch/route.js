import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { signSyncRequest } from '@/lib/kedu-apartments/sync-crypto.mjs';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
function equalSecret(expected, supplied) {
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(supplied, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
function adminClient() {
  const url = process.env.NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL;
  const key = process.env.KEDU_IDENTITY_SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}

export async function POST(request) {
  const workerToken = process.env.KEDU_IDENTITY_APARTMENTS_SYNC_WORKER_TOKEN;
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  if (!equalSecret(workerToken, supplied)) return json({ error: 'authentication_required' }, 401);
  const secret = process.env.KEDU_APARTMENTS_IDENTITY_SYNC_HMAC_SECRET;
  const endpoint = process.env.KEDU_APARTMENTS_IDENTITY_SYNC_URL;
  const db = adminClient();
  if (!secret || !endpoint || !db) return json({ error: 'sync_unavailable' }, 503);
  let target;
  try {
    target = new URL(endpoint);
    const localAllowed = process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(target.hostname);
    if (target.protocol !== 'https:' && !localAllowed) return json({ error: 'sync_unavailable' }, 503);
  } catch { return json({ error: 'sync_unavailable' }, 503); }

  const { data: events, error: claimError } = await db.rpc('kedu_identity_claim_apartments_sync_events', { p_batch_size: 50, p_lease_seconds: 60 });
  if (claimError) return json({ error: 'sync_unavailable' }, 503);
  if (!events?.length) return json({ claimed: 0, acknowledged: 0, retrying: 0 });
  const envelope = {
    integration_key: 'kedu-apartments',
    events: events.map(({ event_id, tenant_id, entity_type, entity_id, entity_version, event_action, payload }) => ({
      event_id, tenant_id, entity_type, entity_id, entity_version, event_action, payload,
    })),
  };
  const rawBody = JSON.stringify(envelope);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = randomBytes(24).toString('base64url');
  let response;
  let responseBody = {};
  try {
    response = await fetch(target, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Kedu-Identity-Timestamp': timestamp,
        'X-Kedu-Identity-Nonce': nonce,
        'X-Kedu-Identity-Signature': signSyncRequest(secret, timestamp, nonce, rawBody),
      },
      body: rawBody,
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    responseBody = await response.json().catch(() => ({}));
  } catch { responseBody = {}; }
  const resultById = new Map((Array.isArray(responseBody.results) ? responseBody.results : []).map((result) => [result.event_id, result.status]));
  let acknowledged = 0;
  let retrying = 0;
  for (const event of events) {
    const deliveryStatus = response?.ok ? resultById.get(event.event_id) : null;
    if (deliveryStatus === 'received' || deliveryStatus === 'already_received') {
      const { error } = await db.rpc('kedu_identity_ack_apartments_sync_event', { p_event_id: event.event_id, p_lease_token: event.lease_token });
      if (!error) { acknowledged += 1; continue; }
    }
    await db.rpc('kedu_identity_retry_apartments_sync_event', {
      p_event_id: event.event_id,
      p_lease_token: event.lease_token,
      p_retry_after_seconds: deliveryStatus === 'conflict' ? 3600 : 30,
      p_safe_error_code: deliveryStatus === 'conflict' ? 'event_conflict' : 'delivery_failed',
    });
    retrying += 1;
  }
  return json({ claimed: events.length, acknowledged, retrying });
}
