import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTechnologiesSubmission } from './validation.mjs';

const validSubmission = {
  name: 'Amina K.',
  organisation: 'Taveta Learning Centre',
  phone: '0115 036 535',
  email: 'amina@example.com',
  requestType: 'Professional service',
  division: 'Software engineering & application development',
  preferredWindow: 'Weekday morning',
  details: 'We need a student management system and an estimate for delivery.',
  consent: true,
  website: '',
};

test('accepts and trims a valid consented Technology enquiry', () => {
  const result = validateTechnologiesSubmission(validSubmission);
  assert.equal(result.ok, true);
  assert.equal(result.data.customerName, 'Amina K.');
  assert.equal(result.data.organisation, 'Taveta Learning Centre');
  assert.equal(result.data.customerPhone, '0115 036 535');
  assert.equal(result.data.serviceDivision, 'Software engineering & application development');
});

test('requires valid name, phone, request type, division, details and consent', () => {
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, name: ' ' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, phone: '123' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, requestType: 'Unknown' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, division: 'Unknown' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, details: '' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, consent: false }).ok, false);
});

test('allows optional organisation, email and preferred time to be omitted', () => {
  const { organisation, email, preferredWindow, ...withoutOptional } = validSubmission;
  const result = validateTechnologiesSubmission(withoutOptional);
  assert.equal(result.ok, true);
  assert.equal(result.data.organisation, '');
  assert.equal(result.data.customerEmail, null);
  assert.equal(result.data.preferredWindow, '');
});

test('rejects malformed email, phone symbols and oversized fields', () => {
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, email: 'not-an-email' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, phone: 'abc1234567' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, name: 'N'.repeat(101) }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, organisation: 'O'.repeat(121) }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, details: 'D'.repeat(1201) }).ok, false);
});

test('rejects unexpected fields and bounds the hidden honeypot field', () => {
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, password: 'secret' }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, website: 'W'.repeat(201) }).ok, false);
  assert.equal(validateTechnologiesSubmission({ ...validSubmission, website: 'Filled by a bot' }).data.honeypot, 'Filled by a bot');
});
