import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';

const TENANT_SLUG = 'kedu-holdings';
const APP_SCOPE_KEY = 'kedu-apartments';
const STAFF_ROLE_KEYS = new Set([
  'apartments_admin', 'apartments_manager', 'apartments_finance',
  'apartments_caretaker', 'apartments_cleaner', 'apartments_security',
]);
const APARTMENTS_PERMISSIONS = new Set([
  'apartments.staff.read', 'apartments.staff.invite', 'apartments.staff.assign', 'apartments.staff.suspend',
  'apartments.work.read', 'apartments.work.update', 'apartments.security.incidents.read',
  'apartments.security.incidents.record', 'apartments.finance.read', 'apartments.finance.verify',
]);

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
    .select('id,status,valid_from,valid_until').eq('tenant_id', tenant.id).eq('principal_id', principal.id).eq('status', 'active').limit(5);
  if (membershipError) return { status: 'unavailable' };
  const now = Date.now();
  const membership = (memberships || []).find((row) => (!row.valid_from || Date.parse(row.valid_from) <= now) && (!row.valid_until || Date.parse(row.valid_until) > now));
  if (!membership) return { status: 'forbidden' };

  const [scopeResult, roleResult, assignmentResult, permissionResult] = await Promise.all([
    admin.from('kedu_identity_scopes').select('id,parent_scope_id,scope_type,scope_key,display_name,status').eq('tenant_id', tenant.id).limit(1000),
    admin.from('kedu_identity_roles').select('id,role_key,display_name,status').eq('tenant_id', tenant.id).eq('status', 'active').limit(500),
    admin.from('kedu_identity_role_assignments').select('id,membership_id,role_id,scope_id,status,effective_from,effective_until').eq('tenant_id', tenant.id).eq('membership_id', membership.id).eq('status', 'active').limit(1000),
    admin.from('kedu_identity_role_permissions').select('role_id,permission_key').eq('tenant_id', tenant.id).limit(5000),
  ]);
  if (scopeResult.error || roleResult.error || assignmentResult.error || permissionResult.error) return { status: 'unavailable' };
  const scopes = scopeResult.data || [];
  const roles = roleResult.data || [];
  const assignments = (assignmentResult.data || []).filter((a) => Date.parse(a.effective_from) <= now && (!a.effective_until || Date.parse(a.effective_until) > now));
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
  const allowed = (process.env.KEDU_IDENTITY_ALLOWED_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean);
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') return null;
    if (allowed.length && !allowed.includes(parsed.origin)) return null;
    return parsed.origin;
  } catch { return null; }
}

