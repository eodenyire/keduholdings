import 'server-only';

import { randomUUID } from 'node:crypto';
import { getApartmentsServerAuthorizationContext } from '@/lib/kedu-identity/apartments-staff';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

const PAGE_SIZE = 25;
const MAX_PAGE = 100;
const MAX_SCOPE_ROWS = MAX_PAGE * PAGE_SIZE + 1;
const TASKS = new Set(['maintenance', 'cleaning_turnover', 'security_patrol']);
const TASK_ROLE = { maintenance: 'apartments_caretaker', cleaning_turnover: 'apartments_cleaner', security_patrol: 'apartments_security' };
const INCIDENT_TYPES = new Set(['safety', 'access_control', 'property_damage', 'disturbance', 'suspicious_activity', 'other']);
const SEVERITIES = new Set(['low', 'medium', 'high', 'critical']);

function pageNumber(value) { return Math.max(1, Math.min(MAX_PAGE, Number.parseInt(value, 10) || 1)); }
function cleanText(value, max, min = 0) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length >= min && text.length <= max ? text : null;
}
function validChecklist(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 40) return null;
  const ids = new Set();
  const items = [];
  for (const row of value) {
    const id = typeof row?.id === 'string' ? row.id.trim() : '';
    const label = cleanText(row?.label, 120, 1);
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id) || ids.has(id) || !label) return null;
    ids.add(id);
    items.push({ id, label, completed: row?.completed === true });
  }
  return items;
}
function identityScopes(identity) { return new Map(identity.scopes.map((scope) => [scope.id, scope])); }
function assignmentCovers(identity, assignment, targetScopeKey) {
  const scope = identity.scopeByKey(targetScopeKey);
  if (!scope) return false;
  const byId = identityScopes(identity);
  let current = scope;
  for (let i = 0; current && i < 32; i += 1) {
    if (current.id === assignment.scopeId) return true;
    current = current.parentId ? byId.get(current.parentId) : null;
  }
  return false;
}
function rolesAt(identity, scopeKey) {
  return identity.assignments.filter((assignment) => assignmentCovers(identity, assignment, scopeKey)).map((assignment) => assignment.roleKey);
}
function workerTaskTypes(identity, scopeKey) {
  const roles = new Set(rolesAt(identity, scopeKey));
  return Object.entries(TASK_ROLE).filter(([, role]) => roles.has(role)).map(([taskType]) => taskType);
}
function canManageQueue(identity, scopeKey) {
  const roles = new Set(rolesAt(identity, scopeKey));
  return (roles.has('apartments_admin') || roles.has('apartments_manager'))
    && identity.can('apartments.work.assign', scopeKey)
    && identity.can('apartments.work.update', scopeKey);
}
async function propertyForScope(db, scopeKey) {
  const { data: mapping, error: mapError } = await db.from('kedu_apartments_property_identity_scopes')
    .select('property_id,identity_scope_key').eq('identity_scope_key', scopeKey).maybeSingle();
  if (mapError || !mapping) return { error: mapError || new Error('Property scope is not mapped.') };
  const { data: property, error } = await db.from('kedu_apartments_properties')
    .select('id,property_name,is_active').eq('id', mapping.property_id).maybeSingle();
  if (error || !property?.is_active) return { error: error || new Error('Property is not active.') };
  return { data: { id: property.id, name: property.property_name, scopeKey: mapping.identity_scope_key }, error: null };
}
async function assignedTargetHasRole(identity, principalId, roleKey, targetScopeKey) {
  const { data: principal, error: principalError } = await identity.admin.from('kedu_identity_principals')
    .select('id,status').eq('id', principalId).maybeSingle();
  if (principalError || principal?.status !== 'active') return false;
  const { data: membership, error: membershipError } = await identity.admin.from('kedu_identity_memberships')
    .select('id,status,valid_from,valid_until').eq('tenant_id', identity.tenantId).eq('principal_id', principalId).maybeSingle();
  if (membershipError || membership?.status !== 'active') return false;
  const now = Date.now();
  if ((membership.valid_from && Date.parse(membership.valid_from) > now) || (membership.valid_until && Date.parse(membership.valid_until) <= now)) return false;
  const { data: role, error: roleError } = await identity.admin.from('kedu_identity_roles')
    .select('id,status').eq('tenant_id', identity.tenantId).eq('role_key', roleKey).maybeSingle();
  if (roleError || role?.status !== 'active') return false;
  const assignments = [];
  for (let from = 0; from < 100000; from += 1000) {
    const { data, error } = await identity.admin.from('kedu_identity_role_assignments')
      .select('id,scope_id,status,effective_from,effective_until').eq('tenant_id', identity.tenantId)
      .eq('membership_id', membership.id).eq('role_id', role.id).eq('status', 'active').order('id').range(from, from + 999);
    if (error) return false;
    assignments.push(...(data || []));
    if ((data || []).length < 1000) break;
    if (from >= 99000) return false;
  }
  return assignments.some((assignment) => Date.parse(assignment.effective_from) <= now
    && (!assignment.effective_until || Date.parse(assignment.effective_until) > now)
    && assignmentCovers(identity, { scopeId: assignment.scope_id }, targetScopeKey));
}
async function fetchScopeRows(db, table, columns, scopeKey, manager, principalId, allowedTypes, end, ownOnly = true) {
  let query = db.from(table).select(columns, { count: 'exact' }).eq('identity_scope_key', scopeKey);
  if (ownOnly && !manager) query = query.eq(table === 'kedu_apartments_work_items' ? 'assigned_identity_principal_id' : 'reported_by_identity_principal_id', principalId);
  if (allowedTypes && table === 'kedu_apartments_work_items') query = query.in('task_type', allowedTypes);
  query = query.order(table === 'kedu_apartments_work_items' ? 'created_at' : 'occurred_at', { ascending: false }).order('id', { ascending: false }).range(0, end);
  return query;
}

