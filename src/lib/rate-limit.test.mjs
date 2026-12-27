import assert from 'node:assert/strict';
import test from 'node:test';
import { clientKeyFromHeaders, evaluateWindow, firstHeaderValue, hashIdentifier } from './rate-limit.mjs';

test('firstHeaderValue takes the first proxy hop', () => {
  assert.equal(firstHeaderValue('203.0.113.10, 70.41.3.18'), '203.0.113.10');
  assert.equal(firstHeaderValue(['198.51.100.7, 10.0.0.1']), '198.51.100.7');
  assert.equal(firstHeaderValue(''), '');
  assert.equal(firstHeaderValue(undefined), '');
});

test('clientKeyFromHeaders prefers Vercel edge headers', () => {
  const headers = new Headers({
    'x-forwarded-for': '203.0.113.10',
    'x-vercel-forwarded-for': '198.51.100.23',
  });
  assert.equal(clientKeyFromHeaders(headers), '198.51.100.23');
});

test('clientKeyFromHeaders falls back to unknown-client', () => {
  assert.equal(clientKeyFromHeaders(new Headers()), 'unknown-client');
  assert.equal(clientKeyFromHeaders(undefined), 'unknown-client');
});

test('hashIdentifier is stable and does not equal the raw value', () => {
  const hashed = hashIdentifier('203.0.113.10');
  assert.equal(hashed, hashIdentifier('203.0.113.10'));
  assert.notEqual(hashed, '203.0.113.10');
  assert.match(hashed, /^[0-9a-f]{64}$/);
});

test('evaluateWindow allows requests under the limit', () => {
  const now = Date.parse('2026-12-27T13:00:00.000Z');
  const decision = evaluateWindow({ count: 2, windowStartMs: now - 1000 }, { limit: 5, windowMs: 60_000 }, now);
  assert.equal(decision.allowed, true);
  assert.equal(decision.remaining, 2);
  assert.equal(decision.retryAfterSeconds, 0);
});

test('evaluateWindow denies requests at the limit with retry-after', () => {
  const now = Date.parse('2026-12-27T13:00:30.000Z');
  const decision = evaluateWindow(
    { count: 5, windowStartMs: Date.parse('2026-12-27T13:00:00.000Z') },
    { limit: 5, windowMs: 60_000 },
    now,
  );
  assert.equal(decision.allowed, false);
  assert.equal(decision.remaining, 0);
  assert.equal(decision.retryAfterSeconds, 30);
});

test('evaluateWindow resets after the window expires', () => {
  const start = Date.parse('2026-12-27T13:00:00.000Z');
  const decision = evaluateWindow({ count: 99, windowStartMs: start }, { limit: 5, windowMs: 60_000 }, start + 60_000);
  assert.equal(decision.allowed, true);
  assert.equal(decision.remaining, 4);
});
