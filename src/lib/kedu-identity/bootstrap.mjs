export const FIRST_ADMIN_EMAIL = 'eodenyire@gmail.com';

export function hasConfirmedAccountEmail(user) {
  if (!user || typeof user.email !== 'string' || !user.email_confirmed_at) return false;
  const email = user.email.trim().toLowerCase();
  return email.length > 0;
}

/**
 * The first administrator may authenticate with any enabled Supabase Auth method,
 * but only the exact owner email after email confirmation can bootstrap access.
 * The server separately requires a verified MFA factor and AAL2.
 */
export function isEligibleFirstAdmin(user) {
  return Boolean(
    hasConfirmedAccountEmail(user)
    && user.email.trim().toLowerCase() === FIRST_ADMIN_EMAIL,
  );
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
