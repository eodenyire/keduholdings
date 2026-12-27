import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

const IDENTITY_TENANT = 'kedu-holdings';
const APP_SCOPE = 'kedu-apartments';
const LIMIT = 50;

function identityConfig() {
  const url = process.env.NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.KEDU_IDENTITY_SUPABASE_SECRET_KEY;
  if (!url || !key || !secret) return null;
  return { url, key, secret };
}

export async function getTenantPortalContext() {
  const cfg = identityConfig();
  if (!cfg || !databaseReady()) return { status: 'unavailable' };
  const jar = await cookies();
  const auth = createServerClient(cfg.url, cfg.key, { cookies: { getAll: () => jar.getAll(), setAll(values) { try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {} } } });
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user) return { status: 'unauthenticated' };
  if (!user.email || !user.email_confirmed_at) return { status: 'forbidden' };
  const [{ data: aal }, { data: factors }] = await Promise.all([auth.auth.mfa.getAuthenticatorAssuranceLevel(), auth.auth.mfa.listFactors()]);
  const verified = [...(factors?.totp || []), ...(factors?.phone || [])].some((factor) => factor.status === 'verified');
  if (!verified || aal?.currentLevel !== 'aal2') return { status: 'mfa_required' };
  const admin = createClient(cfg.url, cfg.secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const issuer = `${new URL(cfg.url).origin}/auth/v1`;
  const { data: provider, error: providerError } = await admin.from('kedu_identity_provider_identities').select('principal_id').eq('issuer', issuer).eq('subject', user.id).maybeSingle();
  if (providerError || !provider) return { status: providerError ? 'unavailable' : 'forbidden' };
  const [{ data: principal }, { data: tenant }] = await Promise.all([
    admin.from('kedu_identity_principals').select('id,display_name,primary_email,status').eq('id', provider.principal_id).maybeSingle(),
    admin.from('kedu_identity_tenants').select('id,slug,status').eq('slug', IDENTITY_TENANT).maybeSingle(),
  ]);
  if (!principal || principal.status !== 'active' || !tenant || tenant.status !== 'active') return { status: 'forbidden' };
  const { data: membership } = await admin.from('kedu_identity_memberships').select('id,status,valid_from,valid_until').eq('tenant_id', tenant.id).eq('principal_id', principal.id).eq('status', 'active').maybeSingle();
  const now = Date.now();
  if (!membership || (membership.valid_from && Date.parse(membership.valid_from) > now) || (membership.valid_until && Date.parse(membership.valid_until) <= now)) return { status: 'forbidden' };
  const { data: appScope } = await admin.from('kedu_identity_scopes').select('id').eq('tenant_id', tenant.id).eq('scope_key', APP_SCOPE).eq('status', 'active').maybeSingle();
  if (!appScope) return { status: 'setup_required' };
  const { data: assignments, error: assignmentError } = await admin.from('kedu_identity_role_assignments').select('role_id,scope_id,status,effective_from,effective_until').eq('tenant_id', tenant.id).eq('membership_id', membership.id).eq('status', 'active');
  if (assignmentError) return { status: 'unavailable' };
  const roleIds = [...new Set((assignments || []).map((a) => a.role_id))];
  const [{ data: roles }, { data: grants }] = await Promise.all([
    admin.from('kedu_identity_roles').select('id,role_key,display_name,status').eq('tenant_id', tenant.id).in('id', roleIds),
    roleIds.length ? admin.from('kedu_identity_role_permissions').select('role_id,permission_key').eq('tenant_id', tenant.id).in('role_id', roleIds) : Promise.resolve({ data: [] }),
  ]);
  const tenantRole = (roles || []).find((r) => r.role_key === 'apartments_tenant' && r.status === 'active');
  // The tenant assignment must sit inside the Kedu Apartments scope
  // tree (the business unit or one of its sites), matching how staff
  // assignments are resolved. A tenant role granted only at the
  // tenant-root scope does not open the Apartments tenant portal.
  const { data: scopes } = await admin.from('kedu_identity_scopes').select('id,parent_scope_id,status').eq('tenant_id', tenant.id);
  const scopeById = new Map((scopes || []).map((s) => [s.id, s]));
  const inApartmentsTree = (scopeId) => {
    const seen = new Set();
    let current = scopeById.get(scopeId);
    while (current && !seen.has(current.id)) {
      if (current.id === appScope.id) return current.status === 'active';
      seen.add(current.id);
      current = current.parent_scope_id ? scopeById.get(current.parent_scope_id) : null;
    }
    return false;
  };
  const hasTenantRole = tenantRole && (assignments || []).some((a) => a.role_id === tenantRole.id && inApartmentsTree(a.scope_id) && (!a.effective_from || Date.parse(a.effective_from) <= now) && (!a.effective_until || Date.parse(a.effective_until) > now));
  if (!hasTenantRole) return { status: 'forbidden' };
  const permissions = new Set((grants || []).filter((g) => g.role_id === tenantRole.id).map((g) => g.permission_key));
  return { status: 'ok', admin, db: getServiceClient(), principal: { id: principal.id, displayName: principal.display_name, email: principal.primary_email }, tenantId: tenant.id, appScopeId: appScope.id, permissions };
}

