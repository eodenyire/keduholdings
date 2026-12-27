import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import { isApartmentsRolePermissionSetAllowed } from './apartments-permissions.mjs';
import { sendInvitationEmail } from './invitation-email.mjs';

const TENANT_SLUG = 'kedu-holdings';
const APP_SCOPE_KEY = 'kedu-apartments';
const STAFF_ROLE_KEYS = new Set([
  'apartments_admin', 'apartments_manager', 'apartments_finance',
  'apartments_caretaker', 'apartments_cleaner', 'apartments_security',
]);
const PAGE_SIZE = 1000;
const MAX_AUTH_ROWS = 100000;

async function fetchAllRows(queryFactory, order = ['id']) {
  const rows = [];
  for (let start = 0; start < MAX_AUTH_ROWS; start += PAGE_SIZE) {
    let query = queryFactory();
    for (const column of order) query = query.order(column, { ascending: true });
    const { data, error } = await query.range(start, start + PAGE_SIZE - 1);
    if (error) return { data: null, error };
    rows.push(...(data || []));
    if ((data || []).length < PAGE_SIZE) return { data: rows, error: null };
  }
  return { data: null, error: new Error('Identity result exceeded the safe pagination ceiling.') };
}

function pageParams(pageValue, sizeValue) {
  const page = Math.max(1, Math.min(10000, Number.parseInt(pageValue, 10) || 1));
  const pageSize = Math.max(1, Math.min(100, Number.parseInt(sizeValue, 10) || 50));
  return { page, pageSize, from: (page - 1) * pageSize };
}

function config() {
  const url = process.env.NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.KEDU_IDENTITY_SUPABASE_SECRET_KEY;
  if (!url || !key || !secret) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') return null;
    return { url: parsed.origin, key, secret };
  } catch { return null; }
}

