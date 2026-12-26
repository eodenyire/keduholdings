export const FIRST_ADMIN_EMAIL = 'eodenyire@gmail.com';

/**
 * Requires a confirmed Supabase account and a linked Google identity whose
 * provider-verified email is exactly the one authorized for initial bootstrap.
 */
export function isEligibleFirstAdmin(user) {
  if (!user || typeof user.email !== 'string' || !user.email_confirmed_at) return false;
  if (user.email.trim().toLowerCase() !== FIRST_ADMIN_EMAIL) return false;
  if (!Array.isArray(user.identities)) return false;

  return user.identities.some((identity) => (
    identity?.provider === 'google'
    && typeof identity.identity_data?.email === 'string'
    && identity.identity_data.email.trim().toLowerCase() === FIRST_ADMIN_EMAIL
    && identity.identity_data.email_verified === true
  ));
}

export function firstAdminDisplayName(user) {
  const rawName = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  if (typeof rawName !== 'string') return 'Kedu Identity Administrator';
  const safeName = rawName
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)
    .trim();
  return safeName || 'Kedu Identity Administrator';
}
