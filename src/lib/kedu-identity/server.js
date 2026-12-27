import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import { firstAdminDisplayName, isEligibleFirstAdmin } from './bootstrap.mjs';
import { sendInvitationEmail } from './invitation-email.mjs';
import { buildIdentityAuthCallbackLink, sendIdentityActionEmail } from './admin-action-email.mjs';
import { APARTMENTS_TENANT_ROLE_KEY } from './invitation-roles.mjs';
import { getApartmentsWorkerContext } from './apartments-staff.js';
import { getTenantPortalContext } from '../kedu-apartments/tenant-portal.js';

const URL_ENV = 'NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL';
const PUBLISHABLE_KEY_ENV = 'NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY';
const SECRET_KEY_ENV = 'KEDU_IDENTITY_SUPABASE_SECRET_KEY';

function identityConfig() {
  const url = process.env[URL_ENV];
  const publishableKey = process.env[PUBLISHABLE_KEY_ENV];
  if (!url || !publishableKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') return null;
    return { url: parsed.origin, publishableKey };
  } catch {
    return null;
  }
}

function identityAdminClient(config) {
  const secretKey = process.env[SECRET_KEY_ENV];
  if (!config || !secretKey) return null;
  return createClient(config.url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { 'X-Kedu-Service': 'kedu-identity' } },
  });
}

async function identityAuthClient(config) {
  const cookieStore = await cookies();
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server components cannot write cookies; the dedicated auth flow persists refreshes.
        }
      },
    },
  });
}

function unavailable(reason = 'service_unavailable') {
  return { mode: reason, authenticated: false, principal: null, memberships: [] };
}

/**
 * Returns the minimum server-resolved Identity context for the current request.
 * Never accepts tenant, role, principal, or MFA state from client-supplied data.
 */
export async function getIdentityRequestContext() {
  const config = identityConfig();
  if (!config) return unavailable('sign_in_unavailable');

  try {
    const authClient = await identityAuthClient(config);
    const { data: { user }, error: userError } = await authClient.auth.getUser();
    if (userError || !user) return { mode: 'sign_in', authenticated: false, principal: null, memberships: [] };
    if (!user.email_confirmed_at) {
      return { mode: 'verification_required', authenticated: true, principal: null, memberships: [] };
    }

    const { data: assurance, error: assuranceError } = await authClient.auth.mfa.getAuthenticatorAssuranceLevel();
    const { data: factorData, error: factorError } = await authClient.auth.mfa.listFactors();
    if (assuranceError || factorError) return unavailable();
    const verifiedFactors = [...(factorData?.totp ?? []), ...(factorData?.phone ?? [])]
      .filter((factor) => factor.status === 'verified');
    if (verifiedFactors.length === 0 || assurance?.currentLevel !== 'aal2') {
      return { mode: 'mfa_required', authenticated: true, principal: null, memberships: [] };
    }

    const admin = identityAdminClient(config);
    if (!admin) return { mode: 'service_unavailable', authenticated: true, principal: null, memberships: [] };

    const issuer = `${config.url}/auth/v1`;
    const { data: providerIdentity, error: providerError } = await admin
      .from('kedu_identity_provider_identities')
      .select('principal_id')
      .eq('issuer', issuer)
      .eq('subject', user.id)
      .maybeSingle();
    if (providerError) return { mode: 'service_unavailable', authenticated: true, principal: null, memberships: [] };
    if (!providerIdentity) {
      const { data: bootstrapState, error: bootstrapStateError } = await admin
        .from('kedu_identity_bootstrap_state')
        .select('bootstrap_key')
        .eq('bootstrap_key', 'first_admin')
        .maybeSingle();
      if (bootstrapStateError) return { mode: 'service_unavailable', authenticated: true, principal: null, memberships: [] };
      if (!bootstrapState && isEligibleFirstAdmin(user)) {
        return { mode: 'bootstrap_available', authenticated: true, principal: null, memberships: [] };
      }
      return { mode: 'access_pending', authenticated: true, principal: null, memberships: [] };
    }

    const { data: principal, error: principalError } = await admin
      .from('kedu_identity_principals')
      .select('id, display_name, primary_email, status')
      .eq('id', providerIdentity.principal_id)
      .maybeSingle();
    if (principalError || !principal || principal.status !== 'active') {
      return { mode: 'access_pending', authenticated: true, principal: null, memberships: [] };
    }

    const now = Date.now();
    const { data: memberships, error: membershipError } = await admin
      .from('kedu_identity_memberships')
      .select('id, tenant_id, status, valid_from, valid_until')
      .eq('principal_id', principal.id)
      .eq('status', 'active');
    if (membershipError) return { mode: 'service_unavailable', authenticated: true, principal: null, memberships: [] };

    const eligibleMemberships = (memberships ?? []).filter((membership) => (
      (!membership.valid_from || Date.parse(membership.valid_from) <= now)
      && (!membership.valid_until || Date.parse(membership.valid_until) > now)
    ));
    const tenantResults = await Promise.all(eligibleMemberships.map(async (membership) => {
      const { data: tenant, error } = await admin
        .from('kedu_identity_tenants')
        .select('id, slug, display_name, status')
        .eq('id', membership.tenant_id)
        .maybeSingle();
      if (error || !tenant || tenant.status !== 'active') return null;
      const [directoryAccess, invitationAccess] = await Promise.all([
        invitationAuthority({ admin, config, user }, tenant.id, 'identity.members.read'),
        invitationAuthority({ admin, config, user }, tenant.id, 'identity.invites.create'),
      ]);
      return { id: membership.id, tenant: { id: tenant.id, slug: tenant.slug, displayName: tenant.display_name, canViewDirectory: Boolean(directoryAccess), canManageInvitations: Boolean(invitationAccess) } };
    }));
    const activeMemberships = tenantResults.filter(Boolean);
    if (activeMemberships.length === 0) {
      return { mode: 'access_pending', authenticated: true, principal: null, memberships: [] };
    }

    let canOpenApartmentsTenant = false;
    let canOpenApartmentsStaff = false;
    if (activeMemberships.some(({ tenant }) => tenant.slug === 'kedu-holdings')) {
      const [tenantPortal, staffPortal] = await Promise.all([
        getTenantPortalContext(),
        getApartmentsWorkerContext(),
      ]);
      canOpenApartmentsTenant = tenantPortal.status === 'ok' && tenantPortal.principal?.id === principal.id;
      canOpenApartmentsStaff = staffPortal.status === 'ok' && staffPortal.principal?.id === principal.id;
    }
    const membershipsWithPortalAccess = activeMemberships.map(({ id, tenant }) => ({
      id,
      tenant: {
        ...tenant,
        canOpenApartmentsTenant: tenant.slug === 'kedu-holdings' && canOpenApartmentsTenant,
        canOpenApartmentsStaff: tenant.slug === 'kedu-holdings' && canOpenApartmentsStaff,
      },
    }));

    return {
      mode: 'authorized',
      authenticated: true,
      principal: { id: principal.id, displayName: principal.display_name },
      memberships: membershipsWithPortalAccess,
    };
  } catch {
    return unavailable();
  }
}

