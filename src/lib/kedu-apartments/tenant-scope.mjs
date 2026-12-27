export function slugPropertyName(value) {
  return typeof value === 'string'
    ? value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : '';
}

export function propertyScopeKey(propertyName) {
  const slug = slugPropertyName(propertyName);
  return slug ? `kedu-apartments.${slug}` : '';
}

function scopeMap(scopes) {
  if (scopes instanceof Map) return scopes;
  return new Map((Array.isArray(scopes) ? scopes : []).filter((scope) => scope?.id).map((scope) => [scope.id, scope]));
}

function ancestry(scopeId, scopesById, appScopeId) {
  const path = [];
  const seen = new Set();
  let currentId = scopeId;
  while (currentId) {
    if (seen.has(currentId)) return null;
    seen.add(currentId);
    const current = scopesById.get(currentId);
    if (!current || current.status !== 'active') return null;
    path.push(currentId);
    if (currentId === appScopeId) return path;
    currentId = current.parent_scope_id;
  }
  return null;
}

export function isScopePathWithinApp(scopeId, scopes, appScopeId) {
  if (!scopeId || !appScopeId) return false;
  return Boolean(ancestry(scopeId, scopeMap(scopes), appScopeId));
}

export function resolveTenantPropertyScope({ scopes, appScopeId, assignmentScopeIds, properties } = {}) {
  const scopesById = scopeMap(scopes);
  const appPath = ancestry(appScopeId, scopesById, appScopeId);
  if (!appPath) return { ok: false, propertyIds: [] };

  const assignments = [...new Set(Array.isArray(assignmentScopeIds) ? assignmentScopeIds : [])];
  if (!assignments.length) return { ok: false, propertyIds: [] };

  const assignmentPaths = new Map();
  for (const assignmentScopeId of assignments) {
    const path = ancestry(assignmentScopeId, scopesById, appScopeId);
    if (!path) return { ok: false, propertyIds: [] };
    assignmentPaths.set(assignmentScopeId, path);
  }

  const scopesByKey = new Map();
  for (const scope of scopesById.values()) {
    if (scope.scope_key) scopesByKey.set(scope.scope_key, scope);
  }

  const propertyIds = [];
  for (const property of Array.isArray(properties) ? properties : []) {
    if (!property?.id || property.is_active === false) continue;
    const mapped = scopesByKey.get(propertyScopeKey(property.property_name));
    if (!mapped || mapped.scope_type !== 'site') continue;
    const propertyPath = ancestry(mapped.id, scopesById, appScopeId);
    if (!propertyPath) continue;

    const allowed = assignments.some((assignmentScopeId) => (
      assignmentScopeId === appScopeId
      || propertyPath.includes(assignmentScopeId)
      || assignmentPaths.get(assignmentScopeId)?.includes(mapped.id)
    ));
    if (allowed) propertyIds.push(property.id);
  }

  return { ok: propertyIds.length > 0, propertyIds: [...new Set(propertyIds)] };
}
