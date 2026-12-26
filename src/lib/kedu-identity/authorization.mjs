const ACTIVE = 'active';

function scopeMatches(grant, resource) {
  if (!grant || !resource || grant.tenantId !== resource.tenantId) return false;
  if (grant.scopeType === 'tenant') return grant.scopeId === resource.tenantId;
  if (grant.scopeType === resource.type && grant.scopeId === resource.id) return true;
  return Array.isArray(resource.ancestors)
    && resource.ancestors.some((ancestor) => ancestor?.type === grant.scopeType && ancestor?.id === grant.scopeId);
}

/**
 * Evaluate one permission request using only server-resolved membership data.
 * The caller must load memberships and assignments for the authenticated subject;
 * caller-supplied tenant, role, or scope claims must never be trusted here.
 */
export function authorizeIdentityAction({ principalId, tenant, action, resource, memberships = [], roles = [], assignments = [] }) {
  if (!principalId || !tenant?.id || tenant.status !== ACTIVE || !action || !resource) {
    return { allowed: false, reason: 'invalid_or_inactive_context' };
  }
  if (resource.tenantId !== tenant.id) return { allowed: false, reason: 'tenant_mismatch' };

  const activeMemberships = memberships.filter((membership) => (
    membership.principalId === principalId
    && membership.tenantId === tenant.id
    && membership.status === ACTIVE
  ));
  if (activeMemberships.length === 0) return { allowed: false, reason: 'active_membership_required' };

  const activeRoleNames = new Set(activeMemberships.map((membership) => membership.role));
  const roleByName = new Map(roles.map((role) => [role.name, role]));
  const matchingAssignments = assignments.filter((assignment) => (
    assignment.principalId === principalId
    && assignment.tenantId === tenant.id
    && assignment.status === ACTIVE
    && activeRoleNames.has(assignment.role)
    && scopeMatches(assignment, resource)
  ));

  for (const assignment of matchingAssignments) {
    const role = roleByName.get(assignment.role);
    if (role?.status === ACTIVE && Array.isArray(role.permissions) && role.permissions.includes(action)) {
      return { allowed: true, reason: 'granted' };
    }
  }
  return { allowed: false, reason: 'no_matching_permission_and_scope' };
}
