export const APARTMENT_STAFF_ROLES = Object.freeze({
  GROUP_ADMIN: 'group_admin',
  PROPERTY_MANAGER: 'property_manager',
  FINANCE: 'finance',
});

export function isApartmentStaff(context) {
  return Boolean(context?.configured && context?.authenticated && context?.staff?.is_active);
}

export function canManageApartmentInventory(context) {
  return isApartmentStaff(context)
    && [APARTMENT_STAFF_ROLES.GROUP_ADMIN, APARTMENT_STAFF_ROLES.PROPERTY_MANAGER].includes(context.staff.role);
}

export function canManageApartmentFinance(context) {
  return isApartmentStaff(context)
    && [APARTMENT_STAFF_ROLES.GROUP_ADMIN, APARTMENT_STAFF_ROLES.FINANCE].includes(context.staff.role);
}

export function canManageApartmentStaff(context) {
  return isApartmentStaff(context) && context.staff.role === APARTMENT_STAFF_ROLES.GROUP_ADMIN;
}

export function summarizeApartmentOperations({ inventory = [], payments = [], expenses = [], monthStart = '' }) {
  const activeInventory = inventory.filter((item) => item.is_active);
  const verifiedPayments = payments.filter((item) => item.payment_status === 'verified');
  return {
    totalRooms: activeInventory.reduce((sum, item) => sum + Number(item.total_units || 0), 0),
    availableRooms: activeInventory.reduce((sum, item) => sum + Number(item.available_units || 0), 0),
    occupiedRooms: activeInventory.reduce((sum, item) => sum + Number(item.occupied_units || 0), 0),
    verifiedRevenueKsh: verifiedPayments.reduce((sum, item) => sum + Number(item.amount_ksh || 0), 0),
    monthToDateRevenueKsh: verifiedPayments
      .filter((item) => item.verified_at && item.verified_at >= monthStart)
      .reduce((sum, item) => sum + Number(item.amount_ksh || 0), 0),
    recordedExpensesKsh: expenses.reduce((sum, item) => sum + Number(item.amount_ksh || 0), 0),
    pendingPaymentChecks: payments.filter((item) => item.payment_status === 'pending_verification').length,
  };
}

/** Pure model for the database RPC's verified-payment transition; the SQL procedure remains authoritative. */
export function applyVerifiedPayment(inventory, payment, { role, actorId, tillReference, statementConfirmed }) {
  if (!['group_admin', 'finance'].includes(role)) throw new Error('Finance or group admin role required.');
  if (!statementConfirmed || !String(tillReference || '').trim()) throw new Error('An admin-confirmed Till reference is required.');
  if (payment.payment_status === 'verified') {
    if (payment.verified_by === actorId && payment.admin_verified_reference === String(tillReference).trim()) {
      return { inventory: { ...inventory }, payment: { ...payment }, idempotent: true };
    }
    throw new Error('Payment already verified.');
  }
  if (payment.payment_status !== 'pending_verification') throw new Error('Payment is not pending verification.');
  if (!inventory.is_active || Number(inventory.available_units) < 1) throw new Error('No available inventory.');
  return {
    inventory: {
      ...inventory,
      available_units: Number(inventory.available_units) - 1,
      occupied_units: Number(inventory.occupied_units) + 1,
    },
    payment: {
      ...payment,
      payment_status: 'verified',
      verified_by: actorId,
      admin_verified_reference: String(tillReference).trim(),
    },
    idempotent: false,
  };
}
