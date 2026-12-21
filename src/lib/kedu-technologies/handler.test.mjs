import test from 'node:test';
import assert from 'node:assert/strict';
import { createTechnologiesEnquiryHandler } from './handler.mjs';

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

function request(body, headers = {}) {
  return new Request('http://localhost/api/technologies/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body,
  });
}

async function json(response) {
  return response.json();
}

test('saves a valid enquiry once and returns only its receipt reference', async () => {
  let calls = 0;
  let savedSubmission;
  const handler = createTechnologiesEnquiryHandler({
    saveEnquiry: async (submission) => {
      calls += 1;
      savedSubmission = submission;
      return 'KT-AB12CD34';
    },
  });

  const response = await handler(request(JSON.stringify(validSubmission)));
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await json(response), { requestReference: 'KT-AB12CD34' });
  assert.equal(calls, 1);
  assert.equal(savedSubmission.customerName, 'Amina K.');
  assert.equal(savedSubmission.customerPhone, '0115 036 535');
  assert.equal('requestDetails' in savedSubmission, true);
});

test('rejects invalid submissions without calling persistence', async () => {
  let calls = 0;
  const handler = createTechnologiesEnquiryHandler({
    saveEnquiry: async () => {
      calls += 1;
      return 'KT-AB12CD34';
    },
  });
  const response = await handler(request(JSON.stringify({ ...validSubmission, consent: false })));
  assert.equal(response.status, 400);
  assert.match((await json(response)).error, /consent/i);
  assert.equal(calls, 0);
});

test('rejects malformed JSON and oversized request bodies', async () => {
  const handler = createTechnologiesEnquiryHandler({ saveEnquiry: async () => 'KT-AB12CD34' });
  assert.equal((await handler(request('{'))).status, 400);
  const tooLarge = JSON.stringify({ ...validSubmission, details: 'x'.repeat(21_000) });
  assert.equal((await handler(request(tooLarge))).status, 413);
});

test('reports storage failure without claiming that an enquiry was saved', async () => {
  const handler = createTechnologiesEnquiryHandler({ saveEnquiry: async () => { throw new Error('mock RPC failure'); } });
  const response = await handler(request(JSON.stringify(validSubmission)));
  assert.equal(response.status, 503);
  assert.match((await json(response)).error, /temporarily unavailable/i);
});

test('rejects a malformed persistence reference', async () => {
  const handler = createTechnologiesEnquiryHandler({ saveEnquiry: async () => 'not-a-reference' });
  const response = await handler(request(JSON.stringify(validSubmission)));
  assert.equal(response.status, 503);
  assert.deepEqual(Object.keys(await json(response)), ['error']);
});
