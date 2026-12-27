/**
 * Shared helpers for the Kedu Identity invitation forms.
 *
 * Roles arrive from the server already filtered to what the signed-in
 * administrator is allowed to grant. These helpers only decide how to
 * present and pre-select them safely:
 *
 * - Administrator roles are never pre-selected. Granting one by accident
 *   (because it happened to sort first) is the bug this module prevents.
 * - Tenant and ordinary staff roles are grouped separately so the admin
 *   can see at a glance whether they are inviting a tenant or staff.
 * - The identity-wide administrator role is labelled as such so it is not
 *   confused with a business-application administrator role.
 */

export const IDENTITY_ADMINISTRATOR_ROLE_KEY = 'identity_administrator';
export const APARTMENTS_ADMINISTRATOR_ROLE_KEY = 'apartments_admin';
export const APARTMENTS_TENANT_ROLE_KEY = 'apartments_tenant';

const TENANT_ROLE_KEYS = new Set([APARTMENTS_TENANT_ROLE_KEY]);
const ADMINISTRATOR_ROLE_KEYS = new Set([
  IDENTITY_ADMINISTRATOR_ROLE_KEY,
  APARTMENTS_ADMINISTRATOR_ROLE_KEY,
]);

export function isAdministratorRole(role) {
  return ADMINISTRATOR_ROLE_KEYS.has(role?.role_key ?? role?.roleKey);
}

export function isTenantRole(role) {
  return TENANT_ROLE_KEYS.has(role?.role_key ?? role?.roleKey);
}

export function roleGroupLabel(role) {
  if (isTenantRole(role)) return 'Tenants';
  if (isAdministratorRole(role)) return 'Administrators';
  return 'Staff';
}

export function roleOptionLabel(role) {
  const name = role?.display_name ?? role?.displayName ?? 'Role';
  if ((role?.role_key ?? role?.roleKey) === IDENTITY_ADMINISTRATOR_ROLE_KEY) {
    return `${name} — identity administration only`;
  }
  if ((role?.role_key ?? role?.roleKey) === APARTMENTS_ADMINISTRATOR_ROLE_KEY) {
    return `${name} — full Apartments access`;
  }
  return name;
}

/**
 * Group roles for an <optgroup> picker: Tenants first, then Staff, then
 * Administrators last. Order within a group follows the server order.
 */
export function groupRolesForInvitation(roles) {
  const groups = [
    { label: 'Tenants', roles: [] },
    { label: 'Staff', roles: [] },
    { label: 'Administrators', roles: [] },
  ];
  for (const role of roles ?? []) {
    if (isTenantRole(role)) groups[0].roles.push(role);
    else if (isAdministratorRole(role)) groups[2].roles.push(role);
    else groups[1].roles.push(role);
  }
  return groups.filter((group) => group.roles.length > 0);
}

/**
 * Pick the initial role for a new invitation.
 *
 * - A previously chosen role that is still offerable is kept.
 * - Otherwise the first tenant role wins (the most common invite), then
 *   the first ordinary staff role.
 * - Administrator roles are returned only when nothing else is offerable,
 *   and then only the least-privileged administrator available: the
 *   Apartments administrator before the identity-wide administrator.
 */
export function pickDefaultInvitationRole(roles, currentRoleId = '') {
  const list = roles ?? [];
  if (currentRoleId && list.some((role) => role.id === currentRoleId)) return currentRoleId;
  const tenant = list.find(isTenantRole);
  if (tenant) return tenant.id;
  const staff = list.find((role) => !isAdministratorRole(role));
  if (staff) return staff.id;
  const apartmentsAdmin = list.find(
    (role) => (role.role_key ?? role.roleKey) === APARTMENTS_ADMINISTRATOR_ROLE_KEY,
  );
  if (apartmentsAdmin) return apartmentsAdmin.id;
  return list[0]?.id ?? '';
}

/**
 * Pick the initial scope for a new invitation. Prefer a business-unit
 * scope (e.g. "Kedu Apartments") over the tenant root, then a site, and
 * only fall back to the tenant root when nothing else is available.
 */
export function pickDefaultInvitationScope(scopes, currentScopeId = '') {
  const list = scopes ?? [];
  if (currentScopeId && list.some((scope) => scope.id === currentScopeId)) return currentScopeId;
  const businessUnit = list.find((scope) => scope.scope_type === 'business_unit');
  if (businessUnit) return businessUnit.id;
  const site = list.find((scope) => scope.scope_type === 'site');
  if (site) return site.id;
  return list[0]?.id ?? '';
}

export function invitationRoleName(invitationsRolesById, roleId) {
  return invitationsRolesById?.get?.(roleId)?.display_name
    ?? invitationsRolesById?.get?.(roleId)?.displayName
    ?? '';
}
