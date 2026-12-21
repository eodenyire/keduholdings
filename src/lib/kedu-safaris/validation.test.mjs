import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSafarisSubmission } from './validation.mjs';

const validSubmission = {
  customerName: 'Amina Traveller',
  customerEmail: 'amina@example.com',
  services: ['planning', 'hotel'],
  details: {
    destination: 'Taveta',
    destinationFlexible: false,
    dates: '15-18 August',
    datesFlexible: false,
    tripType: 'Safari',
    travelers: '2',
    stayType: 'Lodge or camp',
    interests: ['Wildlife', 'Culture'],
  },
  consent: true,
};

test('accepts a valid enquiry and trims customer name and email', () => {
  const result = validateSafarisSubmission({
    ...validSubmission,
    customerName: '  Amina Traveller  ',
    customerEmail: ' amina@example.com ',
  });
  assert.equal(result.ok, true);
  assert.equal(result.data.customerName, 'Amina Traveller');
  assert.equal(result.data.customerEmail, 'amina@example.com');
  assert.deepEqual(result.data.requestedServices, ['planning', 'hotel']);
});

test('allows an omitted email', () => {
  const { customerEmail, ...withoutEmail } = validSubmission;
  assert.equal(validateSafarisSubmission(withoutEmail).ok, true);
});

test('requires explicit storage consent and a known service', () => {
  assert.equal(validateSafarisSubmission({ ...validSubmission, consent: false }).ok, false);
  assert.equal(validateSafarisSubmission({ ...validSubmission, services: ['payment'] }).ok, false);
});

test('rejects invalid email, overlong strings, and malformed traveller counts', () => {
  assert.equal(validateSafarisSubmission({ ...validSubmission, customerEmail: 'not-an-email' }).ok, false);
  assert.equal(validateSafarisSubmission({ ...validSubmission, customerName: 'x'.repeat(101) }).ok, false);
  assert.equal(validateSafarisSubmission({
    ...validSubmission, details: { ...validSubmission.details, travelers: '99' },
  }).ok, false);
});

test('rejects unknown detail keys so sensitive fields are never persisted', () => {
  assert.equal(validateSafarisSubmission({
    ...validSubmission, details: { ...validSubmission.details, passportNumber: 'A12345678' },
  }).ok, false);
});

test('rejects unknown interest values and duplicate services', () => {
  assert.equal(validateSafarisSubmission({
    ...validSubmission, details: { ...validSubmission.details, interests: ['Wildlife', 'Other'] },
  }).ok, false);
  assert.equal(validateSafarisSubmission({ ...validSubmission, services: ['hotel', 'hotel'] }).ok, false);
});