export async function listApartmentsStaffForCurrentSession() {
  const cfg = config();
  if (!cfg) return { status: 'unavailable' };
  try {
    const context = await getSession(cfg);
    if (context.status !== 'ok') return { status: context.status };
    if (!context.assignments.some((assignment) => context.can('apartments.staff.read', assignment.scope_id))) return { status: 'forbidden' };
    const [{ data: memberships, error: membershipError }, { data: invitations, error: invitationError }] = await Promise.all([
      context.admin.from('kedu_identity_memberships').select('id,principal_id,status,valid_from,valid_until').eq('tenant_id', context.tenant.id).limit(1000),
      context.admin.from('kedu_identity_invitations').select('id,invitee_email,status,expires_at,created_at,scope_id,role_id').eq('tenant_id', context.tenant.id).order('created_at', { ascending: false }).limit(100),
    ]);
    if (membershipError || invitationError) return { status: 'unavailable' };
    const membershipById = new Map((memberships || []).map((m) => [m.id, m]));
    const principalIds = [...new Set((memberships || []).map((m) => m.principal_id))];
    const { data: principals, error: principalError } = principalIds.length
      ? await context.admin.from('kedu_identity_principals').select('id,display_name,primary_email,status').in('id', principalIds).limit(1000)
      : { data: [], error: null };
    if (principalError) return { status: 'unavailable' };
    const principalById = new Map((principals || []).map((p) => [p.id, p]));
    const { data: allAssignments, error: assignmentError } = await context.admin.from('kedu_identity_role_assignments')
      .select('id,membership_id,role_id,scope_id,status,effective_from,effective_until').eq('tenant_id', context.tenant.id).eq('status', 'active').limit(3000);
    if (assignmentError) return { status: 'unavailable' };
    const result = [];
    const now = Date.now();
    for (const assignment of allAssignments || []) {
      const member = membershipById.get(assignment.membership_id);
      const role = context.roleById.get(assignment.role_id);
      const scope = context.scopeById.get(assignment.scope_id);
      if (!member || member.status !== 'active' || (member.valid_from && Date.parse(member.valid_from) > now) || (member.valid_until && Date.parse(member.valid_until) <= now) || !role || !scope || !context.inApartmentsTree(scope.id)) continue;
      if (Date.parse(assignment.effective_from) > now || (assignment.effective_until && Date.parse(assignment.effective_until) <= now)) continue;
      if (!context.can('apartments.staff.read', scope.id)) continue;
      const principal = principalById.get(member.principal_id);
      result.push({ principalId: member.principal_id, assignmentId: assignment.id, displayName: principal?.display_name || '', email: principal?.primary_email || '', roleKey: role.role_key, roleLabel: role.display_name, scopeKey: scope.scope_key, scopeName: scope.display_name, status: principal?.status === 'active' ? 'active' : 'suspended', canAssign: context.can('apartments.staff.assign', scope.id), canSuspend: context.can('apartments.staff.suspend', scope.id) });
    }
    const grantableScopes = context.scopes.filter((scope) => scope.status === 'active' && context.inApartmentsTree(scope.id)
      && (context.can('apartments.staff.invite', scope.id) || context.can('apartments.staff.assign', scope.id)));
    const grantableRoles = [];
    for (const role of context.roles) {
      const perms = context.permissionsByRole.get(role.id) || new Set();
      if (![...perms].every((permission) => APARTMENTS_PERMISSIONS.has(permission))) continue;
      if (grantableScopes.some((scope) => context.can('apartments.staff.invite', scope.id) && [...perms].every((permission) => context.can(permission, scope.id)))) grantableRoles.push({ id: role.id, roleKey: role.role_key, displayName: role.display_name });
    }
    const scopedOptions = grantableScopes.map((scope) => ({ id: scope.id, scopeKey: scope.scope_key, scopeType: scope.scope_type, displayName: scope.display_name }));
    return {
      status: 'ok', staff: result, roles: grantableRoles, scopes: scopedOptions,
      canInvite: context.scopes.some((scope) => context.inApartmentsTree(scope.id) && context.can('apartments.staff.invite', scope.id)),
      canAssign: context.scopes.some((scope) => context.inApartmentsTree(scope.id) && context.can('apartments.staff.assign', scope.id)),
      canSuspend: context.scopes.some((scope) => context.inApartmentsTree(scope.id) && context.can('apartments.staff.suspend', scope.id)),
      invitations: (invitations || []).filter((invite) => context.inApartmentsTree(invite.scope_id)).map((invite) => ({ ...invite, role: context.roleById.get(invite.role_id)?.display_name || 'Apartments staff', scope: context.scopeById.get(invite.scope_id)?.display_name || '' })),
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
    if (![...targetPermissions].every((permission) => APARTMENTS_PERMISSIONS.has(permission) && context.can(permission, scope.id))) return { status: 'forbidden' };
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 320 || cleanReason.length < 5 || cleanReason.length > 1000) return { status: 'invalid' };
    const safe = safeOrigin(origin);
    if (!safe) return { status: 'forbidden' };
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const { data: invitationId, error } = await context.admin.rpc('kedu_identity_create_invitation', {
      p_tenant_id: context.tenant.id, p_email: normalizedEmail, p_token_hash: tokenHash, p_role_id: role.id,
      p_scope_id: scope.id, p_inviter_id: context.principal.id, p_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
    if (error || !invitationId) return { status: error?.code === '23505' ? 'duplicate' : 'unavailable' };
    await context.admin.from('kedu_identity_audit_events').insert({
      tenant_id: context.tenant.id, actor_principal_id: context.principal.id, event_key: 'apartments.staff.invited',
      target_type: 'invitation', target_id: invitationId, scope_id: scope.id, reason: cleanReason,
      source: 'kedu-apartments-staff-api', details: { role_key: role.role_key },
    });
    return { status: 'created', invitation: { id: invitationId, email: normalizedEmail, role: role.display_name, scope: scope.display_name, expiresInDays: 7, link: `${safe}/OS/identity/accept?token=${token}` } };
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
    return { status: 'ok', principal: { id: context.principal.id, displayName: context.principal.display_name, email: context.principal.primary_email }, assignments: myAssignments };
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
    if (!context.can('apartments.staff.assign', scope.id) || ![...targetPermissions].every((permission) => APARTMENTS_PERMISSIONS.has(permission) && context.can(permission, scope.id))) return { status: 'forbidden' };
    const { data: targetMembership, error: membershipError } = await context.admin.from('kedu_identity_memberships')
      .select('id,status,valid_from,valid_until').eq('tenant_id', context.tenant.id).eq('principal_id', principalId).maybeSingle();
    if (membershipError) return { status: 'unavailable' };
    const now = Date.now();
    if (!targetMembership || targetMembership.status !== 'active' || (targetMembership.valid_from && Date.parse(targetMembership.valid_from) > now) || (targetMembership.valid_until && Date.parse(targetMembership.valid_until) <= now)) return { status: 'invalid' };
    const { data: existing, error: existingError } = await context.admin.from('kedu_identity_role_assignments')
      .select('id,status,effective_from,effective_until').eq('tenant_id', context.tenant.id).eq('membership_id', targetMembership.id)
      .eq('role_id', role.id).eq('scope_id', scope.id).eq('status', 'active').limit(10);
    if (existingError) return { status: 'unavailable' };
    if ((existing || []).some((row) => Date.parse(row.effective_from) <= now && (!row.effective_until || Date.parse(row.effective_until) > now))) return { status: 'duplicate' };
    const { data: assignment, error } = await context.admin.from('kedu_identity_role_assignments').insert({
      tenant_id: context.tenant.id, membership_id: targetMembership.id, role_id: role.id, scope_id: scope.id,
      status: 'active', effective_from: new Date().toISOString(), assigned_by_principal_id: context.principal.id, reason: cleanReason,
    }).select('id').single();
    if (error || !assignment) return { status: 'unavailable' };
    const audit = await context.admin.from('kedu_identity_audit_events').insert({
      tenant_id: context.tenant.id, actor_principal_id: context.principal.id, event_key: 'apartments.staff.role_assigned',
      target_type: 'role_assignment', target_id: assignment.id, scope_id: scope.id, reason: cleanReason,
      source: 'kedu-apartments-staff-api', details: { target_principal_id: principalId, role_key: role.role_key },
    });
    if (audit.error) return { status: 'unavailable' };
    return { status: 'assigned', assignmentId: assignment.id };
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
    const { error: updateError } = await context.admin.from('kedu_identity_role_assignments').update({ status: 'suspended', effective_until: new Date().toISOString() })
      .eq('tenant_id', context.tenant.id).eq('id', assignment.id).eq('status', 'active');
    if (updateError) return { status: 'unavailable' };
    const audit = await context.admin.from('kedu_identity_audit_events').insert({
      tenant_id: context.tenant.id, actor_principal_id: context.principal.id, event_key: 'apartments.staff.assignment_suspended',
      target_type: 'role_assignment', target_id: assignment.id, scope_id: scope.id, reason: cleanReason,
      source: 'kedu-apartments-staff-api', details: { target_principal_id: principalId, role_key: role.role_key },
    });
    if (audit.error) return { status: 'unavailable' };
    return { status: 'suspended' };
  } catch { return { status: 'unavailable' }; }
}
