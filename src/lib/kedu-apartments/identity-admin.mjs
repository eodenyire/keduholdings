export const APARTMENTS_ROOT_SCOPE = 'kedu-apartments';

export function deriveApartmentsAdminPermissions(identityContext) {
  if (!identityContext || identityContext.status !== 'ok' || typeof identityContext.can !== 'function') {
    return Object.freeze({ canViewDashboard: false, canManageInventory: false, canReviewCustomers: false });
  }

  const can = (permission) => identityContext.can(permission, APARTMENTS_ROOT_SCOPE) === true;
  const canViewDashboard = can('apartments.dashboard.read') && can('apartments.inventory.read');
  const canManageInventory = canViewDashboard && can('apartments.inventory.manage');
  const canReviewCustomers = canManageInventory && can('apartments.bookings.read');

  return Object.freeze({ canViewDashboard, canManageInventory, canReviewCustomers });
}