async function getSession(cfg) {
  const jar = await cookies();
  const auth = createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) { try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* Route/page may not be writable. */ } },
    },
  });
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user) return { status: 'unauthenticated' };
  if (!user.email_confirmed_at || !user.email) return { status: 'forbidden' };
  const [{ data: assurance, error: assuranceError }, { data: factors, error: factorError }] = await Promise.all([
    auth.auth.mfa.getAuthenticatorAssuranceLevel(), auth.auth.mfa.listFactors(),
  ]);
  if (assuranceError || factorError) return { status: 'unavailable' };
  const verified = [...(factors?.totp || []), ...(factors?.phone || [])].some((factor) => factor.status === 'verified');
  if (!verified || assurance?.currentLevel !== 'aal2') return { status: 'mfa_required' };
  const admin = createClient(cfg.url, cfg.secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const issuer = `${cfg.url}/auth/v1`;
  const { data: provider, error: providerError } = await admin.from('kedu_identity_provider_identities')
    .select('principal_id').eq('issuer', issuer).eq('subject', user.id).maybeSingle();
  if (providerError) return { status: 'unavailable' };
  if (!provider) return { status: 'forbidden' };
  const { data: principal, error: principalError } = await admin.from('kedu_identity_principals')
    .select('id,display_name,primary_email,status').eq('id', provider.principal_id).maybeSingle();
  if (principalError) return { status: 'unavailable' };
  if (!principal || principal.status !== 'active') return { status: 'forbidden' };
  const { data: tenant, error: tenantError } = await admin.from('kedu_identity_tenants')
    .select('id,slug,display_name,status').eq('slug', TENANT_SLUG).maybeSingle();
  if (tenantError) return { status: 'unavailable' };
  if (!tenant || tenant.status !== 'active') return { status: 'forbidden' };
  const { data: memberships, error: membershipError } = await admin.from('kedu_identity_memberships')
    .select('id,status,valid_from,valid_until').eq('tenant_id', tenant.id).eq('principal_id', principal.id).eq('status', 'active').maybeSingle();
  if (membershipError) return { status: 'unavailable' };
  const now = Date.now();
  const membership = memberships && (!memberships.valid_from || Date.parse(memberships.valid_from) <= now)
    && (!memberships.valid_until || Date.parse(memberships.valid_until) > now) ? memberships : null;
  if (!membership) return { status: 'forbidden' };

  const [scopeResult, roleResult, assignmentResult, permissionResult] = await Promise.all([
    fetchAllRows(() => admin.from('kedu_identity_scopes').select('id,parent_scope_id,scope_type,scope_key,display_name,status').eq('tenant_id', tenant.id)),
    fetchAllRows(() => admin.from('kedu_identity_roles').select('id,role_key,display_name,status').eq('tenant_id', tenant.id).eq('status', 'active')),
    fetchAllRows(() => admin.from('kedu_identity_role_assignments').select('id,membership_id,role_id,scope_id,status,effective_from,effective_until').eq('tenant_id', tenant.id).eq('status', 'active')),
    fetchAllRows(() => admin.from('kedu_identity_role_permissions').select('role_id,permission_key').eq('tenant_id', tenant.id), ['role_id', 'permission_key']),
  ]);
  if (scopeResult.error || roleResult.error || assignmentResult.error || permissionResult.error) return { status: 'unavailable' };
  const scopes = scopeResult.data || [];
  const roles = roleResult.data || [];
  const assignments = (assignmentResult.data || []).filter((a) => a.membership_id === membership.id && Date.parse(a.effective_from) <= now && (!a.effective_until || Date.parse(a.effective_until) > now));
  const roleById = new Map(roles.map((role) => [role.id, role]));
  const scopeById = new Map(scopes.map((scope) => [scope.id, scope]));
  const permissionsByRole = new Map();
  for (const item of permissionResult.data || []) {
    if (!permissionsByRole.has(item.role_id)) permissionsByRole.set(item.role_id, new Set());
    permissionsByRole.get(item.role_id).add(item.permission_key);
  }
  const activeAssignments = assignments.filter((a) => roleById.has(a.role_id) && scopeById.get(a.scope_id)?.status === 'active');
  const apartmentScope = scopes.find((scope) => scope.scope_key === APP_SCOPE_KEY && scope.status === 'active');
  if (!apartmentScope) return { status: 'setup_required' };
  const ancestors = (scopeId) => {
    const result = new Set();
    let current = scopeById.get(scopeId);
    for (let i = 0; current && i < 32; i += 1) {
      result.add(current.id);
      current = current.parent_scope_id ? scopeById.get(current.parent_scope_id) : null;
    }
    return result;
  };
  const can = (permission, targetScopeId) => activeAssignments.some((assignment) => {
    const role = roleById.get(assignment.role_id);
    if (!role || !STAFF_ROLE_KEYS.has(role.role_key) || !permissionsByRole.get(role.id)?.has(permission)) return false;
    if (!targetScopeId) return true;
    return ancestors(targetScopeId).has(assignment.scope_id);
  });
  const inApartmentsTree = (scopeId) => ancestors(scopeId).has(apartmentScope.id);
  const staffAssignments = activeAssignments.filter((a) => STAFF_ROLE_KEYS.has(roleById.get(a.role_id)?.role_key) && inApartmentsTree(a.scope_id));
  return {
    status: 'ok', admin, user, principal, tenant, membership, scopes, roles: roles.filter((r) => STAFF_ROLE_KEYS.has(r.role_key)),
    assignments: staffAssignments, roleById, scopeById, permissionsByRole, can, inApartmentsTree, apartmentScope,
  };
}

function safeOrigin(origin) {
  const allowed = [
    'https://keduholdings.vercel.app',
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    ...(process.env.KEDU_IDENTITY_ALLOWED_ORIGINS || '').split(',').map((value) => value.trim()),
  ].filter(Boolean).map((value) => { try { return new URL(value).origin; } catch { return null; } }).filter(Boolean);
  try {
    const parsed = new URL(origin);
    const localAllowed = process.env.NODE_ENV !== 'production' && parsed.hostname === 'localhost' && parsed.protocol === 'http:';
    if (parsed.protocol !== 'https:' && !localAllowed) return null;
    if (!allowed.includes(parsed.origin) && !localAllowed) return null;
    return parsed.origin;
  } catch { return null; }
}

