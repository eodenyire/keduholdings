'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  groupRolesForInvitation,
  isAdministratorRole,
  pickDefaultInvitationRole,
  pickDefaultInvitationScope,
  roleOptionLabel,
} from '@/lib/kedu-identity/invitation-roles.mjs';
import styles from './identity.module.css';

export default function InvitationManager({ tenantId }) {
  const [data, setData] = useState({ invitations: [], roles: [], scopes: [] });
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [scopeId, setScopeId] = useState('');
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch(`/api/os/identity/v1/invitations?tenantId=${encodeURIComponent(tenantId)}`, { credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) { setMessage('Invitation management is unavailable for this account.'); return; }
    setData(result);
    // Never default to the first role in the list: roles arrive ordered by
    // display name, so an administrator role would otherwise be selected
    // silently. Tenant and ordinary staff roles are preferred instead.
    setRoleId((current) => pickDefaultInvitationRole(result.roles, current));
    setScopeId((current) => pickDefaultInvitationScope(result.scopes, current));
  }, [tenantId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  async function create(event) {
    event.preventDefault(); setBusy(true); setMessage(''); setLink('');
    try {
      const response = await fetch('/api/os/identity/v1/invitations', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ tenantId, email, roleId, scopeId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setLink(result.invitation.emailDelivered ? '' : result.invitation.link);
      setMessage(result.invitation.emailDelivered ? `Invitation emailed to ${result.invitation.email}. It expires in seven days.` : `Invitation created for ${result.invitation.email}. Email delivery is not configured, so copy this one-time link now and send it securely.`);
      setEmail(''); await load();
    } catch { setMessage('Could not create the invitation. Check the email and your assigned access, then try again.'); }
    setBusy(false);
  }
  async function resend(id) {
    setBusy(true); setMessage(''); setLink('');
    try {
      const response = await fetch('/api/os/identity/v1/invitations', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ action: 'resend', tenantId, invitationId: id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setLink(result.emailDelivered ? '' : result.link);
      setMessage(result.emailDelivered ? `Invitation re-emailed to ${result.email}. The previous link no longer works.` : `New link created for ${result.email}. Email delivery is not configured, so copy this link now and send it securely. The previous link no longer works.`);
      await load();
    } catch { setMessage('This invitation could not be resent. It may already have been used, revoked, or expired.'); }
    setBusy(false);
  }
  async function revoke(id) {
    setBusy(true);
    try {
      const response = await fetch('/api/os/identity/v1/invitations', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ action: 'revoke', tenantId, invitationId: id }) });
      if (!response.ok) throw new Error();
      setMessage('Invitation revoked.'); await load();
    } catch { setMessage('This invitation could not be revoked. It may already have been used or expired.'); }
    setBusy(false);
  }
  const roleById = new Map(data.roles.map((r) => [r.id, r]));
  const scopeById = new Map(data.scopes.map((s) => [s.id, s]));
  const chosenRole = roleById.get(roleId);
  return <section className={styles.invitePanel} aria-labelledby="identity-invitations-title">
    <div className={styles.inviteHeading}><div><span className={styles.stateLabel}>ACCESS MANAGEMENT</span><h2 id="identity-invitations-title">Invitations</h2></div><p>Links expire after 7 days and can be used once by the invited email address.</p></div>
    <form className={styles.inviteForm} onSubmit={create}>
      <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={320} required /></label>
      <label>Role<select value={roleId} onChange={(e) => setRoleId(e.target.value)} required aria-label="Invitation role"><option value="">Select role</option>{groupRolesForInvitation(data.roles).map((group) => <optgroup key={group.label} label={group.label}>{group.roles.map((r) => <option key={r.id} value={r.id}>{roleOptionLabel(r)}</option>)}</optgroup>)}</select></label>
      <label>Scope<select value={scopeId} onChange={(e) => setScopeId(e.target.value)} required aria-label="Invitation scope"><option value="">Select scope</option>{data.scopes.map((s) => <option key={s.id} value={s.id}>{s.display_name} · {s.scope_type}</option>)}</select></label>
      <button className={styles.submitButton} type="submit" disabled={busy || !roleId || !scopeId}>{busy ? 'Working…' : 'Create invitation'}</button>
    </form>
    {chosenRole && isAdministratorRole(chosenRole) && <p className={styles.adminWarning} role="alert">You are about to invite an administrator. This grants elevated access — only continue if that is intentional.</p>}
    {link && <div className={styles.inviteLink}><label htmlFor="identity-invite-link">Copy invitation link</label><input id="identity-invite-link" readOnly value={link} onFocus={(e) => e.target.select()} /><button type="button" className={styles.secondaryButton} onClick={() => navigator.clipboard?.writeText(link)}>Copy</button></div>}
    {message && <p className={styles.statusMessage} role="status">{message}</p>}
    <div className={styles.inviteList}><h3>Recent invitations</h3>{data.invitations.length === 0 ? <p className={styles.authCopy}>No invitations yet.</p> : data.invitations.map((invite) => <div className={styles.inviteRow} key={invite.id}><div><strong>{invite.invitee_email}</strong><span>{invite.status} · {roleById.get(invite.role_id)?.display_name || scopeById.get(invite.scope_id)?.display_name || ''} · expires {new Date(invite.expires_at).toLocaleDateString()}</span></div>{invite.status === 'pending' && <span><button type="button" className={styles.textButton} disabled={busy} onClick={() => resend(invite.id)}>Resend</button>{' '}<button type="button" className={styles.textButton} disabled={busy} onClick={() => revoke(invite.id)}>Revoke</button></span>}</div>)}</div>
  </section>;
}
