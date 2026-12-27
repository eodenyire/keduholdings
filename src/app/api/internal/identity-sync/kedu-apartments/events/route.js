import { NextResponse } from 'next/server';
import { verifySyncRequest, validSyncEvent, sameSyncEvent } from '@/lib/kedu-apartments/sync-crypto.mjs';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request) {
  const secret = process.env.KEDU_APARTMENTS_IDENTITY_SYNC_HMAC_SECRET;
  const tenantId = process.env.KEDU_HOLDINGS_IDENTITY_TENANT_ID;
  if (!secret || !tenantId || !UUID.test(tenantId) || !databaseReady()) return json({ error: 'sync_unavailable' }, 503);
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > 512_000) return json({ error: 'request_too_large' }, 413);
  let rawBody;
  try {
    rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > 512_000) return json({ error: 'request_too_large' }, 413);
  } catch { return json({ error: 'invalid_request' }, 400); }
  const timestamp = request.headers.get('x-kedu-identity-timestamp') || '';
  const nonce = request.headers.get('x-kedu-identity-nonce') || '';
  const signature = request.headers.get('x-kedu-identity-signature') || '';
  if (!verifySyncRequest(secret, timestamp, nonce, rawBody, signature)) return json({ error: 'signature_invalid' }, 401);
  let envelope;
  try { envelope = JSON.parse(rawBody); } catch { return json({ error: 'invalid_json' }, 400); }
  if (!envelope || envelope.integration_key !== 'kedu-apartments' || !Array.isArray(envelope.events) || envelope.events.length < 1 || envelope.events.length > 100) return json({ error: 'invalid_envelope' }, 422);
  if (!envelope.events.every((event) => validSyncEvent(event, tenantId))) return json({ error: 'invalid_event' }, 422);
  const db = getServiceClient();
  const expiresAt = new Date(Date.now() + 8 * 60_000).toISOString();
  const { data: claimed, error: nonceError } = await db.rpc('kedu_apartments_claim_identity_sync_nonce', { p_nonce: nonce, p_expires_at: expiresAt });
  if (nonceError) return json({ error: 'sync_unavailable' }, 503);
  if (claimed !== true) return json({ error: 'replayed_request' }, 409);
  const results = [];
  for (const event of envelope.events) {
    const row = {
      event_id: event.event_id,
      integration_key: 'kedu-apartments',
      tenant_id: event.tenant_id,
      entity_type: event.entity_type,
      entity_id: event.entity_id,
      entity_version: event.entity_version,
      event_action: event.event_action,
      payload: event.payload,
    };
    const { error } = await db.from('kedu_apartments_identity_sync_inbox').insert(row);
    if (!error) {
      results.push({ event_id: event.event_id, status: 'received' });
      continue;
    }
    if (error.code !== '23505') {
      results.push({ event_id: event.event_id, status: 'retry' });
      continue;
    }
    const { data: existing, error: lookupError } = await db.from('kedu_apartments_identity_sync_inbox')
      .select('event_id,integration_key,tenant_id,entity_type,entity_id,entity_version,event_action,payload')
      .or(`event_id.eq.${event.event_id},and(integration_key.eq.kedu-apartments,entity_type.eq.${event.entity_type},entity_id.eq.${event.entity_id},entity_version.eq.${event.entity_version})`)
      .limit(2);
    if (lookupError || !existing?.length) {
      results.push({ event_id: event.event_id, status: 'retry' });
      continue;
    }
    const exact = existing.some((prior) => sameSyncEvent(prior, row));
    results.push({ event_id: event.event_id, status: exact ? 'already_received' : 'conflict' });
  }
  const hasConflict = results.some((result) => result.status === 'conflict');
  const hasRetry = results.some((result) => result.status === 'retry');
  return json({ results }, hasConflict ? 409 : hasRetry ? 503 : 200);
}