async function fetchByIds(admin, table, columns, key, ids) {
  const rows = [];
  for (let index = 0; index < ids.length; index += 100) {
    const batch = ids.slice(index, index + 100);
    const result = await fetchAllRows(() => admin.from(table).select(columns).in(key, batch));
    if (result.error) return result;
    rows.push(...result.data);
  }
  return { data: rows, error: null };
}

export async function listApartmentsStaffForCurrentSession({ page: pageValue = 1, pageSize: pageSizeValue = 50, invitationPage: invitePageValue = 1, search = '' } = {}) {
  const cfg = config();
  if (!cfg) return { status: 'unavailable' };
  try {
    const context = await getSession(cfg);
    if (context.status !== 'ok') return { status: context.status };
    const { page, pageSize, from } = pageParams(pageValue, pageSizeValue);
    const { page: invitationPage, from: invitationFrom } = pageParams(invitePageValue, pageSizeValue);
    const readableScopes = context.scopes.filter((scope) => scope.status === 'active' && context.inApartmentsTree(scope.id) && context.can('apartments.staff.read', scope.id));
    if (!readableScopes.length) return { status: 'forbidden' };
    const scopeIds = readableScopes.map((scope) => scope.id);
    const staffRoleIds = context.roles.map((role) => role.id);
    const assignmentRows = staffRoleIds.length ? await fetchAllRows(() => context.admin.from('kedu_identity_role_assignments')
      .select('id,membership_id,role_id,scope_id,status,effective_from,effective_until').eq('tenant_id', context.tenant.id)
      .eq('status', 'active').in('scope_id', scopeIds).in('role_id', staffRoleIds)) : { data: [], error: null };
    const allAssignments = assignmentRows.data || [];
    if (assignmentRows.error) return { status: 'unavailable' };
    const membershipIds = [...new Set(allAssignments.map((assignment) => assignment.membership_id))];
    const membershipResult = await fetchByIds(context.admin, 'kedu_identity_memberships', 'id,principal_id,status,valid_from,valid_until', 'id', membershipIds);
    if (membershipResult.error) return { status: 'unavailable' };
    const membershipById = new Map(membershipResult.data.map((member) => [member.id, member]));
    const principalIds = [...new Set(membershipResult.data.map((member) => member.principal_id))];
    const principalResult = await fetchByIds(context.admin, 'kedu_identity_principals', 'id,display_name,primary_email,status', 'id', principalIds);
    if (principalResult.error) return { status: 'unavailable' };
    const principalById = new Map(principalResult.data.map((principal) => [principal.id, principal]));
    const invitationResult = await fetchAllRows(() => context.admin.from('kedu_identity_invitations')
      .select('id,invitee_email,status,expires_at,created_at,scope_id,role_id').eq('tenant_id', context.tenant.id).in('scope_id', scopeIds), ['created_at', 'id']);
    if (invitationResult.error) return { status: 'unavailable' };
    const result = [];
    const now = Date.now();
    for (const assignment of allAssignments) {
      const member = membershipById.get(assignment.membership_id);
      const role = context.roleById.get(assignment.role_id);
      const scope = context.scopeById.get(assignment.scope_id);
      if (!member || member.status !== 'active' || (member.valid_from && Date.parse(member.valid_from) > now) || (member.valid_until && Date.parse(member.valid_until) <= now) || !role || !scope || !context.inApartmentsTree(scope.id)) continue;
      if (Date.parse(assignment.effective_from) > now || (assignment.effective_until && Date.parse(assignment.effective_until) <= now)) continue;
      if (!context.can('apartments.staff.read', scope.id)) continue;
      const principal = principalById.get(member.principal_id);
      result.push({ principalId: member.principal_id, assignmentId: assignment.id, displayName: principal?.display_name || '', email: principal?.primary_email || '', roleKey: role.role_key, roleLabel: role.display_name, scopeKey: scope.scope_key, scopeName: scope.display_name, status: principal?.status === 'active' ? 'active' : 'suspended', canAssign: context.can('apartments.staff.assign', scope.id), canSuspend: context.can('apartments.staff.suspend', scope.id) });
    }
    result.sort((a, b) => `${a.scopeKey}:${a.displayName}:${a.assignmentId}`.localeCompare(`${b.scopeKey}:${b.displayName}:${b.assignmentId}`));
    const filterText = typeof search === 'string' ? search.trim().slice(0, 120).toLowerCase() : '';
    const filteredStaff = filterText ? result.filter((person) => `${person.displayName} ${person.email} ${person.roleLabel} ${person.scopeName}`.toLowerCase().includes(filterText)) : result;
    const grantableScopes = context.scopes.filter((scope) => scope.status === 'active' && context.inApartmentsTree(scope.id)
      && (context.can('apartments.staff.invite', scope.id) || context.can('apartments.staff.assign', scope.id)));
    const grantableRoles = [];
    for (const role of context.roles) {
      const perms = context.permissionsByRole.get(role.id) || new Set();
      if (!isApartmentsRolePermissionSetAllowed([...perms])) continue;
      if (grantableScopes.some((scope) => context.can('apartments.staff.invite', scope.id) && [...perms].every((permission) => context.can(permission, scope.id)))) grantableRoles.push({ id: role.id, roleKey: role.role_key, displayName: role.display_name });
    }
    const scopedOptions = grantableScopes.map((scope) => ({ id: scope.id, scopeKey: scope.scope_key, scopeType: scope.scope_type, displayName: scope.display_name }));
    const invitations = invitationResult.data.filter((invite) => context.inApartmentsTree(invite.scope_id)).map((invite) => ({ ...invite, role: context.roleById.get(invite.role_id)?.display_name || 'Apartments staff', scope: context.scopeById.get(invite.scope_id)?.display_name || '' }));
    invitations.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || a.id.localeCompare(b.id));
    return {
      status: 'ok', staff: filteredStaff.slice(from, from + pageSize), roles: grantableRoles, scopes: scopedOptions,
      pagination: { page, pageSize, total: filteredStaff.length, hasMore: from + pageSize < filteredStaff.length },
      canInvite: context.scopes.some((scope) => context.inApartmentsTree(scope.id) && context.can('apartments.staff.invite', scope.id)),
      canAssign: context.scopes.some((scope) => context.inApartmentsTree(scope.id) && context.can('apartments.staff.assign', scope.id)),
      canSuspend: context.scopes.some((scope) => context.inApartmentsTree(scope.id) && context.can('apartments.staff.suspend', scope.id)),
      invitations: invitations.slice(invitationFrom, invitationFrom + pageSize),
      invitationPagination: { page: invitationPage, pageSize, total: invitations.length, hasMore: invitationFrom + pageSize < invitations.length },
      principal: { id: context.principal.id, displayName: context.principal.display_name },
    };
  } catch { return { status: 'unavailable' }; }
}

