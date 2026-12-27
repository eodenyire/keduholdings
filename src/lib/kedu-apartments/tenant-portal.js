import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';
import { isScopePathWithinApp, resolveTenantPropertyScope } from './tenant-scope.mjs';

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

function assignmentIsEffective(assignment, now) {
  if (assignment.status !== 'active') return false;
  if (assignment.effective_from) {
    const startsAt = Date.parse(assignment.effective_from);
    if (!Number.isFinite(startsAt) || startsAt > now) return false;
  }
  if (assignment.effective_until) {
    const endsAt = Date.parse(assignment.effective_until);
    if (!Number.isFinite(endsAt) || endsAt <= now) return false;
  }
  return true;
}

export async function getTenantPortalContext() {
  try {
    const cfg = identityConfig();
    if (!cfg || !databaseReady()) return { status: 'unavailable' };
    const jar = await cookies();
    const auth = createServerClient(cfg.url, cfg.key, {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
        },
      },
    });
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return { status: 'unauthenticated' };
    if (!user.email || !user.email_confirmed_at) return { status: 'forbidden' };

    const [aalResult, factorsResult] = await Promise.all([
      auth.auth.mfa.getAuthenticatorAssuranceLevel(),
      auth.auth.mfa.listFactors(),
    ]);
    if (aalResult.error || factorsResult.error) return { status: 'unavailable' };
    const verified = [...(factorsResult.data?.totp || []), ...(factorsResult.data?.phone || [])]
      .some((factor) => factor.status === 'verified');
    if (!verified || aalResult.data?.currentLevel !== 'aal2') return { status: 'mfa_required' };

    const admin = createClient(cfg.url, cfg.secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
    const issuer = `${new URL(cfg.url).origin}/auth/v1`;
    const { data: provider, error: providerError } = await admin.from('kedu_identity_provider_identities')
      .select('principal_id').eq('issuer', issuer).eq('subject', user.id).maybeSingle();
    if (providerError) return { status: 'unavailable' };
    if (!provider) return { status: 'forbidden' };

    const [principalResult, tenantResult] = await Promise.all([
      admin.from('kedu_identity_principals').select('id,display_name,primary_email,status').eq('id', provider.principal_id).maybeSingle(),
      admin.from('kedu_identity_tenants').select('id,slug,status').eq('slug', IDENTITY_TENANT).maybeSingle(),
    ]);
    if (principalResult.error || tenantResult.error) return { status: 'unavailable' };
    const principal = principalResult.data;
    const tenant = tenantResult.data;
    if (!principal || principal.status !== 'active' || !tenant || tenant.status !== 'active') return { status: 'forbidden' };

    const { data: membership, error: membershipError } = await admin.from('kedu_identity_memberships')
      .select('id,status,valid_from,valid_until').eq('tenant_id', tenant.id).eq('principal_id', principal.id).eq('status', 'active').maybeSingle();
    if (membershipError) return { status: 'unavailable' };
    const now = Date.now();
    if (!membership
      || (membership.valid_from && (!Number.isFinite(Date.parse(membership.valid_from)) || Date.parse(membership.valid_from) > now))
      || (membership.valid_until && (!Number.isFinite(Date.parse(membership.valid_until)) || Date.parse(membership.valid_until) <= now))) {
      return { status: 'forbidden' };
    }

    const [{ data: assignments, error: assignmentError }, { data: scopes, error: scopeError }] = await Promise.all([
      admin.from('kedu_identity_role_assignments')
        .select('role_id,scope_id,status,effective_from,effective_until')
        .eq('tenant_id', tenant.id).eq('membership_id', membership.id).eq('status', 'active').limit(1000),
      admin.from('kedu_identity_scopes')
        .select('id,scope_key,parent_scope_id,scope_type,status').eq('tenant_id', tenant.id).limit(2000),
    ]);
    if (assignmentError || scopeError) return { status: 'unavailable' };
    const appScope = (scopes || []).find((scope) => scope.scope_key === APP_SCOPE && scope.status === 'active');
    if (!appScope) return { status: 'setup_required' };

    const roleIds = [...new Set((assignments || []).map((assignment) => assignment.role_id))];
    const [rolesResult, grantsResult] = await Promise.all([
      roleIds.length
        ? admin.from('kedu_identity_roles').select('id,role_key,status').eq('tenant_id', tenant.id).in('id', roleIds)
        : Promise.resolve({ data: [], error: null }),
      roleIds.length
        ? admin.from('kedu_identity_role_permissions').select('role_id,permission_key').eq('tenant_id', tenant.id).in('role_id', roleIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (rolesResult.error || grantsResult.error) return { status: 'unavailable' };
    const tenantRole = (rolesResult.data || []).find((role) => role.role_key === 'apartments_tenant' && role.status === 'active');
    if (!tenantRole) return { status: 'forbidden' };

    const inApartmentsTree = (scopeId) => isScopePathWithinApp(scopeId, scopes || [], appScope.id);
    const tenantAssignments = (assignments || []).filter((a) => (
      a.role_id === tenantRole.id && inApartmentsTree(a.scope_id) && assignmentIsEffective(a, now)
    ));
    if (!tenantAssignments.length) return { status: 'forbidden' };

    const db = getServiceClient();
    if (!db) return { status: 'unavailable' };
    const { data: activeProperties, error: propertiesError } = await db.from('kedu_apartments_properties')
      .select('id,property_name,directions,shared_amenities,is_active').eq('is_active', true).limit(1000);
    if (propertiesError) return { status: 'unavailable' };

    const scope = resolveTenantPropertyScope({
      scopes: scopes || [],
      appScopeId: appScope.id,
      assignmentScopeIds: tenantAssignments.map((assignment) => assignment.scope_id),
      properties: activeProperties || [],
    });
    if (!scope.ok) return { status: 'forbidden' };
    const allowedSet = new Set(scope.propertyIds);
    const scopedProperties = (activeProperties || []).filter((property) => allowedSet.has(property.id));
    if (!scopedProperties.length) return { status: 'forbidden' };

    const permissions = new Set((grantsResult.data || [])
      .filter((grant) => grant.role_id === tenantRole.id).map((grant) => grant.permission_key));
    return {
      status: 'ok',
      admin,
      db,
      principal: { id: principal.id, displayName: principal.display_name, email: principal.primary_email },
      tenantId: tenant.id,
      appScopeId: appScope.id,
      permissions,
      allowedPropertyIds: scopedProperties.map((property) => property.id),
      scopedProperties,
    };
  } catch {
    return { status: 'unavailable' };
  }
}

function page(value) { const n = Number.parseInt(value, 10) || 1; return Math.max(1, Math.min(1000, n)); }
function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }

export async function getTenantPortalData({ page: pageValue = 1 } = {}) {
  const ctx = await getTenantPortalContext();
  if (ctx.status !== 'ok') return ctx;
  try {
    const current = page(pageValue);
    const from = (current - 1) * LIMIT;
    const propertyIds = ctx.allowedPropertyIds;
    const [profile, leases, notices, requests, leaseRefs] = await Promise.all([
      ctx.db.from('kedu_apartments_tenant_profiles').select('id,full_name,phone,status')
        .eq('identity_principal_id', ctx.principal.id).maybeSingle(),
      ctx.db.from('kedu_apartments_leases')
        .select('id,property_id,inventory_id,unit_label,lease_start,lease_end,monthly_rent_ksh,balance_ksh,status')
        .eq('tenant_principal_id', ctx.principal.id).eq('status', 'active').in('property_id', propertyIds)
        .order('lease_start', { ascending: false }).range(0, LIMIT - 1),
      ctx.db.from('kedu_apartments_notices').select('id,property_id,title,body,published_at,expires_at')
        .or(`property_id.is.null,property_id.in.(${propertyIds.join(',')})`)
        .order('published_at', { ascending: false }).range(from, from + LIMIT - 1),
      ctx.db.from('kedu_apartments_maintenance_requests')
        .select('id,lease_id,property_id,title,description,priority,status,staff_note,created_at,updated_at')
        .eq('tenant_principal_id', ctx.principal.id).in('property_id', propertyIds)
        .order('created_at', { ascending: false }).range(from, from + LIMIT - 1),
      ctx.db.from('kedu_apartments_leases').select('id,property_id')
        .eq('tenant_principal_id', ctx.principal.id).in('property_id', propertyIds).limit(1000),
    ]);
    if (profile.error || leases.error || notices.error || requests.error || leaseRefs.error) return { status: 'unavailable' };

    const authorizedLeaseIds = [...new Set((leaseRefs.data || []).map((lease) => lease.id).filter(Boolean))];
    const [paymentsResult, invoicesResult] = await Promise.all([
      authorizedLeaseIds.length
        ? ctx.db.from('kedu_apartments_tenant_payment_ledger')
          .select('id,lease_id,period_start,period_end,amount_ksh,payment_status,report_source,reported_at,receipt_code')
          .in('lease_id', authorizedLeaseIds).order('period_start', { ascending: false }).limit(1000)
        : Promise.resolve({ data: [], error: null }),
      ctx.db.from('kedu_apartments_tenant_invoices')
        .select('id,property_id,invoice_number,period_start,period_end,status,subtotal_ksh,tax_ksh,total_ksh,due_date,issued_at')
        .eq('tenant_principal_id', ctx.principal.id).in('property_id', propertyIds)
        .order('period_start', { ascending: false }).limit(1000),
    ]);
    if (paymentsResult.error || invoicesResult.error) return { status: 'unavailable' };

    const invoiceRows = invoicesResult.data || [];
    const invoiceIds = invoiceRows.map((invoice) => invoice.id);
    const invoiceLinesResult = invoiceIds.length && authorizedLeaseIds.length
      ? await ctx.db.from('kedu_apartments_tenant_invoice_lines')
        .select('id,invoice_id,lease_id,description,service_period_start,service_period_end,quantity,unit_amount_ksh,line_total_ksh')
        .in('invoice_id', invoiceIds).in('lease_id', authorizedLeaseIds).limit(2000)
      : { data: [], error: null };
    if (invoiceLinesResult.error) return { status: 'unavailable' };

    const linesByInvoice = new Map();
    for (const line of invoiceLinesResult.data || []) {
      const { invoice_id: invoiceId, ...publicLine } = line;
      const lines = linesByInvoice.get(invoiceId) || [];
      lines.push(publicLine);
      linesByInvoice.set(invoiceId, lines);
    }
    const invoices = invoiceRows.map((invoice) => ({ ...invoice, lines: linesByInvoice.get(invoice.id) || [] }));
    const now = Date.now();
    const noticesData = (notices.data || []).filter((notice) => !notice.expires_at || Date.parse(notice.expires_at) > now);

    return {
      status: 'ok',
      principal: ctx.principal,
      profile: profile.data,
      leases: leases.data || [],
      notices: noticesData,
      maintenanceRequests: requests.data || [],
      properties: ctx.scopedProperties,
      payments: paymentsResult.data || [],
      invoices,
    };
  } catch {
    return { status: 'unavailable' };
  }
}

export async function createTenantMaintenanceRequest({ title, description, priority = 'normal', leaseId }) {
  const ctx = await getTenantPortalContext();
  if (ctx.status !== 'ok') return ctx;
  if (!ctx.permissions.has('apartments.tenant.maintenance')) return { status: 'forbidden' };
  const cleanTitle = clean(title, 160);
  const cleanDescription = clean(description, 3000);
  if (cleanTitle.length < 3 || cleanDescription.length < 1 || !['low', 'normal', 'high', 'urgent'].includes(priority)) return { status: 'invalid' };
  try {
    let leaseQuery = ctx.db.from('kedu_apartments_leases').select('id,property_id')
      .eq('tenant_principal_id', ctx.principal.id).eq('status', 'active')
      .in('property_id', ctx.allowedPropertyIds).limit(1);
    if (leaseId) leaseQuery = leaseQuery.eq('id', leaseId);
    const { data: lease, error: leaseError } = await leaseQuery.maybeSingle();
    if (leaseError) return { status: 'unavailable' };
    if (!lease) return { status: 'forbidden' };
    const { data, error } = await ctx.db.from('kedu_apartments_maintenance_requests').insert({
      tenant_principal_id: ctx.principal.id,
      lease_id: lease.id,
      property_id: lease.property_id,
      title: cleanTitle,
      description: cleanDescription,
      priority,
    }).select('id').single();
    if (error) return { status: 'unavailable' };
    return { status: 'created', id: data.id };
  } catch {
    return { status: 'unavailable' };
  }
}