/**
 * Creates the first internal Identity administrator only after the current
 * session has passed the same server-side email confirmation and
 * AAL2 checks as the page context. The database function is atomic and
 * executable only with the server-held Supabase secret key.
 */
export async function bootstrapFirstAdminFromCurrentSession() {
  const context = await getIdentityRequestContext();
  if (context.mode === 'service_unavailable' || context.mode === 'sign_in_unavailable') return { status: 'unavailable' };
  if (context.mode === 'sign_in') return { status: 'unauthenticated' };
  if (context.mode === 'mfa_required') return { status: 'mfa_required' };
  if (context.mode !== 'bootstrap_available') return { status: 'forbidden' };

  const config = identityConfig();
  if (!config) return { status: 'unavailable' };

  try {
    const authClient = await identityAuthClient(config);
    const { data: { user }, error: userError } = await authClient.auth.getUser();
    if (userError || !user) return { status: 'unauthenticated' };
    if (!user.email_confirmed_at || !isEligibleFirstAdmin(user)) return { status: 'forbidden' };

    const { data: assurance, error: assuranceError } = await authClient.auth.mfa.getAuthenticatorAssuranceLevel();
    const { data: factorData, error: factorError } = await authClient.auth.mfa.listFactors();
    if (assuranceError || factorError) return { status: 'unavailable' };
    const verifiedFactors = [...(factorData?.totp ?? []), ...(factorData?.phone ?? [])]
      .filter((factor) => factor.status === 'verified');
    if (verifiedFactors.length === 0 || assurance?.currentLevel !== 'aal2') return { status: 'mfa_required' };

    const admin = identityAdminClient(config);
    if (!admin) return { status: 'unavailable' };
    const { error: bootstrapError } = await admin.rpc('kedu_identity_bootstrap_first_admin', {
      p_auth_user_id: user.id,
      p_email: user.email.trim().toLowerCase(),
      p_display_name: firstAdminDisplayName(user),
      p_issuer: `${config.url}/auth/v1`,
      p_provider_key: 'supabase_auth',
    });
    if (bootstrapError?.code === '23505') return { status: 'not_available' };
    if (bootstrapError?.code === '42501') return { status: 'forbidden' };
    if (bootstrapError) return { status: 'unavailable' };
    return { status: 'created' };
  } catch {
    return { status: 'unavailable' };
  }
}

async function currentVerifiedSession() {
  const config = identityConfig();
  if (!config) return { status: 'unavailable' };
  const auth = await identityAuthClient(config);
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user) return { status: 'unauthenticated' };
  if (!user.email_confirmed_at || !user.email) return { status: 'forbidden' };
  const { data: assurance, error: assuranceError } = await auth.auth.mfa.getAuthenticatorAssuranceLevel();
  const { data: factors, error: factorError } = await auth.auth.mfa.listFactors();
  if (assuranceError || factorError) return { status: 'unavailable' };
  if (assurance?.currentLevel !== 'aal2' || ![...(factors?.totp ?? []), ...(factors?.phone ?? [])].some((f) => f.status === 'verified')) return { status: 'mfa_required' };
  const admin = identityAdminClient(config);
  return admin ? { status: 'ok', admin, config, user } : { status: 'unavailable' };
}

async function invitationAuthority(session, tenantId, permission) {
  const { data: linked, error: linkError } = await session.admin.from('kedu_identity_provider_identities').select('principal_id').eq('issuer', `${session.config.url}/auth/v1`).eq('subject', session.user.id).maybeSingle();
  if (linkError || !linked) return null;
  const { data: tenant } = await session.admin.from('kedu_identity_tenants').select('id,status').eq('id', tenantId).maybeSingle();
  if (tenant?.status !== 'active') return null;
  const { data: memberships, error } = await session.admin.from('kedu_identity_memberships').select('id,valid_from,valid_until,status').eq('tenant_id', tenantId).eq('principal_id', linked.principal_id).eq('status', 'active');
  if (error || !memberships?.length) return null;
  const ids = memberships.map((m) => m.id);
  const { data: assignments, error: assignmentError } = await session.admin.from('kedu_identity_role_assignments').select('membership_id,role_id,scope_id,status,effective_from,effective_until').eq('tenant_id', tenantId).in('membership_id', ids).eq('status', 'active');
  if (assignmentError || !assignments?.length) return null;
  const roleIds = [...new Set(assignments.map((a) => a.role_id))];
  const { data: rolePermissions, error: rpError } = await session.admin.from('kedu_identity_role_permissions').select('role_id,permission_key').eq('tenant_id', tenantId).in('role_id', roleIds).eq('permission_key', permission);
  if (rpError || !rolePermissions?.length) return null;
  const eligible = assignments.filter((a) => rolePermissions.some((rp) => rp.role_id === a.role_id)
    && a.effective_from && Date.parse(a.effective_from) <= Date.now() && (!a.effective_until || Date.parse(a.effective_until) > Date.now())
    && memberships.some((m) => m.id === a.membership_id && (!m.valid_from || Date.parse(m.valid_from) <= Date.now()) && (!m.valid_until || Date.parse(m.valid_until) > Date.now())));
  return eligible.length ? { principalId: linked.principal_id, tenantId, assignments: eligible, membershipIds: ids } : null;
}

