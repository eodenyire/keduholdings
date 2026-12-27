import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getApartmentsServerAuthorizationContext } from '@/lib/kedu-identity/apartments-staff';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

async function getLegacyUser() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { status: 'unavailable' };
  const jar = await cookies();
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) { try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* Route refresh will persist updated auth cookies. */ } },
    },
  });
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return { status: 'legacy_auth_required' };
  return { status: 'ok', user };
}

export async function getCurrentApartmentsLegacyLinkStatus() {
  const identity = await getApartmentsServerAuthorizationContext();
  if (identity.status !== 'ok') return { status: identity.status };
  if (!databaseReady()) return { status: 'unavailable' };
  try {
    const { data, error } = await getServiceClient().from('kedu_apartments_identity_links')
      .select('link_status,link_method,linked_at').eq('identity_principal_id', identity.principal.id).maybeSingle();
    if (error) return { status: 'unavailable' };
    return { status: 'ok', linked: data?.link_status === 'active', linkedAt: data?.linked_at || null, method: data?.link_method || null };
  } catch { return { status: 'unavailable' }; }
}

export async function linkCurrentIdentityToLegacyApartmentsAccount() {
  const identity = await getApartmentsServerAuthorizationContext();
  if (identity.status !== 'ok') return { status: identity.status };
  if (!identity.assignments.length) return { status: 'forbidden' };
  const legacy = await getLegacyUser();
  if (legacy.status !== 'ok') return { status: legacy.status };
  if (!databaseReady()) return { status: 'unavailable' };
  try {
    const db = getServiceClient();
    const { data: existing, error: lookupError } = await db.from('kedu_apartments_identity_links')
      .select('id,identity_principal_id,legacy_auth_user_id,link_status').or(`identity_principal_id.eq.${identity.principal.id},legacy_auth_user_id.eq.${legacy.user.id}`);
    if (lookupError) return { status: 'unavailable' };
    if ((existing || []).some((link) => link.link_status === 'active')) {
      const exact = (existing || []).some((link) => link.identity_principal_id === identity.principal.id && link.legacy_auth_user_id === legacy.user.id && link.link_status === 'active');
      return { status: exact ? 'already_linked' : 'conflict' };
    }
    const { data: linkId, error } = await db.rpc('kedu_apartments_link_identity_to_legacy_user', {
      p_identity_principal_id: identity.principal.id,
      p_legacy_auth_user_id: legacy.user.id,
      p_linked_by_identity_principal_id: identity.principal.id,
    });
    if (error || !linkId) return { status: error?.code === '23505' ? 'conflict' : 'unavailable' };
    return { status: 'linked' };
  } catch { return { status: 'unavailable' }; }
}
