import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { signSyncRequest, verifySyncRequest, validSyncEvent, sameSyncEvent } from './sync-crypto.mjs';

const tenant = '11111111-1111-4111-8111-111111111111';
const entity = '22222222-2222-4222-8222-222222222222';
const eventId = '33333333-3333-4333-8333-333333333333';
const now = 1_798_400_000_000;
const secret = 'test-only-sync-secret-with-sufficient-entropy';

const sampleEvent = (changes = {}) => ({
  event_id: eventId,
  tenant_id: tenant,
  entity_type: 'scope',
  entity_id: entity,
  entity_version: 1,
  event_action: 'upsert',
  payload: { id: entity, tenant_id: tenant, scope_key: 'kedu-apartments.chala-town' },
  ...changes,
});

test('HMAC verification binds exact bytes, timestamp, and nonce', () => {
  const timestamp = String(Math.floor(now / 1000));
  const nonce = '0123456789abcdef0123456789abcdef';
  const raw = '{"integration_key":"kedu-apartments"}';
  const signature = signSyncRequest(secret, timestamp, nonce, raw);
  assert.equal(verifySyncRequest(secret, timestamp, nonce, raw, signature, now), true);
  assert.equal(verifySyncRequest(secret, timestamp, nonce, `${raw} `, signature, now), false);
  assert.equal(verifySyncRequest(secret, timestamp, nonce, raw, signature, now + 6 * 60_000), false);
  assert.equal(verifySyncRequest(`${secret}!`, timestamp, nonce, raw, signature, now), false);
});

test('inbox rejects events from another tenant and invalid entity references', () => {
  assert.equal(validSyncEvent(sampleEvent(), tenant), true);
  assert.equal(validSyncEvent(sampleEvent({ tenant_id: '44444444-4444-4444-8444-444444444444' }), tenant), false);
  assert.equal(validSyncEvent(sampleEvent({ payload: { id: tenant } }), tenant), false);
  assert.equal(validSyncEvent(sampleEvent({ entity_version: 0 }), tenant), false);
  assert.equal(validSyncEvent(sampleEvent({ event_action: 'purge' }), tenant), false);
});

test('role permission snapshots use role ID and arrays; duplicate comparison is canonical', () => {
  const roleEvent = sampleEvent({ entity_type: 'role_permissions', payload: { tenant_id: tenant, role_id: entity, permission_keys: ['apartments.work.read'] } });
  assert.equal(validSyncEvent(roleEvent, tenant), true);
  assert.equal(validSyncEvent({ ...roleEvent, payload: { role_id: tenant, permission_keys: [] } }, tenant), false);
  const incoming = { ...sampleEvent(), integration_key: 'kedu-apartments' };
  const existing = { ...incoming, payload: { scope_key: 'kedu-apartments.chala-town', tenant_id: tenant, id: entity } };
  assert.equal(sameSyncEvent(existing, incoming), true);
  assert.equal(sameSyncEvent({ ...existing, payload: { ...existing.payload, status: 'inactive' } }, incoming), false);
});

test('public Apartments experience uses Kedu Identity and does not fabricate bookings or payment documents', async () => {
  const component = await readFile(new URL('../../components/KeduApartmentsExperience.jsx', import.meta.url), 'utf8');
  const marketing = await readFile(new URL('../../components/KeduSite.jsx', import.meta.url), 'utf8');
  assert.match(component, /href="\/os\/apartments-tenant"/);
  assert.match(component, /Kedu Identity/);
  assert.match(component, /does not create bookings, accept payments, or issue invoices or receipts/);
  assert.doesNotMatch(component, /customer@kedu\.demo|Kedu-Customer-Demo-2026|\/api\/os\/demo-(?:login|session)|simulate(?:Payment|Confirmation)|INVOICE & RECEIPT|BOOKING SLIP/);
  assert.doesNotMatch(component, /localStorage\.(?:getItem|setItem)/);
  assert.match(component, /removeItem\(LEGACY_DEMO_HISTORY_KEY\)/);
  assert.match(marketing, /Kedu Identity/);
  assert.match(marketing, /does not create bookings, process payments, or issue invoices or receipts/);
});

test('database enforces checklist-only transactions and prevents incomplete completion', async () => {
  const sql = await readFile(new URL('../../../supabase/kedu-apartments-migrations/20261227100000_kedu_apartments_staff_work_and_identity_bridge.sql', import.meta.url), 'utf8');
  assert.match(sql, /p_action not in \('accept','start','complete','cancel','checklist'\)/);
  assert.match(sql, /p_action='checklist' and p_checklist is null/);
  assert.match(sql, /Complete every checklist item before closing work/);
  assert.match(sql, /when 'checklist' then 'checklist\.updated'/);
});

test('Identity assignment privilege subset resolves grants at exact or ancestor scope', async () => {
  const sql = await readFile(new URL('../../../supabase/kedu-identity-migrations/20261227080000_kedu_apartments_staff_mutations.sql', import.meta.url), 'utf8');
  assert.match(sql, /with recursive ancestors\(id,parent_scope_id,depth,path\)[\s\S]*?aa\.scope_id=target\.id[\s\S]*?ap\.permission_key=rp\.permission_key/);
  assert.match(sql, /Apartments assignment permission is required at this scope/);
});

test('legacy linking requires both sessions and does not match on email', async () => {
  const source = await readFile(new URL('./identity-bridge.js', import.meta.url), 'utf8');
  assert.match(source, /getApartmentsServerAuthorizationContext\(\)/);
  assert.match(source, /getLegacyUser\(\)/);
  assert.match(source, /legacy_auth_user_id/);
  assert.doesNotMatch(source, /\.eq\(['"](?:email|primary_email)['"]/);
});