/**
 * Resolve which scopes an invite-capable assignment covers (itself plus
 * descendants) and which permissions the actor effectively holds at a
 * given scope through ancestor assignments. This lets a tenant-root
 * identity administrator who also holds an Apartments role at the
 * business-unit scope grant tenant and staff roles there, while still
 * refusing to grant any permission the actor does not hold.
 */
async function actorScopeCoverage(session, tenantId, authority) {
  const now = Date.now();
  const { data: assignments, error } = await session.admin.from('kedu_identity_role_assignments')
    .select('role_id,scope_id,status,effective_from,effective_until')
    .eq('tenant_id', tenantId).in('membership_id', authority.membershipIds).eq('status', 'active');
  if (error) return null;
  const live = (assignments ?? []).filter((a) => a.effective_from && Date.parse(a.effective_from) <= now
    && (!a.effective_until || Date.parse(a.effective_until) > now));
  const { data: scopes, error: scopeError } = await session.admin.from('kedu_identity_scopes')
    .select('id,parent_scope_id,scope_type,display_name,status')
    .eq('tenant_id', tenantId).eq('status', 'active');
  if (scopeError) return null;
  const scopeById = new Map((scopes ?? []).map((s) => [s.id, s]));
  function ancestorsOf(scopeId) {
    const found = new Set();
    let current = scopeById.get(scopeId);
    while (current && !found.has(current.id)) {
      found.add(current.id);
      current = current.parent_scope_id ? scopeById.get(current.parent_scope_id) : null;
    }
    return found;
  }
  const grantRoots = [...new Set(authority.assignments.map((a) => a.scope_id))];
  const covered = (scopes ?? []).filter((s) => grantRoots.some((root) => ancestorsOf(s.id).has(root)));
  const actorRoleIds = [...new Set(live.map((a) => a.role_id))];
  const { data: perms, error: permError } = actorRoleIds.length
    ? await session.admin.from('kedu_identity_role_permissions').select('role_id,permission_key').eq('tenant_id', tenantId).in('role_id', actorRoleIds)
    : { data: [], error: null };
  if (permError) return null;
  const permsByRole = new Map();
  for (const row of perms ?? []) {
    if (!permsByRole.has(row.role_id)) permsByRole.set(row.role_id, new Set());
    permsByRole.get(row.role_id).add(row.permission_key);
  }
  function permissionsCovering(scopeId) {
    const ancestors = ancestorsOf(scopeId);
    const held = new Set();
    for (const assignment of live) {
      if (!ancestors.has(assignment.scope_id)) continue;
      permsByRole.get(assignment.role_id)?.forEach((p) => held.add(p));
    }
    return held;
  }
  function canGrantAt(targetPerms, scopeId) {
    const held = permissionsCovering(scopeId);
    return (targetPerms ?? []).every((p) => held.has(p));
  }
  // The Apartments Tenant role is a self-service portal role: its
  // permissions (apartments.tenant.portal / .maintenance) belong to the
  // tenant, not to staff. An actor holding identity.invites.create at an
  // ancestor scope must be able to grant it without personally holding
  // tenant permissions; otherwise the tenant role can never be offered
  // by an administrator. This exception applies ONLY to that role —
  // every other role still requires full permission containment above,
  // and the actor must still hold identity.invites.create (checked by
  // invitationAuthority) at a scope covering the target.
  function canGrantRoleAt(roleKey, targetPerms, scopeId) {
    if (roleKey === APARTMENTS_TENANT_ROLE_KEY) return coverageHasInviteAt(scopeId);
    return canGrantAt(targetPerms, scopeId);
  }
  function coverageHasInviteAt(scopeId) {
    return permissionsCovering(scopeId).has('identity.invites.create');
  }
  return { scopes: covered, coveredIds: new Set(covered.map((s) => s.id)), permissionsCovering, canGrantAt, canGrantRoleAt, coverageHasInviteAt };
}

export async function listInvitationsForCurrentSession(tenantId) {
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const authority = await invitationAuthority(session, tenantId, 'identity.invites.create');
  if (!authority) return { status: 'forbidden' };
  const coverage = await actorScopeCoverage(session, tenantId, authority);
  if (!coverage) return { status: 'unavailable' };
  const scopeIds = [...coverage.coveredIds];
  const { data, error } = await session.admin.from('kedu_identity_invitations')
    .select('id,invitee_email,status,expires_at,created_at,scope_id,role_id')
    .eq('tenant_id', tenantId).in('scope_id', scopeIds).order('created_at', { ascending: false }).limit(100);
  if (error) return { status: 'unavailable' };
  // Resolve role/scope display names for every listed invitation, not
  // only grantable roles, so tenant invites never render a blank role.
  const invitations = data ?? [];
  const roleIds = [...new Set(invitations.map((i) => i.role_id).filter(Boolean))];
  const [{ data: roles }, { data: scopes }] = await Promise.all([
    roleIds.length ? session.admin.from('kedu_identity_roles').select('id,role_key,display_name').eq('tenant_id', tenantId).in('id', roleIds) : Promise.resolve({ data: [] }),
    session.admin.from('kedu_identity_scopes').select('id,display_name').eq('tenant_id', tenantId).in('id', scopeIds),
  ]);
  const roleById = new Map((roles ?? []).map((r) => [r.id, r]));
  const scopeById = new Map((scopes ?? []).map((s) => [s.id, s]));
  return {
    status: 'ok',
    invitations: invitations.map((invite) => ({
      ...invite,
      role_key: roleById.get(invite.role_id)?.role_key ?? null,
      role_label: roleById.get(invite.role_id)?.display_name ?? null,
      scope_label: scopeById.get(invite.scope_id)?.display_name ?? null,
    })),
  };
}

