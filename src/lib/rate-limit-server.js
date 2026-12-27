import 'server-only';

import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';
import { clientKeyFromHeaders, evaluateWindow, hashIdentifier } from './rate-limit.mjs';

/**
 * Durable fixed-window rate limiting backed by Supabase.
 *
 * Why not in-memory? Vercel serverless functions are ephemeral and may run
 * in many concurrent instances, so an in-process counter cannot reliably
 * stop abuse of a public endpoint. Counts are stored in
 * public.kedu_rate_limit_buckets (see the rate-limit migration) and updated
 * through the kedu_rate_limit_consume RPC, which performs the read,
 * window rollover and increment atomically.
 *
 * Identifiers are SHA-256 hashed before storage; raw IPs are never saved.
 * Expired buckets are pruned opportunistically by the RPC.
 */

const TABLE = 'kedu_rate_limit_buckets';
const RPC = 'kedu_rate_limit_consume';

function denied(policy, retryAfterSeconds = 60) {
  return {
    allowed: false,
    limit: policy.limit,
    remaining: 0,
    retryAfterSeconds,
    resetAt: new Date(Date.now() + retryAfterSeconds * 1000).toISOString(),
    backend: 'unavailable',
  };
}

/**
 * Consume one unit from a rate-limit bucket.
 *
 * @param {object} options
 * @param {string} options.scope    Logical bucket scope, e.g. 'rides-demo-request'
 * @param {string} options.identifier  Raw identifier (usually client IP); hashed internally
 * @param {number} options.limit    Max requests per window
 * @param {number} options.windowMs Window length in milliseconds
 * @param {boolean} [options.failClosed=true]  When true (public endpoints), any
 *   storage failure denies the request. When false, failures fail open.
 * @returns {Promise<{allowed:boolean, limit:number, remaining:number, retryAfterSeconds:number, resetAt:string, backend:string}>}
 */
export async function consumeRateLimit({ scope, identifier, limit, windowMs, failClosed = true }) {
  const policy = { limit, windowMs };
  if (!databaseReady()) {
    return failClosed ? denied(policy) : { ...evaluateWindow({ count: 0, windowStartMs: 0 }, policy, Date.now()), backend: 'unconfigured-open' };
  }

  const bucketKey = hashIdentifier(`${scope}:${identifier || 'unknown'}`);
  const now = new Date();

  try {
    const { data, error } = await getServiceClient().rpc(RPC, {
      p_bucket_key: bucketKey,
      p_scope: scope,
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
      p_now: now.toISOString(),
    });
    if (error || !data) {
      console.error('Rate limit RPC failed:', error?.code || 'unknown');
      return failClosed ? denied(policy) : { ...evaluateWindow({ count: 0, windowStartMs: 0 }, policy, Date.now()), backend: 'error-open' };
    }

    const row = Array.isArray(data) ? data[0] : data;
    const allowed = row?.allowed === true;
    const retryAfterSeconds = allowed ? 0 : Math.max(1, Number(row?.retry_after_seconds) || 60);
    return {
      allowed,
      limit: Number(row?.limit_value) || limit,
      remaining: Math.max(0, Number(row?.remaining) || 0),
      retryAfterSeconds,
      resetAt: row?.reset_at || new Date(now.getTime() + windowMs).toISOString(),
      backend: 'supabase',
    };
  } catch (error) {
    console.error('Rate limit check failed:', error?.code || 'unknown');
    return failClosed ? denied(policy) : { ...evaluateWindow({ count: 0, windowStartMs: 0 }, policy, Date.now()), backend: 'error-open' };
  }
}

/**
 * In-memory fallback limiter for non-public, authenticated flows where
 * failing open is acceptable. Not used for the public demo endpoint.
 */
const memoryBuckets = new Map();

export function consumeMemoryRateLimit({ scope, identifier, limit, windowMs }) {
  const key = `${scope}:${hashIdentifier(identifier || 'unknown')}`;
  const nowMs = Date.now();
  const current = memoryBuckets.get(key);
  const decision = evaluateWindow(current || { count: 0, windowStartMs: 0 }, { limit, windowMs }, nowMs);

  if (decision.allowed) {
    const windowStartMs = current && nowMs - current.windowStartMs < windowMs && nowMs >= current.windowStartMs
      ? current.windowStartMs
      : nowMs;
    memoryBuckets.set(key, { count: (windowStartMs === current?.windowStartMs ? current.count : 0) + 1, windowStartMs });
  }
  return { ...decision, backend: 'memory' };
}

export function clientIdentifierFromRequest(request) {
  return clientKeyFromHeaders(request?.headers);
}

export function rateLimitHeaders(result) {
  return {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': result.resetAt,
    ...(result.allowed ? {} : { 'Retry-After': String(result.retryAfterSeconds) }),
  };
}

export { TABLE as RATE_LIMIT_TABLE };