export async function createApartmentsStaffInvitation({ email, roleId, scopeId, reason, origin }) {
  const cfg = config();
  if (!cfg) return { status: 'unavailable' };
  try {
    const context = await getSession(cfg);
    if (context.status !== 'ok') return { status: context.status };
    const scope = context.scopeById.get(scopeId);
    const role = context.roles.find((item) => item.id === roleId);
    if (!scope || !role || !context.inApartmentsTree(scope.id) || !context.can('apartments.staff.invite', scope.id)) return { status: 'forbidden' };
    const targetPermissions = context.permissionsByRole.get(role.id) || new Set();
    if (!isApartmentsRolePermissionSetAllowed([...targetPermissions]) || ![...targetPermissions].every((permission) => context.can(permission, scope.id))) return { status: 'forbidden' };
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 320 || cleanReason.length < 5 || cleanReason.length > 1000) return { status: 'invalid' };
    const safe = safeOrigin(origin);
    if (!safe) return { status: 'forbidden' };
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const { data: invitationId, error } = await context.admin.rpc('kedu_identity_apartments_invite_staff', {
      p_tenant_id: context.tenant.id, p_email: normalizedEmail, p_token_hash: tokenHash, p_role_id: role.id,
      p_scope_id: scope.id, p_inviter_id: context.principal.id, p_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      p_reason: cleanReason,
    });
    if (error || !invitationId) return { status: error?.code === '23505' ? 'duplicate' : 'unavailable' };
    const link = `${safe}/OS/identity/accept?token=${token}`;
    const delivery = await sendInvitationEmail({ to: normalizedEmail, link, roleLabel: role.display_name, scopeLabel: scope.display_name });
    return { status: 'created', invitation: { id: invitationId, email: normalizedEmail, role: role.display_name, scope: scope.display_name, expiresInDays: 7, link, emailDelivered: delivery.delivered } };
  } catch { return { status: 'unavailable' }; }
}