export async function getInvitationOptionsForCurrentSession(tenantId) {
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const authority = await invitationAuthority(session, tenantId, 'identity.invites.create');
  if (!authority) return { status: 'forbidden' };
  const coverage = await actorScopeCoverage(session, tenantId, authority);
  if (!coverage) return { status: 'unavailable' };
  const { data: roles, error: roleError } = await session.admin.from('kedu_identity_roles').select('id,role_key,display_name').eq('tenant_id', tenantId).eq('status', 'active').order('display_name').limit(100);
  if (roleError) return { status: 'unavailable' };
  const eligibleRoles = [];
  for (const role of roles ?? []) {
    const { data: targetPerms, error: targetError } = await session.admin.from('kedu_identity_role_permissions').select('permission_key').eq('tenant_id', tenantId).eq('role_id', role.id);
    if (targetError) return { status: 'unavailable' };
    const keys = (targetPerms ?? []).map((p) => p.permission_key);
    if (coverage.scopes.some((scope) => coverage.canGrantRoleAt(role.role_key, keys, scope.id))) eligibleRoles.push(role);
  }
  const scopes = coverage.scopes
    .map((s) => ({ id: s.id, scope_type: s.scope_type, display_name: s.display_name }))
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
  return { status: 'ok', roles: eligibleRoles, scopes };
}

export async function createInvitationForCurrentSession({ tenantId, email, roleId, scopeId, origin }) {
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const authority = await invitationAuthority(session, tenantId, 'identity.invites.create');
  if (!authority) return { status: 'forbidden' };
  const coverage = await actorScopeCoverage(session, tenantId, authority);
  if (!coverage) return { status: 'unavailable' };
  if (!coverage.coveredIds.has(scopeId)) return { status: 'forbidden' };
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 320) return { status: 'invalid' };
  const { data: role, error: roleError } = await session.admin.from('kedu_identity_roles').select('id,role_key,status').eq('tenant_id', tenantId).eq('id', roleId).maybeSingle();
  if (roleError || role?.status !== 'active') return { status: 'invalid' };
  const { data: targetPerms, error: targetError } = await session.admin.from('kedu_identity_role_permissions').select('permission_key').eq('tenant_id', tenantId).eq('role_id', roleId);
  if (targetError) return { status: 'unavailable' };
  if (!coverage.canGrantRoleAt(role.role_key, (targetPerms ?? []).map((p) => p.permission_key), scopeId)) return { status: 'forbidden' };
  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const { data: invitationId, error } = await session.admin.rpc('kedu_identity_create_invitation', {
    p_tenant_id: tenantId, p_email: normalizedEmail, p_token_hash: tokenHash, p_role_id: roleId,
    p_scope_id: scopeId, p_inviter_id: authority.principalId, p_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  });
  if (error || !invitationId) return { status: error?.code === '23505' ? 'duplicate' : 'unavailable' };
  const safeOrigin = new URL(origin).origin;
  const link = `${safeOrigin}/OS/identity/accept?token=${token}`;
  const delivery = await sendInvitationEmail({ to: normalizedEmail, link });
  return { status: 'created', invitation: { id: invitationId, email: normalizedEmail, roleId, roleKey: role.role_key, scopeId, expiresInDays: 7, link, emailDelivered: delivery.delivered } };
}

/**
 * Create a complete identity directly (no invitation step): a Supabase
 * Auth account is created for the person, then the atomic RPC creates
 * the principal, provider link, active membership and role assignment.
 * The admin sets a temporary password which the person must change on
 * first sign-in (enforced via user metadata checked in the identity
 * page flow) and completes authenticator enrollment before access is
 * granted. A Supabase confirmation email is sent so the address is
 * verified before sign-in. Requires the same verified admin session
 * and grant checks as invitation creation.
 */