function page(value) { const n = Number.parseInt(value, 10) || 1; return Math.max(1, Math.min(1000, n)); }
function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }

export async function getTenantPortalData({ page: pageValue = 1 } = {}) {
  const ctx = await getTenantPortalContext();
  if (ctx.status !== 'ok') return ctx;
  const current = page(pageValue); const from = (current - 1) * LIMIT;
  const [profile, leases, notices, requests] = await Promise.all([
    ctx.db.from('kedu_apartments_tenant_profiles').select('id,full_name,phone,status').eq('identity_principal_id', ctx.principal.id).maybeSingle(),
    ctx.db.from('kedu_apartments_leases').select('id,property_id,inventory_id,unit_label,lease_start,lease_end,monthly_rent_ksh,balance_ksh,status').eq('tenant_principal_id', ctx.principal.id).eq('status', 'active').order('lease_start', { ascending: false }).range(0, LIMIT - 1),
    ctx.db.from('kedu_apartments_notices').select('id,property_id,title,body,published_at,expires_at').order('published_at', { ascending: false }).range(from, from + LIMIT - 1),
    ctx.db.from('kedu_apartments_maintenance_requests').select('id,lease_id,property_id,title,description,priority,status,staff_note,created_at,updated_at').eq('tenant_principal_id', ctx.principal.id).order('created_at', { ascending: false }).range(from, from + LIMIT - 1),
  ]);
  if (profile.error || leases.error || notices.error || requests.error) return { status: 'unavailable' };
  const propertyIds = [...new Set((leases.data || []).concat(notices.data || [], requests.data || []).map((r) => r.property_id).filter(Boolean))];
  const properties = propertyIds.length ? await ctx.db.from('kedu_apartments_properties').select('id,property_name,directions,shared_amenities').in('id', propertyIds).limit(100) : { data: [], error: null };
  if (properties.error) return { status: 'unavailable' };
  const now = Date.now();
  const noticesData = (notices.data || []).filter((notice) => !notice.expires_at || Date.parse(notice.expires_at) > now);
  return { status: 'ok', principal: ctx.principal, profile: profile.data, leases: leases.data || [], notices: noticesData, maintenanceRequests: requests.data || [], properties: properties.data || [] };
}

export async function createTenantMaintenanceRequest({ title, description, priority = 'normal', leaseId }) {
  const ctx = await getTenantPortalContext();
  if (ctx.status !== 'ok') return ctx;
  if (!ctx.permissions.has('apartments.tenant.maintenance')) return { status: 'forbidden' };
  const cleanTitle = clean(title, 160); const cleanDescription = clean(description, 3000);
  if (cleanTitle.length < 3 || cleanDescription.length < 1 || !['low', 'normal', 'high', 'urgent'].includes(priority)) return { status: 'invalid' };
  let leaseQuery = ctx.db.from('kedu_apartments_leases').select('id,property_id').eq('tenant_principal_id', ctx.principal.id).eq('status', 'active').limit(1);
  if (leaseId) leaseQuery = leaseQuery.eq('id', leaseId);
  const { data: lease, error: leaseError } = await leaseQuery.maybeSingle();
  if (leaseError) return { status: 'unavailable' };
  if (!lease) return { status: 'forbidden' };
  const { data, error } = await ctx.db.from('kedu_apartments_maintenance_requests').insert({ tenant_principal_id: ctx.principal.id, lease_id: lease.id, property_id: lease.property_id, title: cleanTitle, description: cleanDescription, priority }).select('id').single();
  if (error) return { status: 'unavailable' };
  return { status: 'created', id: data.id };
}
