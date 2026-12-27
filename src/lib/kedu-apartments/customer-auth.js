import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

function identityConfig() {
  const url = process.env.NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !databaseReady()) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') return null;
    return { url: parsed.origin, key };
  } catch {
    return null;
  }
}

export async function getApartmentsCustomerContext() {
  const config = identityConfig();
  if (!config) return { status: 'unavailable' };
  try {
    const jar = await cookies();
    const auth = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try { values.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
        },
      },
    });
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return { status: 'unauthenticated' };
    if (!user.email || !user.email_confirmed_at) return { status: 'verification_required' };
    const [aal, factors] = await Promise.all([
      auth.auth.mfa.getAuthenticatorAssuranceLevel(),
      auth.auth.mfa.listFactors(),
    ]);
    if (aal.error || factors.error) return { status: 'unavailable' };
    const verified = [...(factors.data?.totp || []), ...(factors.data?.phone || [])]
      .some((factor) => factor.status === 'verified');
    if (!verified || aal.data?.currentLevel !== 'aal2') return { status: 'mfa_required' };
    const db = getServiceClient();
    if (!db) return { status: 'unavailable' };
    return { status: 'ok', db, user: { id: user.id, email: user.email.trim().toLowerCase() } };
  } catch {
    return { status: 'unavailable' };
  }
}