export async function getApartmentsWorkerContext() {
  const cfg = config();
  if (!cfg) return { status: 'unavailable' };
  try {
    const context = await getSession(cfg);
    if (context.status !== 'ok') return { status: context.status };
    const myAssignments = [];
    for (const assignment of context.assignments) {
      const role = context.roleById.get(assignment.role_id);
      const scope = context.scopeById.get(assignment.scope_id);
      if (!role || !scope) continue;
      myAssignments.push({ roleKey: role.role_key, roleLabel: role.display_name, scopeKey: scope.scope_key, scopeName: scope.display_name, permissions: [...(context.permissionsByRole.get(role.id) || [])] });
    }
    if (myAssignments.length === 0) return { status: 'forbidden' };
    // Creation authority: a tenant-root identity administrator can also
    // create Apartments staff/tenant identities, even though only
    // Apartments-scoped assignments appear in the directory above.
    const canCreateIdentities = context.can('apartments.staff.invite', context.apartmentScope.id)
      || context.assignments.some((assignment) => context.roleById.get(assignment.role_id)?.role_key === 'identity_administrator');
    const canOpenOperationsDashboard = context.can('apartments.dashboard.read', context.apartmentScope.id)
      && context.can('apartments.inventory.read', context.apartmentScope.id);
    return { status: 'ok', principal: { id: context.principal.id, displayName: context.principal.display_name, email: context.principal.primary_email }, assignments: myAssignments, canCreateIdentities, canOpenOperationsDashboard };
  } catch { return { status: 'unavailable' }; }
}

export async function getApartmentsServerAuthorizationContext() {
  const cfg = config();
  if (!cfg) return { status: 'unavailable' };
  try {
    const context = await getSession(cfg);
    if (context.status !== 'ok') return { status: context.status };
    return {
      status: 'ok', admin: context.admin, tenantId: context.tenant.id,
      principal: { id: context.principal.id, displayName: context.principal.display_name, email: context.principal.primary_email },
      scopes: context.scopes.filter((scope) => scope.status === 'active' && context.inApartmentsTree(scope.id)).map((scope) => ({ id: scope.id, key: scope.scope_key, name: scope.display_name, type: scope.scope_type, parentId: scope.parent_scope_id })),
      assignments: context.assignments.map((assignment) => {
        const role = context.roleById.get(assignment.role_id);
        const scope = context.scopeById.get(assignment.scope_id);
        return role && scope ? { roleKey: role.role_key, roleLabel: role.display_name, scopeId: scope.id, scopeKey: scope.scope_key, scopeName: scope.display_name, permissions: [...(context.permissionsByRole.get(role.id) || [])] } : null;
      }).filter(Boolean),
      can(permission, scopeKey) {
        const scope = context.scopes.find((item) => item.scope_key === scopeKey && item.status === 'active');
        return Boolean(scope && context.inApartmentsTree(scope.id) && context.can(permission, scope.id));
      },
      scopeByKey(key) {
        const scope = context.scopes.find((item) => item.scope_key === key && item.status === 'active' && context.inApartmentsTree(item.id));
        return scope ? { id: scope.id, key: scope.scope_key, name: scope.display_name, type: scope.scope_type, parentId: scope.parent_scope_id } : null;
      },
    };
  } catch { return { status: 'unavailable' }; }
}

