import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeKenyanPhone, validateRideRequest } from './validation.mjs';

test('normalizes valid Kenyan rider phones', () => {
  assert.equal(normalizeKenyanPhone('0712 345 678'), '254712345678');
  assert.equal(normalizeKenyanPhone('+254 712 345 678'), '254712345678');
});

test('rejects invalid ride requests and missing consent', () => {
  const result = validateRideRequest({ customerName: 'Rider', customerPhone: '0712345678', origin: 'Voi', destination: 'Mwatate', rideMode: 'car', passengers: 1, consent: false });
  assert.equal(result.ok, false);
  assert.match(result.error, /consent|notes/i);
});

test('accepts and sanitizes a scheduled ride request', () => {
  const result = validateRideRequest({
    requestMode: 'customer', customerName: '  Amina  ', customerPhone: '0712345678', customerEmail: 'a@example.com',
    origin: ' Voi ', destination: ' Mwatate ', pickupNote: '  Near market ', dropoffNote: ' Main road ',
    rideMode: 'car', passengers: '2', fareQuoteKes: 550, requestedFor: '2026-12-23T09:00:00+03:00', consent: true,
  });
  assert.deepEqual(result, { ok: true, data: {
    requestMode: 'customer', customerName: 'Amina', customerPhone: '254712345678', customerEmail: 'a@example.com',
    origin: 'Voi', destination: 'Mwatate', pickupNote: 'Near market', dropoffNote: 'Main road', rideMode: 'car',
    passengers: 2, fareQuoteKes: 550, requestedFor: '2026-12-23T09:00:00+03:00', consent: true,
  } });
});
