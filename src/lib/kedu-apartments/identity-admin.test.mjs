import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { deriveApartmentsAdminPermissions } from './identity-admin.mjs';

const grant = (...permissions) => ({
  status: 'ok',
  can(permission, scope) { return scope === 'kedu-apartments' && permissions.includes(permission); },
});

test('dashboard requires both dashboard and inventory read at the Apartments root scope', () => {
  assert.deepEqual(deriveApartmentsAdminPermissions(grant('apartments.dashboard.read')), {
    canViewDashboard: false, canManageInventory: false, canReviewCustomers: false,
  });
  assert.deepEqual(deriveApartmentsAdminPermissions(grant('apartments.inventory.read')), {
    canViewDashboard: false, canManageInventory: false, canReviewCustomers: false,
  });
  assert.deepEqual(deriveApartmentsAdminPermissions(grant('apartments.dashboard.read', 'apartments.inventory.read')), {
    canViewDashboard: true, canManageInventory: false, canReviewCustomers: false,
  });
});

test('inventory mutation requires inventory.manage in addition to dashboard read', () => {
  const permissions = deriveApartmentsAdminPermissions(grant('apartments.dashboard.read', 'apartments.inventory.read', 'apartments.inventory.manage'));
  assert.deepEqual(permissions, { canViewDashboard: true, canManageInventory: true, canReviewCustomers: false });
  assert.equal(Object.isFrozen(permissions), true);
});

test('customer review requires inventory management and bookings read; unrelated grants are insufficient', () => {
  const base = ['apartments.dashboard.read', 'apartments.inventory.read', 'apartments.inventory.manage'];
  assert.equal(deriveApartmentsAdminPermissions(grant(...base, 'apartments.bookings.create')).canReviewCustomers, false);
  assert.equal(deriveApartmentsAdminPermissions(grant(...base, 'apartments.finance.verify')).canReviewCustomers, false);
  assert.equal(deriveApartmentsAdminPermissions(grant(...base, 'apartments.bookings.read')).canReviewCustomers, true);
});

test('identity permission resolution fails closed for missing or non-ok contexts and checks the Apartments root', () => {
  assert.equal(deriveApartmentsAdminPermissions(null).canViewDashboard, false);
  assert.equal(deriveApartmentsAdminPermissions({ ...grant('apartments.dashboard.read', 'apartments.inventory.read'), status: 'mfa_required' }).canViewDashboard, false);
  let checkedScope = '';
  const allowed = deriveApartmentsAdminPermissions({ status: 'ok', can(permission, scope) {
    checkedScope = scope;
    return scope === 'kedu-apartments' && ['apartments.dashboard.read', 'apartments.inventory.read'].includes(permission);
  } });
  assert.equal(allowed.canViewDashboard, true);
  assert.equal(checkedScope, 'kedu-apartments');
  assert.equal(deriveApartmentsAdminPermissions({ status: 'ok', can: () => false }).canViewDashboard, false);
});

test('Identity admin server gate and API never delegate to legacy Supabase staff auth', async () => {
  const server = await readFile(new URL('./server.js', import.meta.url), 'utf8');
  const api = await readFile(new URL('../../app/api/kedu-apartments/admin/route.js', import.meta.url), 'utf8');
  assert.match(server, /getApartmentsServerAuthorizationContext\(\)/);
  assert.match(server, /deriveApartmentsAdminPermissions\(identity\)/);
  assert.match(server, /getServiceClient\(\)/);
  assert.match(api, /getApartmentsIdentityAdminContext\(\)/);
  assert.match(api, /p_actor: principal\.id/);
  assert.doesNotMatch(api, /kedu_apartment_staff_access|kedu_apartments_(?:register_property|update_property|update_inventory|create_booking|submit_payment_proof|verify_payment|record_expense|finance_summary)/);
});

test('Identity workflow migration keeps admin mutations service-role-only and records Identity principals', async () => {
  const sql = await readFile(new URL('../../../supabase/migrations/20261227205000_kedu_apartments_identity_staff_dashboard.sql', import.meta.url), 'utf8');
  assert.match(sql, /reviewed_by_identity_principal_id uuid/);
  assert.match(sql, /verified_by_identity_principal_id uuid/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.kedu_apartments_admin_review_applicant[\s\S]*?FROM public, anon, authenticated/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.kedu_apartments_admin_review_applicant[\s\S]*?TO service_role/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.kedu_apartments_configure_booking_mode[\s\S]*?FROM public, anon, authenticated/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.kedu_apartments_configure_booking_mode[\s\S]*?TO service_role/);
  assert.match(sql, /reviewed_by IS NULL AND reviewed_by_identity_principal_id IS NULL/);
  assert.match(sql, /verified_by IS NULL AND verified_by_identity_principal_id IS NULL/);
  assert.doesNotMatch(sql, /INSERT\s+INTO\s+public\.kedu_apartments_(?:customer_profiles|customer_booking_requests|customer_booking_payments|bookings|payments)/i);
});
