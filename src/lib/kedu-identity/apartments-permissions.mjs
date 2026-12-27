// Reviewed against the active Kedu Identity Apartments role-permission catalog.
// Keep synchronized with the Identity catalog and cover this list in tests so
// catalog changes cannot silently hide legitimate staff roles from admins.
export const APARTMENTS_PERMISSIONS = new Set([
  'apartments.bookings.create',
  'apartments.bookings.read',
  'apartments.dashboard.read',
  'apartments.expenses.record',
  'apartments.finance.read',
  'apartments.finance.verify',
  'apartments.inventory.manage',
  'apartments.inventory.read',
  'apartments.payments.evidence',
  'apartments.payroll.manage',
  'apartments.payroll.readown',
  'apartments.security.incidents.read',
  'apartments.security.incidents.record',
  'apartments.staff.assign',
  'apartments.staff.invite',
  'apartments.staff.read',
  'apartments.staff.suspend',
  'apartments.tenant.manage',
  'apartments.work.assign',
  'apartments.work.read',
  'apartments.work.update',
]);

export function isApartmentsRolePermissionSetAllowed(permissions) {
  return permissions.every((permission) => APARTMENTS_PERMISSIONS.has(permission));
}