export async function listApartmentsWork({ page: pageValue = 1, incidentPage: incidentPageValue = 1 } = {}) {
  const identity = await getApartmentsServerAuthorizationContext();
  if (identity.status !== 'ok') return { status: identity.status };
  if (!databaseReady()) return { status: 'unavailable' };
  try {
    const db = getServiceClient();
    const { data: mappings, error: mappingError } = await db.from('kedu_apartments_property_identity_scopes').select('identity_scope_key');
    if (mappingError) return { status: 'unavailable' };
    const mappedScopes = new Set((mappings || []).map((row) => row.identity_scope_key));
    const page = pageNumber(pageValue);
    const incidentPage = pageNumber(incidentPageValue);
    const taskEnd = Math.min(MAX_SCOPE_ROWS - 1, page * PAGE_SIZE);
    const incidentEnd = Math.min(MAX_SCOPE_ROWS - 1, incidentPage * PAGE_SIZE);
    const workScopes = identity.scopes.filter((scope) => mappedScopes.has(scope.key) && identity.can('apartments.work.read', scope.key)
      && ['apartments_admin', 'apartments_manager', 'apartments_caretaker', 'apartments_cleaner', 'apartments_security'].some((role) => rolesAt(identity, scope.key).includes(role)));
    const taskSets = await Promise.all(workScopes.map(async (scope) => {
      const manager = canManageQueue(identity, scope.key);
      const types = manager ? null : workerTaskTypes(identity, scope.key);
      if (!manager && types.length === 0) return { scope, data: [], count: 0, error: null };
      const query = await fetchScopeRows(db, 'kedu_apartments_work_items', 'id,property_id,identity_scope_key,task_type,title,instructions,priority,status,assigned_identity_principal_id,checklist,completion_note,due_at,created_at,updated_at', scope.key, manager, identity.principal.id, types, taskEnd);
      return { scope, data: query.data || [], count: query.count || 0, error: query.error };
    }));
    if (taskSets.some((set) => set.error)) return { status: 'unavailable' };
    const tasks = taskSets.flatMap((set) => (set.data || []).map((item) => ({ ...item, scopeName: set.scope.name, canManage: canManageQueue(identity, set.scope.key), canUpdate: identity.can('apartments.work.update', set.scope.key) && (canManageQueue(identity, set.scope.key) || (item.assigned_identity_principal_id === identity.principal.id && workerTaskTypes(identity, set.scope.key).includes(item.task_type))) })));
    tasks.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id));
    const total = taskSets.reduce((sum, set) => sum + set.count, 0);

    const incidentScopes = identity.scopes.filter((scope) => mappedScopes.has(scope.key) && identity.can('apartments.security.incidents.read', scope.key));
    const incidentSets = await Promise.all(incidentScopes.map(async (scope) => {
      const manager = canManageQueue(identity, scope.key);
      const query = await fetchScopeRows(db, 'kedu_apartments_security_incidents', 'id,property_id,identity_scope_key,incident_type,severity,summary,location_detail,immediate_action,status,occurred_at,created_at,reported_by_identity_principal_id', scope.key, manager, identity.principal.id, null, incidentEnd, false);
      return { scope, data: query.data || [], count: query.count || 0, error: query.error };
    }));
    if (incidentSets.some((set) => set.error)) return { status: 'unavailable' };
    const incidents = incidentSets.flatMap((set) => (set.data || []).map((item) => ({ ...item, scopeName: set.scope.name })));
    incidents.sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || b.id.localeCompare(a.id));
    const incidentTotal = incidentSets.reduce((sum, set) => sum + set.count, 0);
    return {
      status: 'ok',
      workItems: tasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      pagination: { page, pageSize: PAGE_SIZE, total, hasMore: page * PAGE_SIZE < total },
      incidents: incidents.slice((incidentPage - 1) * PAGE_SIZE, incidentPage * PAGE_SIZE),
      incidentPagination: { page: incidentPage, pageSize: PAGE_SIZE, total: incidentTotal, hasMore: incidentPage * PAGE_SIZE < incidentTotal },
      scopes: identity.scopes.filter((scope) => mappedScopes.has(scope.key) && canManageQueue(identity, scope.key)).map((scope) => ({ key: scope.key, name: scope.name })),
      incidentScopes: identity.scopes.filter((scope) => mappedScopes.has(scope.key) && identity.can('apartments.security.incidents.record', scope.key)).map((scope) => ({ key: scope.key, name: scope.name })),
      canCreateWork: identity.scopes.some((scope) => mappedScopes.has(scope.key) && canManageQueue(identity, scope.key)),
      canReportIncident: identity.scopes.some((scope) => mappedScopes.has(scope.key) && identity.can('apartments.security.incidents.record', scope.key)),
      principal: { id: identity.principal.id, displayName: identity.principal.displayName },
    };
  } catch { return { status: 'unavailable' }; }
}