export async function createIdentityForCurrentSession({ tenantId, email, displayName, password, roleId, secondRoleId, scopeId, reason, origin }) {
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const authority = await invitationAuthority(session, tenantId, 'identity.invites.create');
  if (!authority) return { status: 'forbidden' };
  const coverage = await actorScopeCoverage(session, tenantId, authority);
  if (!coverage) return { status: 'unavailable' };
  if (!coverage.coveredIds.has(scopeId)) return { status: 'forbidden' };
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanName = typeof displayName === 'string' ? displayName.trim() : '';
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 320) return { status: 'invalid' };
  if (!cleanName || cleanName.length > 160) return { status: 'invalid' };
  if (typeof password !== 'string' || password.length < 12 || password.length > 256) return { status: 'invalid' };
  if (cleanReason.length < 5 || cleanReason.length > 1000) return { status: 'invalid' };
  const cleanSecondRoleId = typeof secondRoleId === 'string' && secondRoleId ? secondRoleId : null;
  if (cleanSecondRoleId && cleanSecondRoleId === roleId) return { status: 'invalid' };
  const { data: role, error: roleError } = await session.admin.from('kedu_identity_roles').select('id,role_key,display_name,status').eq('tenant_id', tenantId).eq('id', roleId).maybeSingle();
  if (roleError || role?.status !== 'active') return { status: 'invalid' };
  const { data: targetPerms, error: targetError } = await session.admin.from('kedu_identity_role_permissions').select('permission_key').eq('tenant_id', tenantId).eq('role_id', roleId);
  if (targetError) return { status: 'unavailable' };
  if (!coverage.canGrantRoleAt(role.role_key, (targetPerms ?? []).map((p) => p.permission_key), scopeId)) return { status: 'forbidden' };
  // Optional second role at the SAME scope (e.g. Tenant + Finance so one
  // identity can use both the tenant and staff portals). The actor must
  // be permitted to grant this role at the scope too.
  let secondRole = null;
  if (cleanSecondRoleId) {
    const { data: second, error: secondError } = await session.admin.from('kedu_identity_roles').select('id,role_key,display_name,status').eq('tenant_id', tenantId).eq('id', cleanSecondRoleId).maybeSingle();
    if (secondError || second?.status !== 'active') return { status: 'invalid' };
    const { data: secondPerms, error: secondPermError } = await session.admin.from('kedu_identity_role_permissions').select('permission_key').eq('tenant_id', tenantId).eq('role_id', cleanSecondRoleId);
    if (secondPermError) return { status: 'unavailable' };
    if (!coverage.canGrantRoleAt(second.role_key, (secondPerms ?? []).map((p) => p.permission_key), scopeId)) return { status: 'forbidden' };
    secondRole = second;
  }
  const { data: existing } = await session.admin.from('kedu_identity_principals').select('id').ilike('primary_email', normalizedEmail).maybeSingle();
  if (existing) return { status: 'duplicate' };

  const safeOrigin = new URL(origin).origin;
  const { data: createdUser, error: authError } = await session.admin.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: false,
    user_metadata: { full_name: cleanName, kedu_password_change_required: true },
  });
  if (authError || !createdUser?.user) return { status: authError?.code === 'email_exists' ? 'duplicate' : 'unavailable' };
  const authUserId = createdUser.user.id;

  const { data: result, error: rpcError } = await session.admin.rpc('kedu_identity_admin_create_identity', {
    p_tenant_id: tenantId,
    p_actor_principal_id: authority.principalId,
    p_auth_user_id: authUserId,
    p_email: normalizedEmail,
    p_display_name: cleanName,
    p_issuer: `${session.config.url}/auth/v1`,
    p_provider_key: 'supabase_auth',
    p_role_id: roleId,
    p_scope_id: scopeId,
    p_reason: cleanReason,
    p_second_role_id: cleanSecondRoleId,
  });
  if (rpcError || !result) {
    // Roll back the orphaned auth account so the email stays reusable.
    await session.admin.auth.admin.deleteUser(authUserId).catch(() => {});
    return { status: rpcError?.code === '23505' ? 'duplicate' : 'unavailable' };
  }

  // Email the standard confirmation link for the new account (the
  // account already exists, so generateLink type 'signup' is used only
  // to (re)send confirmation; 'invite' would create a duplicate user).
  let confirmationSent = false;
  try {
    const { error: linkError } = await session.admin.auth.admin.generateLink({
      type: 'signup',
      email: normalizedEmail,
      options: { redirectTo: `${safeOrigin}/OS/identity/auth/callback` },
    });
    confirmationSent = !linkError;
  } catch { confirmationSent = false; }

  return {
    status: 'created',
    identity: {
      principalId: result.principal_id,
      membershipId: result.membership_id,
      email: normalizedEmail,
      displayName: cleanName,
      roleKey: role.role_key,
      roleLabel: role.display_name,
      secondRoleKey: secondRole?.role_key ?? null,
      secondRoleLabel: secondRole?.display_name ?? null,
      scopeId,
      confirmationSent,
      passwordChangeRequired: true,
    },
  };
}

export async function revokeInvitationForCurrentSession({ tenantId, invitationId }) {
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const authority = await invitationAuthority(session, tenantId, 'identity.invites.revoke');
  if (!authority) return { status: 'forbidden' };
  const coverage = await actorScopeCoverage(session, tenantId, authority);
  if (!coverage) return { status: 'unavailable' };
  const { data: invite, error: lookupError } = await session.admin.from('kedu_identity_invitations').select('scope_id').eq('tenant_id', tenantId).eq('id', invitationId).maybeSingle();
  if (lookupError || !invite || !coverage.coveredIds.has(invite.scope_id)) return { status: 'forbidden' };
  const { data, error } = await session.admin.rpc('kedu_identity_revoke_invitation', { p_invitation_id: invitationId, p_tenant_id: tenantId, p_actor_id: authority.principalId });
  return error ? { status: 'unavailable' } : { status: data ? 'revoked' : 'not_pending' };
}

export async function resendInvitationForCurrentSession({ tenantId, invitationId, origin }) {
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const authority = await invitationAuthority(session, tenantId, 'identity.invites.create');
  if (!authority) return { status: 'forbidden' };
  const coverage = await actorScopeCoverage(session, tenantId, authority);
  if (!coverage) return { status: 'unavailable' };
  const { data: invite, error: lookupError } = await session.admin.from('kedu_identity_invitations')
    .select('id,invitee_email,status,scope_id,expires_at').eq('tenant_id', tenantId).eq('id', invitationId).maybeSingle();
  if (lookupError || !invite || invite.status !== 'pending' || !coverage.coveredIds.has(invite.scope_id)) return { status: 'not_pending' };
  // Rotate the token: the previously issued link (which may never have
  // reached the invitee) stops working and a fresh 7-day link is emailed.
  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const { error } = await session.admin.from('kedu_identity_invitations')
    .update({ token_hash: tokenHash, expires_at: new Date(Date.now() + 7 * 86400000).toISOString() })
    .eq('tenant_id', tenantId).eq('id', invitationId).eq('status', 'pending');
  if (error) return { status: 'unavailable' };
  const safeOrigin = new URL(origin).origin;
  const link = `${safeOrigin}/OS/identity/accept?token=${token}`;
  const delivery = await sendInvitationEmail({ to: invite.invitee_email, link });
  return { status: 'resent', email: invite.invitee_email, link, emailDelivered: delivery.delivered };
}

