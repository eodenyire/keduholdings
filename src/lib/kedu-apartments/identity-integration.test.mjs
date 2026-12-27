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

test('public Apartments flow uses Identity and gates payment behind separate customer and request review', async () => {
  const component = await readFile(new URL('../../components/KeduApartmentsExperience.jsx', import.meta.url), 'utf8');
  const marketing = await readFile(new URL('../../components/KeduSite.jsx', import.meta.url), 'utf8');
  assert.match(component, /href="\/os\/apartments-tenant"/);
  assert.match(component, /Kedu Identity/);
  assert.match(component, /Submit your customer details for review/);
  assert.match(component, /Send booking request for review/);
  assert.match(component, /PAYMENT AFTER APPROVAL/);
  assert.match(component, /receipt_code/);
  assert.doesNotMatch(component, /customer@kedu\.demo|Kedu-Customer-Demo-2026|\/api\/os\/demo-(?:login|session)|simulate(?:Payment|Confirmation)|INVOICE & RECEIPT|BOOKING SLIP/);
  assert.doesNotMatch(component, /localStorage\.(?:getItem|setItem)/);
  assert.match(component, /removeItem\(LEGACY_DEMO_HISTORY_KEY\)/);
  assert.match(marketing, /customer application for staff review/);
  assert.match(marketing, /existing groups remain monthly-only by default/);
});

test('customer journey migration defaults to monthly-only and creates receipts only after Till verification', async () => {
  const sql = await readFile(new URL('../../../supabase/migrations/20261227202041_kedu_apartments_customer_booking_journey.sql', import.meta.url), 'utf8');
  assert.match(sql, /booking_mode text not null default 'monthly'/);
  assert.match(sql, /nightly_rate_ksh integer/);
  assert.match(sql, /booking_mode = 'short_stay' and furnished and nightly_rate_ksh is not null/);
  assert.match(sql, /applicant_status in \('pending_review', 'approved', 'declined'\)/);
  assert.match(sql, /request_status in \('pending_review', 'payment_due', 'payment_submitted', 'confirmed', 'declined'\)/);
  assert.match(sql, /p_identity_auth_user_id uuid, p_request_id uuid, p_payment_proof text/);
  assert.match(sql, /Only an approved request can receive payment evidence/);
  assert.match(sql, /p_verified_reference text/);
  assert.match(sql, /v_receipt := 'KAP-'/);
  assert.match(sql, /receipt_code = v_receipt/);
  assert.match(sql, /Customer application must be approved before a room request can be approved/);
  assert.match(sql, /select \* into v_inventory from public\.kedu_apartments_inventory where id = v_request\.inventory_id and is_active for update/);
  assert.match(sql, /candidate\.start_on/);
  assert.match(sql, /Resolve active customer requests before changing inventory booking mode/);
  assert.match(sql, /create trigger kedu_apartments_guard_customer_inventory/);
  assert.match(sql, /Room count cannot be reduced below approved short-stay capacity/);
  assert.match(sql, /Available room count cannot be reduced below approved monthly request capacity/);
  assert.match(sql, /No inventory conversion, prices, bookings,[\s\S]*payments, invoices, or receipts are seeded/);
  const migrationDdl = sql.split('create or replace function')[0];
  assert.doesNotMatch(migrationDdl, /insert into public\.kedu_apartments_(?:inventory|bookings|payments|customer_profiles|customer_booking_requests|customer_booking_payments)/i);
});

test('customer APIs require an email-confirmed MFA AAL2 Identity session and keep tenant access separate', async () => {
  const auth = await readFile(new URL('./customer-auth.js', import.meta.url), 'utf8');
  const customerApi = await readFile(new URL('../../app/api/kedu-apartments/customer/route.js', import.meta.url), 'utf8');
  const adminApi = await readFile(new URL('../../app/api/kedu-apartments/admin/route.js', import.meta.url), 'utf8');
  const identityUi = await readFile(new URL('../../app/os/identity/IdentityPage.jsx', import.meta.url), 'utf8');
  assert.match(auth, /user\.email_confirmed_at/);
  assert.match(auth, /currentLevel !== 'aal2'/);
  assert.match(customerApi, /p_identity_auth_user_id: context\.user\.id/);
  assert.match(customerApi, /\.eq\('identity_auth_user_id', context\.user\.id\)/);
  assert.match(adminApi, /getApartmentsIdentityAdminContext\(\)/);
  assert.match(adminApi, /permissions\.canReviewCustomers\s*\?\s*db\.from\('kedu_apartments_customer_profiles'\)/);
  assert.match(adminApi, /kedu_apartments_customer_booking_requests/);
  assert.doesNotMatch(adminApi, /kedu_apartments_(?:payments|expenses|bookings|finance_summary)/);
  assert.match(adminApi, /This legacy or unsupported Apartments action is not available/);
  assert.match(identityUi, /Create a customer account/);
  assert.match(identityUi, /does not grant tenant or staff access/);
  assert.match(identityUi, /Continue to Kedu Apartments/);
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
