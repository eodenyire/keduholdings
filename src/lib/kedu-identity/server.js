import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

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
    if (!providerIdentity) return { mode: 'access_pending', authenticated: true, principal: null, memberships: [] };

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
      return { id: membership.id, tenant: { id: tenant.id, slug: tenant.slug, displayName: tenant.display_name } };
    }));
    const activeMemberships = tenantResults.filter(Boolean);
    if (activeMemberships.length === 0) {
      return { mode: 'access_pending', authenticated: true, principal: null, memberships: [] };
    }

    return {
      mode: 'authorized',
      authenticated: true,
      principal: { id: principal.id, displayName: principal.display_name },
      memberships: activeMemberships,
    };
  } catch {
    return unavailable();
  }
}