export async function createApartmentsWorkItem(input) {
  const identity = await getApartmentsServerAuthorizationContext();
  if (identity.status !== 'ok') return { status: identity.status };
  if (!databaseReady()) return { status: 'unavailable' };
  const scopeKey = cleanText(input.scopeKey, 120, 1);
  const taskType = TASKS.has(input.taskType) ? input.taskType : null;
  const title = cleanText(input.title, 160, 3);
  const instructions = input.instructions === undefined ? '' : cleanText(input.instructions, 2000, 0);
  const reason = cleanText(input.reason, 1000, 5);
  const assigneeId = typeof input.assigneePrincipalId === 'string' ? input.assigneePrincipalId : '';
  const checklist = validChecklist(input.checklist);
  const priority = ['low', 'normal', 'high', 'urgent'].includes(input.priority) ? input.priority : 'normal';
  if (!scopeKey || !taskType || !title || instructions === null || !reason || !assigneeId || checklist === null) return { status: 'invalid' };
  if (!identity.can('apartments.work.assign', scopeKey) || !identity.can('apartments.work.update', scopeKey)) return { status: 'forbidden' };
  if (!await assignedTargetHasRole(identity, assigneeId, TASK_ROLE[taskType], scopeKey)) return { status: 'forbidden' };
  let dueAt = null;
  if (input.dueAt) {
    const parsed = Date.parse(input.dueAt);
    if (!Number.isFinite(parsed)) return { status: 'invalid' };
    dueAt = new Date(parsed).toISOString();
  }
  try {
    const db = getServiceClient();
    const property = await propertyForScope(db, scopeKey);
    if (property.error) return { status: 'scope_unavailable' };
    const { data: workItemId, error } = await db.rpc('kedu_apartments_create_identity_work_item', {
      p_actor_identity_principal_id: identity.principal.id, p_assignee_identity_principal_id: assigneeId,
      p_property_id: property.data.id, p_scope_key: scopeKey, p_task_type: taskType, p_title: title,
      p_instructions: instructions, p_priority: priority, p_checklist: checklist, p_due_at: dueAt,
      p_reason: reason, p_correlation_id: randomUUID(),
    });
    if (error || !workItemId) return { status: 'unavailable' };
    return { status: 'created', workItemId };
  } catch { return { status: 'unavailable' }; }
}

