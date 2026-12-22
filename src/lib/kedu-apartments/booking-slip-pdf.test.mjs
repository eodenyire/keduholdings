import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBookingSlipPdf } from './booking-slip-pdf.mjs';

const booking = {
  slipNumber: 'KS-2026-104',
  bookingReference: 'APT-REF-7721',
  customerName: 'Jane Doe (Tenant)',
  propertyName: 'Kedu Gardens, Unit 4B',
  date: '2026-12-24',
  term: '12 months',
  agreedAmount: 48000,
  issueDate: '2026-12-22',
};

test('builds a valid one-page PDF with branding, contact details, Till, and pending terms', () => {
  const pdf = buildBookingSlipPdf(booking);
  assert.ok(Buffer.isBuffer(pdf) || pdf instanceof Uint8Array);
  assert.ok(pdf.subarray(0, 5).toString('ascii') === '%PDF-');

  // Literal text operators are extractable by standard PDF text extractors.
  const source = pdf.toString('ascii');
  assert.ok(source.includes('0.06 0.10 0.15 rg 48 760 42 42 re f'));
  assert.ok(source.includes('(K) Tj'));
  assert.ok(source.includes('0115 036 535'));
  assert.ok(source.includes('booking@keduholdings.com'));
  assert.ok(source.includes('155684'));
  assert.ok(source.includes('Payment remains pending'));
  assert.ok(source.includes('authorized admin manually'));
  assert.ok(source.includes('verifies the M-PESA receipt. This is not a paid receipt.'));
  assert.ok(source.includes('Kedu must confirm availability; this slip does not reserve a'));
  assert.ok(source.includes('specific room or confirm a tenancy.'));
  assert.ok(source.includes('APT-REF-7721'));
  assert.ok(source.includes('KSh 48,000'));
  assert.ok(source.includes('xref'));
});

test('escapes PDF delimiters and replaces unsupported Unicode with ASCII', () => {
  const pdf = buildBookingSlipPdf({ ...booking, customerName: 'A (B) \\ C — D' });
  const source = pdf.toString('ascii');
  assert.ok(source.includes('A \\(B\\) \\\\ C ? D'));
});

test('rejects missing core fields with a useful error', () => {
  assert.throws(() => buildBookingSlipPdf({}), /Missing required booking fields: slipNumber, bookingReference, customer, property, date, term, amount, issueDate/);
  assert.throws(() => buildBookingSlipPdf(null), /Booking must be an object/);
});
