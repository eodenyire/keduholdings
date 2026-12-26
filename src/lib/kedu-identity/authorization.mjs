const ACTIVE = 'active';

function parseTime(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string' || !value) return Number.NaN;
  return Date.parse(value);
}

function isWithinWindow(from, until, now, { requiredStart = false } = {}) {
  const start = from == null ? (requiredStart ? Number.NaN : Number.NEGATIVE_INFINITY) : parseTime(from);
  const end = until == null ? Number.POSITIVE_INFINITY : parseTime(until);
  return Number.isFinite(now)
    && !Number.isNaN(start)
    && !Number.isNaN(end)
    && start <= now
    && now < end;
}

function scopeMatches(assignment, resource, tenantId) {
  if (!assignment || assignment.tenantId !== tenantId || assignment.scopeStatus !== ACTIVE) return false;
  if (assignment.scopeType === resource.type && assignment.scopeId === resource.id) return true;
  if (assignment.scopeType === 'tenant') {
    const tenantRootScope = Array.isArray(resource.ancestors)
      ? resource.ancestors.find((ancestor) => (
        ancestor?.tenantId === tenantId
        && ancestor?.status === ACTIVE
        && ancestor?.type === 'tenant'
      ))
      : null;
    return assignment.scopeId === tenantRootScope?.id;
  }
  return Array.isArray(resource.ancestors)
    && resource.ancestors.some((ancestor) => (
      ancestor?.tenantId === tenantId
      && ancestor?.status === ACTIVE
      && ancestor?.type === assignment.scopeType
      && ancestor?.id === assignment.scopeId
    ));
}

/**
 * Evaluate one permission request using only server-resolved data.
 * Callers map database rows to this DTO; never pass client-supplied tenant,
 * membership, role, scope, permission, or principal-status claims.
 */
export function authorizeIdentityAction({
  principalId,
  principalStatus,
  tenant,
  action,
  resource,
  memberships = [],
  roles = [],
  assignments = [],
  now = Date.now(),
}) {
  const currentTime = parseTime(now);
  if (!principalId || principalStatus !== ACTIVE || !tenant?.id || tenant.status !== ACTIVE
    || typeof action !== 'string' || !action || !resource?.id || !resource?.type
    || resource.status && resource.status !== ACTIVE) {
    return { allowed: false, reason: 'invalid_or_inactive_context' };
  }
  if (resource.tenantId !== tenant.id) return { allowed: false, reason: 'tenant_mismatch' };

  const activeMemberships = memberships.filter((membership) => (
    membership?.principalId === principalId
    && membership?.tenantId === tenant.id
    && membership?.status === ACTIVE
    && isWithinWindow(membership.validFrom, membership.validUntil, currentTime)
  ));
  if (activeMemberships.length === 0) return { allowed: false, reason: 'active_membership_required' };

  const membershipIds = new Set(activeMemberships.map((membership) => membership.id).filter(Boolean));
  const roleById = new Map(roles.filter((role) => role?.id && role.tenantId === tenant.id).map((role) => [role.id, role]));
  const allowed = assignments.some((assignment) => {
    if (assignment?.tenantId !== tenant.id
      || !membershipIds.has(assignment.membershipId)
      || assignment.status !== ACTIVE
      || !isWithinWindow(assignment.effectiveFrom, assignment.effectiveUntil, currentTime, { requiredStart: true })
      || !scopeMatches(assignment, resource, tenant.id)) return false;

    const role = roleById.get(assignment.roleId);
    return role?.status === ACTIVE
      && Array.isArray(role.permissions)
      && role.permissions.includes(action);
  });

  return allowed
    ? { allowed: true, reason: 'granted' }
    : { allowed: false, reason: 'no_matching_permission_and_scope' };
}
