import { createHash } from 'node:crypto';

/**
 * Small, dependency-free rate-limit helpers.
 *
 * The pure functions here (clientKeyFromHeaders, hashIdentifier and
 * evaluateWindow) are unit tested in rate-limit.test.mjs. The stateful
 * stores live in rate-limit-server.js and are built on top of these.
 */

export function firstHeaderValue(value) {
  if (Array.isArray(value)) return firstHeaderValue(value[0]);
  if (typeof value !== 'string') return '';
  // x-forwarded-for is a comma separated chain; the first entry is the
  // original client as seen by the nearest trusted proxy (Vercel edge).
  return value.split(',')[0].trim();
}

function headerValue(headers, name) {
  if (!headers) return '';
  if (typeof headers.get === 'function') return firstHeaderValue(headers.get(name));
  return firstHeaderValue(headers[name] || headers[name.toLowerCase()]);
}

/**
 * Best-effort client identifier for a request.
 *
 * On Vercel the edge sets x-vercel-forwarded-for / x-real-ip. Behind other
 * proxies x-forwarded-for is used. Identifiers are hashed before storage so
 * raw IPs are never persisted in the rate-limit table.
 */
export function clientKeyFromHeaders(headers) {
  const ip =
    headerValue(headers, 'x-vercel-forwarded-for') ||
    headerValue(headers, 'x-real-ip') ||
    headerValue(headers, 'x-forwarded-for') ||
    headerValue(headers, 'cf-connecting-ip');
  return ip || 'unknown-client';
}

export function hashIdentifier(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

/**
 * Fixed-window evaluation.
 *
 * @param {{count:number, windowStartMs:number}} state
 * @param {{limit:number, windowMs:number}} policy
 * @param {number} nowMs
 * @returns {{allowed:boolean, limit:number, remaining:number, retryAfterSeconds:number, resetAt:string}}
 */
export function evaluateWindow(state, policy, nowMs) {
  const limit = Math.max(1, Math.floor(policy.limit) || 1);
  const windowMs = Math.max(1000, Math.floor(policy.windowMs) || 60_000);
  const windowStartMs = Number(state?.windowStartMs) || 0;
  const count = Number(state?.count) || 0;

  if (!windowStartMs || nowMs - windowStartMs >= windowMs || nowMs < windowStartMs) {
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: 0,
      resetAt: new Date(nowMs + windowMs).toISOString(),
    };
  }

  const resetAtMs = windowStartMs + windowMs;
  if (count < limit) {
    return {
      allowed: true,
      limit,
      remaining: limit - count - 1,
      retryAfterSeconds: 0,
      resetAt: new Date(resetAtMs).toISOString(),
    };
  }

  return {
    allowed: false,
    limit,
    remaining: 0,
    retryAfterSeconds: Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000)),
    resetAt: new Date(resetAtMs).toISOString(),
  };
}