export async function updateApartmentsWorkItem({ taskId, action, completionNote, checklist, reason }) {
  const identity = await getApartmentsServerAuthorizationContext();
  if (identity.status !== 'ok') return { status: identity.status };
  if (!databaseReady()) return { status: 'unavailable' };
  if (!['accept', 'start', 'complete', 'cancel', 'checklist'].includes(action)) return { status: 'invalid' };
  const cleanReason = cleanText(reason, 1000, 5);
  const cleanNote = completionNote === undefined ? null : cleanText(completionNote, 2000, 0);
  const cleanChecklist = checklist === undefined ? null : validChecklist(checklist);
  if (!cleanReason || cleanNote === null && completionNote !== undefined || cleanChecklist === null) return { status: 'invalid' };
  try {
    const db = getServiceClient();
    const { data: item, error: itemError } = await db.from('kedu_apartments_work_items')
      .select('id,identity_scope_key,task_type,assigned_identity_principal_id,status').eq('id', taskId).maybeSingle();
    if (itemError) return { status: 'unavailable' };
    if (!item) return { status: 'not_found' };
    const scopeKey = item.identity_scope_key;
    const manager = canManageQueue(identity, scopeKey);
    const worker = item.assigned_identity_principal_id === identity.principal.id && workerTaskTypes(identity, scopeKey).includes(item.task_type);
    if (!identity.can('apartments.work.update', scopeKey) || (!manager && !worker) || (action === 'cancel' && !manager)) return { status: 'forbidden' };
    const { error } = await db.rpc('kedu_apartments_update_identity_work_item', {
      p_actor_identity_principal_id: identity.principal.id, p_task_id: item.id, p_action: action,
      p_completion_note: cleanNote, p_checklist: cleanChecklist, p_reason: cleanReason,
      p_can_manage: manager, p_correlation_id: randomUUID(),
    });
    if (error) return { status: error.code === '55000' ? 'invalid_transition' : error.code === '42501' ? 'forbidden' : 'unavailable' };
    return { status: 'updated' };
  } catch { return { status: 'unavailable' }; }
}

export async function recordApartmentsSecurityIncident(input) {
  const identity = await getApartmentsServerAuthorizationContext();
  if (identity.status !== 'ok') return { status: identity.status };
  if (!databaseReady()) return { status: 'unavailable' };
  const scopeKey = cleanText(input.scopeKey, 120, 1);
  const incidentType = INCIDENT_TYPES.has(input.incidentType) ? input.incidentType : null;
  const severity = SEVERITIES.has(input.severity) ? input.severity : null;
  const summary = cleanText(input.summary, 500, 5);
  const location = input.locationDetail === undefined ? null : cleanText(input.locationDetail, 300, 0);
  const action = cleanText(input.immediateAction, 1500, 1);
  const reason = cleanText(input.reason, 1000, 5);
  const occurredAtMs = Date.parse(input.occurredAt || '');
  if (!scopeKey || !incidentType || !severity || !summary || location === null && input.locationDetail !== undefined || !action || !reason || !Number.isFinite(occurredAtMs)) return { status: 'invalid' };
  if (!identity.can('apartments.security.incidents.record', scopeKey)) return { status: 'forbidden' };
  const roleKeys = new Set(rolesAt(identity, scopeKey));
  if (!roleKeys.has('apartments_admin') && !roleKeys.has('apartments_manager') && !roleKeys.has('apartments_security')) return { status: 'forbidden' };
  if (occurredAtMs > Date.now() + 5 * 60_000) return { status: 'invalid' };
  try {
    const db = getServiceClient();
    const property = await propertyForScope(db, scopeKey);
    if (property.error) return { status: 'scope_unavailable' };
    const { data: incidentId, error } = await db.rpc('kedu_apartments_record_identity_security_incident', {
      p_actor_identity_principal_id: identity.principal.id, p_property_id: property.data.id,
      p_scope_key: scopeKey, p_incident_type: incidentType, p_severity: severity,
      p_summary: summary, p_location_detail: location, p_immediate_action: action,
      p_occurred_at: new Date(occurredAtMs).toISOString(), p_reason: reason, p_correlation_id: randomUUID(),
    });
    if (error || !incidentId) return { status: 'unavailable' };
    return { status: 'created', incidentId };
  } catch { return { status: 'unavailable' }; }
}
