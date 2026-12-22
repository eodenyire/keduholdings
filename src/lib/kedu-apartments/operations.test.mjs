import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  applyVerifiedPayment,
  canManageApartmentFinance,
  canManageApartmentInventory,
  isApartmentStaff,
  summarizeApartmentOperations,
} from './operations.mjs';

const context = (role, active = true) => ({ configured: true, authenticated: true, staff: { role, is_active: active } });

const baseInventory = { is_active: true, total_units: 10, available_units: 8, occupied_units: 2 };
const pendingPayment = { id: 'p1', payment_status: 'pending_verification', amount_ksh: 1200 };

test('unauthenticated, unprovisioned, and inactive staff cannot enter Apartments admin roles', () => {
  assert.equal(isApartmentStaff(null), false);
  assert.equal(isApartmentStaff({ configured: true, authenticated: false, staff: { role: 'group_admin', is_active: true } }), false);
  assert.equal(isApartmentStaff(context('group_admin', false)), false);
  assert.equal(canManageApartmentInventory(context('customer')), false);
  assert.equal(canManageApartmentFinance(context('property_manager')), false);
});

test('staff roles are least-privilege for inventory and financial data', () => {
  assert.equal(canManageApartmentInventory(context('property_manager')), true);
  assert.equal(canManageApartmentFinance(context('property_manager')), false);
  assert.equal(canManageApartmentInventory(context('finance')), false);
  assert.equal(canManageApartmentFinance(context('finance')), true);
  assert.equal(canManageApartmentInventory(context('group_admin')), true);
  assert.equal(canManageApartmentFinance(context('group_admin')), true);
});

test('only verified M-PESA payments are counted as revenue', () => {
  const result = summarizeApartmentOperations({
    inventory: [baseInventory],
    payments: [
      { amount_ksh: 9000, payment_status: 'pending_verification', verified_at: null },
      { amount_ksh: 1200, payment_status: 'verified', verified_at: '2026-12-10T09:00:00.000Z' },
      { amount_ksh: 4500, payment_status: 'verified', verified_at: '2026-12-22T09:00:00.000Z' },
    ],
    expenses: [{ amount_ksh: 300 }],
    monthStart: '2026-12-01T00:00:00.000Z',
  });
  assert.equal(result.verifiedRevenueKsh, 5700);
  assert.equal(result.monthToDateRevenueKsh, 5700);
  assert.equal(result.pendingPaymentChecks, 1);
  assert.equal(result.availableRooms, 8);
  assert.equal(result.occupiedRooms, 2);
  assert.equal(result.recordedExpensesKsh, 300);
});

test('verification decrements availability exactly once and is idempotent for the same actor/reference', () => {
  const first = applyVerifiedPayment(baseInventory, pendingPayment, {
    role: 'finance', actorId: 'staff-1', tillReference: 'QWE123', statementConfirmed: true,
  });
  assert.equal(first.inventory.available_units, 7);
  assert.equal(first.inventory.occupied_units, 3);
  assert.equal(first.payment.payment_status, 'verified');
  const repeated = applyVerifiedPayment(first.inventory, first.payment, {
    role: 'finance', actorId: 'staff-1', tillReference: 'QWE123', statementConfirmed: true,
  });
  assert.equal(repeated.idempotent, true);
  assert.equal(repeated.inventory.available_units, 7);
  assert.equal(repeated.inventory.occupied_units, 3);
});

test('unverified customer references and invalid roles cannot mark a payment paid', () => {
  assert.throws(() => applyVerifiedPayment(baseInventory, pendingPayment, {
    role: 'property_manager', actorId: 'staff-2', tillReference: 'QWE123', statementConfirmed: true,
  }), /Finance or group admin/);
  assert.throws(() => applyVerifiedPayment(baseInventory, pendingPayment, {
    role: 'finance', actorId: 'staff-2', tillReference: 'QWE123', statementConfirmed: false,
  }), /admin-confirmed Till reference/);
  assert.throws(() => applyVerifiedPayment({ ...baseInventory, available_units: 0 }, pendingPayment, {
    role: 'group_admin', actorId: 'staff-2', tillReference: 'QWE124', statementConfirmed: true,
  }), /No available inventory/);
});

test('migration seeds the owner-confirmed 10/9/10 inventory and bounds finance totals to one local month', async () => {
  const migration = await readFile(new URL('../../../supabase/migrations/20261222085000_kedu_apartments_operations.sql', import.meta.url), 'utf8');
  assert.match(migration, /\('Chala Town', 'single_room', 10, 1200\)/);
  assert.match(migration, /\('Taveta Town', 'studio_bedsitter', 9, 4500\)/);
  assert.match(migration, /\('Half London', 'single_room', 10, 1200\)/);
  assert.match(migration, /verified_at >= v_month_start and verified_at < v_month_end/i);
  assert.match(migration, /incurred_on >= v_month_start_date and incurred_on < v_month_end_date/i);
});

test('database verification locks payment state, checks finance roles, and updates inventory transactionally', async () => {
  const migration = await readFile(new URL('../../../supabase/migrations/20261222085000_kedu_apartments_operations.sql', import.meta.url), 'utf8');
  assert.match(migration, /select \* into v_payment[\s\S]*?where id = p_payment_id for update/i);
  assert.match(migration, /v_payment\.payment_status = 'verified'[\s\S]*?return v_payment\.id/i);
  assert.match(migration, /set available_units = available_units - 1, occupied_units = occupied_units \+ 1/i);
  assert.match(migration, /where id = v_inventory_id and is_active and available_units > 0/i);
  assert.match(migration, /payment_status = 'pending_verification'/i);
  assert.match(migration, /from public, anon, authenticated, service_role/i);
  assert.match(migration, /grant execute on function public\.kedu_apartments_verify_payment\(uuid, text, uuid\) to service_role/i);
});

test('property listing edits require an authorized active manager and update only active property details', async () => {
  const migration = await readFile(new URL('../../../supabase/migrations/20261222110000_kedu_apartments_property_configuration.sql', import.meta.url), 'utf8');
  assert.match(migration, /role in \('group_admin', 'property_manager'\)/i);
  assert.match(migration, /char_length\(btrim\(p_property_name\)\) not between 1 and 120/i);
  assert.match(migration, /char_length\(btrim\(p_directions\)\) not between 1 and 500/i);
  assert.match(migration, /where id = p_property_id and is_active/i);
  assert.match(migration, /set_config\('request\.jwt\.claim\.sub', p_actor::text, true\)/i);
  assert.match(migration, /revoke all on function public\.kedu_apartments_update_property[\s\S]*?from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.kedu_apartments_update_property[\s\S]*?to service_role/i);
});

test('public property endpoint only selects active listing and inventory fields, with no payment/customer fields', async () => {
  const route = await readFile(new URL('../../app/api/kedu-apartments/listings/route.js', import.meta.url), 'utf8');
  assert.match(route, /\.eq\('is_active', true\)/g);
  assert.match(route, /property_name, directions, shared_amenities/i);
  assert.match(route, /unit_type, total_units, available_units, monthly_rent_ksh/i);
  assert.doesNotMatch(route, /customer_phone|customer_email|payment_proof|admin_verified_reference/i);
  assert.match(route, /'Cache-Control': 'public, no-store, max-age=0'/i);
});
