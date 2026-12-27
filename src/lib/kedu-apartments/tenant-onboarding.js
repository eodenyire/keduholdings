import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { getApartmentsServerAuthorizationContext } from '@/lib/kedu-identity/apartments-staff';
import { sendInvitationEmail } from '@/lib/kedu-identity/invitation-email.mjs';

function safeOrigin(origin) {
  const allowed = ['https://keduholdings.vercel.app', process.env.NEXT_PUBLIC_APP_URL, process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null].filter(Boolean).map((value) => { try { return new URL(value).origin; } catch { return null; } }).filter(Boolean);
  try { const parsed = new URL(origin); if (parsed.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && parsed.hostname === 'localhost')) return null; return allowed.includes(parsed.origin) || process.env.NODE_ENV !== 'production' ? parsed.origin : null; } catch { return null; }
}

export async function createApartmentsTenantInvitation({ email, scopeId, reason, origin }) {
  const context = await getApartmentsServerAuthorizationContext();
  if (context.status !== 'ok') return { status: context.status };
  const scope = context.scopes.find((item) => item.id === scopeId) || context.scopes.find((item) => item.key === scopeId);
  if (!scope || !context.can('apartments.staff.invite', scope.key)) return { status: 'forbidden' };
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';
  const safe = safeOrigin(origin);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 320 || cleanReason.length < 5 || cleanReason.length > 1000 || !safe) return { status: 'invalid' };
  const { data: role, error: roleError } = await context.admin.from('kedu_identity_roles').select('id,display_name').eq('tenant_id', context.tenantId).eq('role_key', 'apartments_tenant').eq('status', 'active').maybeSingle();
  if (roleError || !role) return { status: 'setup_required' };
  const token = randomBytes(32).toString('hex'); const tokenHash = createHash('sha256').update(token).digest('hex');
  const { data: invitationId, error } = await context.admin.rpc('kedu_identity_apartments_invite_tenant', { p_tenant_id: context.tenantId, p_email: normalizedEmail, p_token_hash: tokenHash, p_role_id: role.id, p_scope_id: scope.id, p_inviter_id: context.principal.id, p_expires_at: new Date(Date.now() + 7 * 86400000).toISOString(), p_reason: cleanReason });
  if (error || !invitationId) return { status: error?.code === '23505' ? 'duplicate' : error?.code === '42501' ? 'forbidden' : 'unavailable' };
  const link = `${safe}/OS/identity/accept?token=${token}`;
  const delivery = await sendInvitationEmail({ to: normalizedEmail, link, roleLabel: role.display_name, scopeLabel: scope.name });
  return { status: 'created', invitation: { id: invitationId, email: normalizedEmail, scope: scope.name, expiresInDays: 7, link, emailDelivered: delivery.delivered } };
}
