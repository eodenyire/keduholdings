import { createHmac, timingSafeEqual } from 'node:crypto';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ENTITY_TYPES = new Set(['tenant', 'scope', 'membership', 'role', 'role_permissions', 'role_assignment']);
const ACTIONS = new Set(['upsert', 'delete', 'snapshot']);

export function signSyncRequest(secret, timestamp, nonce, rawBody) {
  return createHmac('sha256', secret).update(`${timestamp}.${nonce}.${rawBody}`, 'utf8').digest('hex');
}

export function verifySyncRequest(secret, timestamp, nonce, rawBody, suppliedSignature, nowMs = Date.now()) {
  if (!secret || !/^\d{10}$/.test(timestamp || '') || !/^[A-Za-z0-9_-]{16,128}$/.test(nonce || '') || !/^[a-f0-9]{64}$/i.test(suppliedSignature || '')) return false;
  const timestampMs = Number(timestamp) * 1000;
  if (!Number.isFinite(timestampMs) || Math.abs(nowMs - timestampMs) > 5 * 60_000) return false;
  const expected = Buffer.from(signSyncRequest(secret, timestamp, nonce, rawBody), 'hex');
  const supplied = Buffer.from(suppliedSignature, 'hex');
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export function validSyncEvent(event, expectedTenantId) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return false;
  if (!UUID.test(event.event_id || '') || !UUID.test(event.tenant_id || '') || event.tenant_id !== expectedTenantId) return false;
  if (!ENTITY_TYPES.has(event.entity_type) || !UUID.test(event.entity_id || '') || !Number.isSafeInteger(event.entity_version) || event.entity_version < 1 || !ACTIONS.has(event.event_action)) return false;
  if (!event.payload || typeof event.payload !== 'object' || Array.isArray(event.payload)) return false;
  if (event.entity_type === 'role_permissions') {
    if (event.payload.role_id !== event.entity_id || !Array.isArray(event.payload.permission_keys) || event.payload.permission_keys.some((key) => typeof key !== 'string' || key.length > 160)) return false;
  } else if (event.payload.id !== event.entity_id) return false;
  if (event.payload.tenant_id && event.payload.tenant_id !== expectedTenantId) return false;
  return true;
}

export function sameSyncEvent(existing, incoming) {
  return existing.event_id === incoming.event_id
    && existing.integration_key === 'kedu-apartments'
    && existing.tenant_id === incoming.tenant_id
    && existing.entity_type === incoming.entity_type
    && existing.entity_id === incoming.entity_id
    && Number(existing.entity_version) === incoming.entity_version
    && existing.event_action === incoming.event_action
    && canonicalJson(existing.payload) === canonicalJson(incoming.payload);
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}
