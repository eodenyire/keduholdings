import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';
import { getApartmentsServerAuthorizationContext } from '@/lib/kedu-identity/apartments-staff';
import { deriveApartmentsAdminPermissions } from './identity-admin.mjs';
export {
  APARTMENT_STAFF_ROLES,
  canManageApartmentFinance,
  canManageApartmentInventory,
  canManageApartmentStaff,
  isApartmentStaff,
  summarizeApartmentOperations,
} from './operations.mjs';

export async function getApartmentsIdentityAdminContext() {
  const identity = await getApartmentsServerAuthorizationContext();
  if (identity.status !== 'ok') return identity;

  const permissions = deriveApartmentsAdminPermissions(identity);
  if (!permissions.canViewDashboard) return { status: 'forbidden' };
  if (!databaseReady()) return { status: 'unavailable' };

  try {
    return {
      status: 'ok',
      db: getServiceClient(),
      principal: identity.principal,
      assignments: identity.assignments,
      permissions,
    };
  } catch {
    return { status: 'unavailable' };
  }
}

export async function getApartmentAdminContext() {
  if (!databaseReady()) {
    return { configured: false, authenticated: false, user: null, staff: null, reason: 'database_not_configured' };
  }

  const cookieStore = await cookies();
  const authClient = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(values) {
          try {
            values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server components cannot mutate cookies; refreshed cookies are persisted by the auth flow.
          }
        },
      },
    },
  );

  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) {
    return { configured: true, authenticated: false, user: null, staff: null, reason: 'authentication_required' };
  }

  try {
    const { data: staff, error } = await getServiceClient()
      .from('kedu_apartment_staff_access')
      .select('user_id, display_name, role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();
    if (error) {
      return { configured: true, authenticated: true, user, staff: null, reason: 'staff_access_unavailable' };
    }
    return { configured: true, authenticated: true, user, staff, reason: staff ? null : 'staff_access_required' };
  } catch {
    return { configured: true, authenticated: true, user, staff: null, reason: 'staff_access_unavailable' };
  }
}