export async function acceptInvitationFromCurrentSession(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return { status: 'invalid' };
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const { data, error } = await session.admin.rpc('kedu_identity_accept_invitation', {
    p_token_hash: tokenHash, p_auth_user_id: session.user.id, p_email: session.user.email,
    p_issuer: `${session.config.url}/auth/v1`, p_display_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email,
  });
  return error ? { status: error.code === '42501' ? 'invalid' : 'unavailable' } : { status: data?.status === 'accepted' ? 'accepted' : 'invalid' };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function withinWindow(start, end, now = Date.now()) {
  const from = start ? Date.parse(start) : null;
  const until = end ? Date.parse(end) : null;
  return (from === null || (Number.isFinite(from) && from <= now))
    && (until === null || (Number.isFinite(until) && until > now));
}

async function scopedDirectoryAuthority(session, tenantId, permission) {
  const authority = await invitationAuthority(session, tenantId, permission);
  if (!authority) return null;
  const coverage = await actorScopeCoverage(session, tenantId, authority);
  return coverage ? { authority, coverage } : null;
}

async function principalVisibleInCoverage(session, tenantId, principalId, coverage) {
  const { data: memberships, error: membershipError } = await session.admin
    .from('kedu_identity_memberships')
    .select('id,status,valid_from,valid_until')
    .eq('tenant_id', tenantId).eq('principal_id', principalId).eq('status', 'active').limit(20);
  if (membershipError || !memberships?.length) return null;
  const eligibleMemberships = memberships.filter((m) => withinWindow(m.valid_from, m.valid_until));
  if (!eligibleMemberships.length) return null;
  const { data: assignments, error: assignmentError } = await session.admin
    .from('kedu_identity_role_assignments')
    .select('membership_id,scope_id,effective_from,effective_until,status')
    .eq('tenant_id', tenantId).in('membership_id', eligibleMemberships.map((m) => m.id)).eq('status', 'active').limit(250);
  if (assignmentError) return null;
  const assignment = (assignments ?? []).find((a) => coverage.coveredIds.has(a.scope_id)
    && withinWindow(a.effective_from, a.effective_until));
  return assignment ? { membership: eligibleMemberships.find((m) => m.id === assignment.membership_id), scopeId: assignment.scope_id } : null;
}

export async function getIdentityDirectoryForCurrentSession(tenantId) {
  if (typeof tenantId !== 'string' || !UUID_PATTERN.test(tenantId)) return { status: 'invalid' };
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const readAccess = await scopedDirectoryAuthority(session, tenantId, 'identity.members.read');
  if (!readAccess) return { status: 'forbidden' };
  const [manageAccess, emailAccess, resetAccess] = await Promise.all([
    scopedDirectoryAuthority(session, tenantId, 'identity.members.manage'),
    scopedDirectoryAuthority(session, tenantId, 'identity.members.email.manage'),
    scopedDirectoryAuthority(session, tenantId, 'identity.credentials.reset'),
  ]);
  const coveredScopeIds = [...readAccess.coverage.coveredIds];
  if (!coveredScopeIds.length) return { status: 'forbidden' };

  const { data: memberships, error: membershipError } = await session.admin
    .from('kedu_identity_memberships')
    .select('id,principal_id,status,valid_from,valid_until')
    .eq('tenant_id', tenantId).limit(500);
  if (membershipError) return { status: 'unavailable' };
  const membershipIds = (memberships ?? []).map((m) => m.id);
  if (!membershipIds.length) return { status: 'ok', members: [], permissions: { edit: Boolean(manageAccess), changeEmail: Boolean(emailAccess), resetPassword: Boolean(resetAccess) } };

  const now = Date.now();
  const { data: assignments, error: assignmentError } = await session.admin
    .from('kedu_identity_role_assignments')
    .select('membership_id,role_id,scope_id,status,effective_from,effective_until')
    .eq('tenant_id', tenantId).in('membership_id', membershipIds).eq('status', 'active').limit(2000);
  if (assignmentError) return { status: 'unavailable' };
  const membershipById = new Map((memberships ?? []).map((m) => [m.id, m]));
  const visibleAssignments = (assignments ?? []).filter((a) => readAccess.coverage.coveredIds.has(a.scope_id)
    && withinWindow(a.effective_from, a.effective_until, now)
    && withinWindow(membershipById.get(a.membership_id)?.valid_from, membershipById.get(a.membership_id)?.valid_until, now));
  const visibleMembershipIds = new Set(visibleAssignments.map((a) => a.membership_id));
  const visibleMemberships = (memberships ?? []).filter((m) => visibleMembershipIds.has(m.id));
  const principalIds = [...new Set(visibleMemberships.map((m) => m.principal_id))];
  if (!principalIds.length) return { status: 'ok', members: [], permissions: { edit: Boolean(manageAccess), changeEmail: Boolean(emailAccess), resetPassword: Boolean(resetAccess) } };

  const [{ data: principals, error: principalError }, { data: providers, error: providerError }, { data: roleRows, error: roleError }, { data: scopes, error: scopeError }] = await Promise.all([
    session.admin.from('kedu_identity_principals').select('id,display_name,primary_email,status,email_verified_at').in('id', principalIds).limit(500),
    session.admin.from('kedu_identity_provider_identities').select('principal_id,issuer,subject').eq('issuer', `${session.config.url}/auth/v1`).in('principal_id', principalIds).limit(500),
    session.admin.from('kedu_identity_roles').select('id,role_key,display_name').eq('tenant_id', tenantId).in('id', [...new Set(visibleAssignments.map((a) => a.role_id))]).limit(500),
    session.admin.from('kedu_identity_scopes').select('id,display_name').eq('tenant_id', tenantId).in('id', coveredScopeIds).limit(500),
  ]);
  if (principalError || providerError || roleError || scopeError) return { status: 'unavailable' };
  const principalById = new Map((principals ?? []).map((p) => [p.id, p]));
  const providerByPrincipal = new Map((providers ?? []).map((p) => [p.principal_id, p]));
  const roleById = new Map((roleRows ?? []).map((r) => [r.id, r]));
  const scopeById = new Map((scopes ?? []).map((s) => [s.id, s.display_name]));
  const members = await Promise.all(principalIds.map(async (principalId) => {
    const principal = principalById.get(principalId);
    if (!principal) return null;
    const memberRows = visibleMemberships.filter((m) => m.principal_id === principalId);
    const memberAssignments = visibleAssignments.filter((a) => memberRows.some((m) => m.id === a.membership_id));
    const provider = providerByPrincipal.get(principalId);
    let authEmail = null;
    let emailConfirmed = false;
    if (provider) {
      const { data: authData, error } = await session.admin.auth.admin.getUserById(provider.subject);
      if (!error && authData?.user) {
        authEmail = typeof authData.user.email === 'string' ? authData.user.email : null;
        emailConfirmed = Boolean(authData.user.email_confirmed_at);
      }
    }
    const uniqueRoles = [...new Set(memberAssignments.map((a) => a.role_id))].map((id) => roleById.get(id)).filter(Boolean);
    const uniqueScopes = [...new Set(memberAssignments.map((a) => a.scope_id))].map((id) => scopeById.get(id)).filter(Boolean);
    return {
      principalId,
      displayName: principal.display_name,
      email: principal.primary_email,
      status: principal.status,
      emailConfirmed,
      authEmail,
      roles: uniqueRoles.map((r) => ({ key: r.role_key, label: r.display_name })),
      scopes: uniqueScopes,
      permissions: {
        edit: Boolean(manageAccess && memberAssignments.some((a) => manageAccess.coverage.coveredIds.has(a.scope_id))),
        changeEmail: Boolean(emailAccess && memberAssignments.some((a) => emailAccess.coverage.coveredIds.has(a.scope_id))),
        resetPassword: Boolean(resetAccess && memberAssignments.some((a) => resetAccess.coverage.coveredIds.has(a.scope_id))),
      },
    };
  }));
  return {
    status: 'ok',
    members: members.filter(Boolean).sort((a, b) => a.displayName.localeCompare(b.displayName)),
    permissions: { edit: Boolean(manageAccess), changeEmail: Boolean(emailAccess), resetPassword: Boolean(resetAccess) },
    truncated: principalIds.length >= 500,
  };
}

async function directoryTargetContext(session, tenantId, principalId, permission) {
  const scoped = await scopedDirectoryAuthority(session, tenantId, permission);
  if (!scoped) return { status: 'forbidden' };
  const target = await principalVisibleInCoverage(session, tenantId, principalId, scoped.coverage);
  return target ? { status: 'ok', actorId: scoped.authority.principalId, scopeId: target.scopeId } : { status: 'forbidden' };
}

async function providerForPrincipal(session, principalId) {
  const { data, error } = await session.admin.from('kedu_identity_provider_identities')
    .select('subject').eq('principal_id', principalId).eq('issuer', `${session.config.url}/auth/v1`).maybeSingle();
  return error || !data?.subject ? null : data;
}

async function recordDirectoryAction(session, { tenantId, principalId, actorId, eventKey, outcome }) {
  const { error } = await session.admin.rpc('kedu_identity_admin_record_action', {
    p_tenant_id: tenantId,
    p_principal_id: principalId,
    p_actor_id: actorId,
    p_event_key: eventKey,
    p_outcome: outcome,
  });
  return !error;
}

function trustedIdentityOrigin(value) {
  try {
    const requestOrigin = new URL(value);
    const configuredOrigin = new URL(process.env.KEDU_IDENTITY_APP_ORIGIN || 'https://keduholdings.vercel.app');
    if (configuredOrigin.protocol !== 'https:' && configuredOrigin.hostname !== 'localhost') return null;
    if (requestOrigin.origin === configuredOrigin.origin) return configuredOrigin.origin;
    if (requestOrigin.protocol === 'http:' && requestOrigin.hostname === 'localhost') return requestOrigin.origin;
    return null;
  } catch {
    return null;
  }
}

function actionLinkFrom(data, redirectTo) {
  let origin;
  try { origin = new URL(redirectTo).origin; } catch { return null; }
  return buildIdentityAuthCallbackLink({
    origin,
    tokenHash: data?.properties?.hashed_token,
    verificationType: data?.properties?.verification_type,
  });
}

async function createAndDeliverLink(session, { tenantId, principalId, actorId, user, type, newEmail, redirectTo, action, eventKey }) {
  const params = type === 'email_change_new'
    ? { type, email: user.email, newEmail, options: { redirectTo } }
    : { type, email: user.email, options: { redirectTo } };
  const { data, error } = await session.admin.auth.admin.generateLink(params);
  if (error) {
    await recordDirectoryAction(session, { tenantId, principalId, actorId, eventKey, outcome: 'generation_failed' });
    return { status: error.code === 'email_exists' ? 'duplicate' : 'unavailable' };
  }
  const link = actionLinkFrom(data, redirectTo);
  if (!link) {
    await recordDirectoryAction(session, { tenantId, principalId, actorId, eventKey, outcome: 'generation_failed' });
    return { status: 'unavailable' };
  }
  if (!await recordDirectoryAction(session, { tenantId, principalId, actorId, eventKey, outcome: 'link_generated' })) return { status: 'unavailable' };
  const delivery = await sendIdentityActionEmail({ to: newEmail || user.email, link, action });
  const outcome = delivery.delivered ? 'email_sent' : 'email_unavailable';
  await recordDirectoryAction(session, { tenantId, principalId, actorId, eventKey, outcome });
  return {
    status: 'link_created',
    destination: newEmail || user.email,
    emailDelivered: delivery.delivered,
    actionLink: delivery.delivered ? null : link,
  };
}

export async function updateIdentityProfileForCurrentSession({ tenantId, principalId, displayName }) {
  if (!UUID_PATTERN.test(tenantId || '') || !UUID_PATTERN.test(principalId || '')) return { status: 'invalid' };
  const name = typeof displayName === 'string' ? displayName.trim() : '';
  if (!name || name.length > 160) return { status: 'invalid' };
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const target = await directoryTargetContext(session, tenantId, principalId, 'identity.members.manage');
  if (target.status !== 'ok') return target;
  const { error } = await session.admin.rpc('kedu_identity_admin_update_principal', {
    p_tenant_id: tenantId, p_principal_id: principalId, p_actor_id: target.actorId, p_display_name: name,
  });
  return error ? { status: error.code === '42501' ? 'forbidden' : 'unavailable' } : { status: 'updated' };
}

export async function requestIdentityEmailChangeForCurrentSession({ tenantId, principalId, email, origin }) {
  if (!UUID_PATTERN.test(tenantId || '') || !UUID_PATTERN.test(principalId || '')) return { status: 'invalid' };
  const newEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) || newEmail.length > 320) return { status: 'invalid' };
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const target = await directoryTargetContext(session, tenantId, principalId, 'identity.members.email.manage');
  if (target.status !== 'ok') return target;
  const provider = await providerForPrincipal(session, principalId);
  if (!provider) return { status: 'unavailable' };
  const { data: userData, error: userError } = await session.admin.auth.admin.getUserById(provider.subject);
  const user = userData?.user;
  if (userError || !user?.email) return { status: 'unavailable' };
  const safeOrigin = trustedIdentityOrigin(origin);
  if (!safeOrigin) return { status: 'invalid' };
  if (user.email.toLowerCase() === newEmail) {
    if (user.email_confirmed_at) return { status: 'unchanged', destination: newEmail };
    return createAndDeliverLink(session, {
      tenantId, principalId, actorId: target.actorId, user, type: 'signup',
      redirectTo: `${safeOrigin}/OS/identity/auth/callback`, action: 'email_verification',
      eventKey: 'identity.member.email_verification_resent',
    });
  }
  return createAndDeliverLink(session, {
    tenantId, principalId, actorId: target.actorId, user, type: 'email_change_new', newEmail,
    redirectTo: `${safeOrigin}/OS/identity/auth/callback`, action: 'email_change',
    eventKey: 'identity.member.email_change_requested',
  });
}

