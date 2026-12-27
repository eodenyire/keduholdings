import test from 'node:test';
import assert from 'node:assert/strict';
import { APARTMENTS_PERMISSIONS, isApartmentsRolePermissionSetAllowed } from './apartments-permissions.mjs';

const liveRolePermissions = {
  apartments_admin: [
    'apartments.bookings.create', 'apartments.bookings.read', 'apartments.dashboard.read',
    'apartments.expenses.record', 'apartments.finance.read', 'apartments.finance.verify',
    'apartments.inventory.manage', 'apartments.inventory.read', 'apartments.payments.evidence',
    'apartments.payroll.manage', 'apartments.payroll.readown', 'apartments.security.incidents.read',
    'apartments.security.incidents.record', 'apartments.staff.assign', 'apartments.staff.invite',
    'apartments.staff.read', 'apartments.staff.suspend', 'apartments.tenant.manage',
    'apartments.work.assign', 'apartments.work.read', 'apartments.work.update',
  ],
  apartments_manager: [
    'apartments.bookings.create', 'apartments.bookings.read', 'apartments.dashboard.read',
    'apartments.inventory.manage', 'apartments.inventory.read', 'apartments.payroll.manage',
    'apartments.payroll.readown', 'apartments.security.incidents.read', 'apartments.security.incidents.record',
    'apartments.staff.assign', 'apartments.staff.invite', 'apartments.staff.read',
    'apartments.tenant.manage', 'apartments.work.assign', 'apartments.work.read', 'apartments.work.update',
  ],
  apartments_finance: [
    'apartments.bookings.read', 'apartments.dashboard.read', 'apartments.expenses.record',
    'apartments.finance.read', 'apartments.finance.verify', 'apartments.inventory.read',
    'apartments.payments.evidence', 'apartments.payroll.manage', 'apartments.payroll.readown',
    'apartments.work.read',
  ],
  apartments_caretaker: ['apartments.payroll.readown', 'apartments.work.read', 'apartments.work.update'],
  apartments_cleaner: ['apartments.payroll.readown', 'apartments.work.read', 'apartments.work.update'],
  apartments_security: [
    'apartments.payroll.readown', 'apartments.security.incidents.read',
    'apartments.security.incidents.record', 'apartments.work.read', 'apartments.work.update',
  ],
};

test('every reviewed live Apartments staff role permission set is allowlisted', () => {
  for (const [roleKey, permissions] of Object.entries(liveRolePermissions)) {
    assert.equal(isApartmentsRolePermissionSetAllowed(permissions), true, `${roleKey} should be grantable`);
  }
});

test('the allowlist includes live permission keys missing from the original application filter', () => {
  for (const permission of [
    'apartments.bookings.create', 'apartments.dashboard.read', 'apartments.expenses.record',
    'apartments.inventory.manage', 'apartments.payments.evidence', 'apartments.payroll.manage',
    'apartments.payroll.readown', 'apartments.tenant.manage',
  ]) assert.equal(APARTMENTS_PERMISSIONS.has(permission), true, permission);
});

test('unknown and non-Apartments permissions remain excluded', () => {
  assert.equal(isApartmentsRolePermissionSetAllowed(['apartments.work.read', 'identity.members.manage']), false);
  assert.equal(isApartmentsRolePermissionSetAllowed(['apartments.unknown.elevated']), false);
  assert.equal(isApartmentsRolePermissionSetAllowed([]), true);
});