export async function assignApartmentsRole({ principalId, roleId, scopeId, reason }) {
  const cfg = config();
  if (!cfg) return { status: 'unavailable' };
  try {
    const context = await getSession(cfg);
    if (context.status !== 'ok') return { status: context.status };
    const scope = context.scopeById.get(scopeId);
    const role = context.roles.find((item) => item.id === roleId);
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (!scope || !role || !context.inApartmentsTree(scope.id) || cleanReason.length < 5 || cleanReason.length > 1000) return { status: 'invalid' };
    const targetPermissions = context.permissionsByRole.get(role.id) || new Set();
    if (!context.can('apartments.staff.assign', scope.id) || !isApartmentsRolePermissionSetAllowed([...targetPermissions]) || ![...targetPermissions].every((permission) => context.can(permission, scope.id))) return { status: 'forbidden' };
    const { data: targetMembership, error: membershipError } = await context.admin.from('kedu_identity_memberships')
      .select('id,status,valid_from,valid_until').eq('tenant_id', context.tenant.id).eq('principal_id', principalId).maybeSingle();
    if (membershipError) return { status: 'unavailable' };
    const now = Date.now();
    if (!targetMembership || targetMembership.status !== 'active' || (targetMembership.valid_from && Date.parse(targetMembership.valid_from) > now) || (targetMembership.valid_until && Date.parse(targetMembership.valid_until) <= now)) return { status: 'invalid' };
    const { data: assignmentId, error } = await context.admin.rpc('kedu_identity_apartments_assign_staff', {
      p_tenant_id: context.tenant.id, p_target_principal_id: principalId, p_role_id: role.id,
      p_scope_id: scope.id, p_actor_id: context.principal.id, p_reason: cleanReason,
    });
    if (error || !assignmentId) return { status: error?.code === '23505' ? 'duplicate' : error?.code === '42501' ? 'forbidden' : 'unavailable' };
    return { status: 'assigned', assignmentId };
  } catch { return { status: 'unavailable' }; }
}

export async function suspendApartmentsAssignment({ principalId, assignmentId, reason }) {
  const cfg = config();
  if (!cfg) return { status: 'unavailable' };
  try {
    const context = await getSession(cfg);
    if (context.status !== 'ok') return { status: context.status };
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (cleanReason.length < 5 || cleanReason.length > 1000) return { status: 'invalid' };
    const { data: assignment, error: assignmentError } = await context.admin.from('kedu_identity_role_assignments')
      .select('id,membership_id,role_id,scope_id,status').eq('tenant_id', context.tenant.id).eq('id', assignmentId).maybeSingle();
    if (assignmentError) return { status: 'unavailable' };
    const scope = assignment && context.scopeById.get(assignment.scope_id);
    const role = assignment && context.roleById.get(assignment.role_id);
    if (!assignment || !scope || !role || !STAFF_ROLE_KEYS.has(role.role_key) || !context.inApartmentsTree(scope.id) || !context.can('apartments.staff.suspend', scope.id)) return { status: 'forbidden' };
    const { data: member, error: memberError } = await context.admin.from('kedu_identity_memberships')
      .select('principal_id').eq('tenant_id', context.tenant.id).eq('id', assignment.membership_id).maybeSingle();
    if (memberError) return { status: 'unavailable' };
    if (!member || member.principal_id !== principalId) return { status: 'forbidden' };
    if (assignment.status !== 'active') return { status: 'duplicate' };
    const { error: updateError } = await context.admin.rpc('kedu_identity_apartments_suspend_staff', {
      p_tenant_id: context.tenant.id, p_target_principal_id: principalId, p_assignment_id: assignment.id,
      p_actor_id: context.principal.id, p_reason: cleanReason,
    });
    if (updateError) return { status: updateError.code === '42501' ? 'forbidden' : updateError.code === 'P0002' ? 'duplicate' : 'unavailable' };
    return { status: 'suspended' };
  } catch { return { status: 'unavailable' }; }
}