export async function resendIdentityEmailVerificationForCurrentSession({ tenantId, principalId, origin }) {
  if (!UUID_PATTERN.test(tenantId || '') || !UUID_PATTERN.test(principalId || '')) return { status: 'invalid' };
  const safeOrigin = trustedIdentityOrigin(origin);
  if (!safeOrigin) return { status: 'invalid' };
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const target = await directoryTargetContext(session, tenantId, principalId, 'identity.members.email.manage');
  if (target.status !== 'ok') return target;
  const provider = await providerForPrincipal(session, principalId);
  if (!provider) return { status: 'unavailable' };
  const { data, error } = await session.admin.auth.admin.getUserById(provider.subject);
  if (error || !data?.user?.email) return { status: 'unavailable' };
  if (data.user.email_confirmed_at) return { status: 'already_verified', destination: data.user.email };
  return createAndDeliverLink(session, {
    tenantId, principalId, actorId: target.actorId, user: data.user, type: 'signup',
    redirectTo: `${safeOrigin}/OS/identity/auth/callback`, action: 'email_verification',
    eventKey: 'identity.member.email_verification_resent',
  });
}

export async function requestIdentityPasswordResetForCurrentSession({ tenantId, principalId, origin }) {
  if (!UUID_PATTERN.test(tenantId || '') || !UUID_PATTERN.test(principalId || '')) return { status: 'invalid' };
  const safeOrigin = trustedIdentityOrigin(origin);
  if (!safeOrigin) return { status: 'invalid' };
  const session = await currentVerifiedSession();
  if (session.status !== 'ok') return { status: session.status };
  const target = await directoryTargetContext(session, tenantId, principalId, 'identity.credentials.reset');
  if (target.status !== 'ok') return target;
  const provider = await providerForPrincipal(session, principalId);
  if (!provider) return { status: 'unavailable' };
  const { data, error } = await session.admin.auth.admin.getUserById(provider.subject);
  if (error || !data?.user?.email) return { status: 'unavailable' };
  return createAndDeliverLink(session, {
    tenantId, principalId, actorId: target.actorId, user: data.user, type: 'recovery',
    redirectTo: `${safeOrigin}/OS/identity/auth/callback?mode=recovery`, action: 'password_reset',
    eventKey: 'identity.credentials.reset_link_requested',
  });
}

/** Sync the profile email only after Supabase Auth confirms the linked subject. */
export async function syncVerifiedIdentityEmail(authUser) {
  if (!authUser?.id || !authUser?.email || !authUser?.email_confirmed_at) return false;
  const config = identityConfig();
  const admin = identityAdminClient(config);
  if (!admin) return false;
  const issuer = `${config.url}/auth/v1`;
  const { data: linked, error: linkError } = await admin.from('kedu_identity_provider_identities')
    .select('principal_id').eq('issuer', issuer).eq('subject', authUser.id).maybeSingle();
  if (linkError || !linked) return false;
  const normalizedEmail = authUser.email.trim().toLowerCase();
  const { data, error } = await admin.rpc('kedu_identity_sync_verified_email', {
    p_principal_id: linked.principal_id,
    p_email: normalizedEmail,
    p_verified_at: authUser.email_confirmed_at,
  });
  return !error && data === true;
}
