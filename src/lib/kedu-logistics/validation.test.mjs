import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeKenyanMobile, validateLogisticsSubmission } from './validation.mjs';

const validRequest = {
  requestType: 'Transport / delivery order request',
  vehicleCategory: 'isuzu-frr',
  name: 'Amina K.',
  phone: '0115 036 535',
  pickup: 'Chala Town',
  destination: 'Voi',
  preferredDate: '2027-01-12',
  preferredTime: '09:30',
  loadDetails: 'Household goods',
  notes: '',
  consent: true,
};

test('normalizes common Kenyan mobile formats to E.164 digits', () => {
  assert.equal(normalizeKenyanMobile('0115 036 535'), '254115036535');
  assert.equal(normalizeKenyanMobile('+254 115 036 535'), '254115036535');
  assert.equal(normalizeKenyanMobile('711 222 333'), '254711222333');
});

test('rejects invalid and non-Kenyan phone numbers', () => {
  assert.equal(normalizeKenyanMobile('01150365'), null);
  assert.equal(normalizeKenyanMobile('+1 202 555 0100'), null);
});

test('accepts and sanitizes a valid consented request', () => {
  const result = validateLogisticsSubmission(validRequest);
  assert.equal(result.ok, true);
  assert.equal(result.data.customerPhone, '254115036535');
  assert.equal(result.data.pickupLocation, 'Chala Town');
});

test('requires a known vehicle, required locations and explicit consent', () => {
  assert.equal(validateLogisticsSubmission({ ...validRequest, vehicleCategory: 'unknown' }).ok, false);
  assert.equal(validateLogisticsSubmission({ ...validRequest, destination: ' '.repeat(3) }).ok, false);
  assert.equal(validateLogisticsSubmission({ ...validRequest, consent: false }).ok, false);
});

test('rejects oversized identity and location values', () => {
  assert.equal(validateLogisticsSubmission({ ...validRequest, name: 'N'.repeat(101) }).ok, false);
  assert.equal(validateLogisticsSubmission({ ...validRequest, pickup: 'P'.repeat(161) }).ok, false);
});

test('rejects impossible dates, invalid times and oversized optional details', () => {
  assert.equal(validateLogisticsSubmission({ ...validRequest, preferredDate: '2027-02-30' }).ok, false);
  assert.equal(validateLogisticsSubmission({ ...validRequest, preferredTime: '29:85' }).ok, false);
  assert.equal(validateLogisticsSubmission({ ...validRequest, loadDetails: 'L'.repeat(801) }).ok, false);
  assert.equal(validateLogisticsSubmission({ ...validRequest, notes: 'N'.repeat(801) }).ok, false);
});
