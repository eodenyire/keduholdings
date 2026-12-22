import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

export async function getRideAuthContext() {
  if (!databaseReady()) return { configured: false, user: null, profile: null, driver: null };
  const cookieStore = await cookies();
  const authClient = createServerClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(values) {
        try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* API response refreshes the session on the next request. */ }
      },
    },
  });
  const { data: { user } } = await authClient.auth.getUser();
  if (!user) return { configured: true, user: null, profile: null, driver: null };
  const db = getServiceClient();
  const [{ data: profile }, { data: driver }] = await Promise.all([
    db.from('kedu_rides_profiles').select('id, role, full_name, phone, status').eq('id', user.id).maybeSingle(),
    db.from('kedu_rides_driver_profiles').select('user_id, approval_status, availability_status, license_reference').eq('user_id', user.id).maybeSingle(),
  ]);
  return { configured: true, user, profile, driver };
}

export function staffAllowed(context) {
  return Boolean(context?.user && context?.profile && context.profile.role === 'staff' && context.profile.status === 'active');
}

export function driverAllowed(context) {
  return Boolean(context?.user && context?.profile?.role === 'driver' && context.profile.status === 'active' && context.driver?.approval_status === 'approved');
}
