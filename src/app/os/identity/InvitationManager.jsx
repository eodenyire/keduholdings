'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  isAdministratorRole,
  isTenantRole,
  pickDefaultInvitationRole,
  pickDefaultInvitationScope,
  roleOptionLabel,
} from '@/lib/kedu-identity/invitation-roles.mjs';
import styles from './identity.module.css';

const TYPES = [
  { key: 'tenant', label: 'Tenant', hint: 'A person who rents or occupies a Kedu property.' },
  { key: 'staff', label: 'Staff', hint: 'A team member working at a Kedu property or business.' },
  { key: 'administrator', label: 'Administrator', hint: 'Elevated access. Choose only when intentional.' },
];

function roleMatchesType(role, type) {
  if (type === 'tenant') return isTenantRole(role);
  if (type === 'administrator') return isAdministratorRole(role);
  return !isTenantRole(role) && !isAdministratorRole(role);
}

export default function InvitationManager({ tenantId }) {
  const [data, setData] = useState({ invitations: [], roles: [], scopes: [] });
  const [loadError, setLoadError] = useState('');
  const [type, setType] = useState('tenant');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [scopeId, setScopeId] = useState('');
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const typeRoles = useMemo(
    () => data.roles.filter((role) => roleMatchesType(role, type)),
    [data.roles, type],
  );
  const chosenRole = data.roles.find((role) => role.id === roleId);

  const load = useCallback(async () => {
    const response = await fetch(`/api/os/identity/v1/invitations?tenantId=${encodeURIComponent(tenantId)}`, { credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) {
      setLoadError('Invitation management is unavailable for this account. Make sure you are signed in as the Kedu Identity administrator (eodenyire@gmail.com) and have completed the authenticator check.');
      return;
    }
    setLoadError('');
    setData(result);
    // Never default to an administrator role: tenant first, then staff.
    setRoleId((current) => {
      const currentRole = (result.roles || []).find((role) => role.id === current);
      if (currentRole && roleMatchesType(currentRole, type)) return current;
      return pickDefaultInvitationRole(result.roles, '');
    });
    setScopeId((current) => pickDefaultInvitationScope(result.scopes, current));
  }, [tenantId, type]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  function chooseType(nextType) {
    setType(nextType);
    setMessage('');
    setLink('');
    const preferred = pickDefaultInvitationRole(data.roles.filter((role) => roleMatchesType(role, nextType)), '');
    setRoleId(preferred);
  }

  async function create(event) {
    event.preventDefault(); setBusy(true); setMessage(''); setLink('');
    try {
      const response = await fetch('/api/os/identity/v1/invitations', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ tenantId, email, roleId, scopeId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setLink(result.invitation.emailDelivered ? '' : result.invitation.link);
      setMessage(result.invitation.emailDelivered
        ? `${TYPES.find((t) => t.key === type).label} invitation emailed to ${result.invitation.email}. It expires in seven days.`
        : `${TYPES.find((t) => t.key === type).label} invitation created for ${result.invitation.email}. Email delivery is not configured, so copy this one-time link now and send it securely.`);
      setEmail(''); await load();
    } catch { setMessage('Could not create this invitation. Check the email, role and property, then try again.'); }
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
  const activeType = TYPES.find((t) => t.key === type);

  return <section className={styles.invitePanel} aria-labelledby="identity-invitations-title">
    <div className={styles.inviteHeading}>
      <div><span className={styles.stateLabel}>ACCESS MANAGEMENT · ADMIN ONLY</span><h2 id="identity-invitations-title">Create a tenant or staff identity</h2></div>
      <p>As the Kedu Identity administrator you can create tenant, staff and administrator identities. Each person receives a one-time link (valid 7 days) to set up their own account.</p>
    </div>

    {loadError ? <p className={styles.errorMessage} role="alert">{loadError}</p> : <>
      <div className={styles.inviteTabs} role="tablist" aria-label="Identity type">
        {TYPES.map((t) => <button key={t.key} type="button" role="tab" aria-selected={type === t.key} className={type === t.key ? styles.inviteTabActive : styles.inviteTab} disabled={busy} onClick={() => chooseType(t.key)}>{t.label}</button>)}
      </div>
      <p className={styles.authCopy}>{activeType.hint}</p>

      <form className={styles.inviteForm} onSubmit={create}>
        <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={320} required placeholder="person@example.com" /></label>
        <label>{activeType.label} role<select value={roleId} onChange={(e) => setRoleId(e.target.value)} required aria-label="Invitation role">
          <option value="">Select role</option>
          {typeRoles.map((r) => <option key={r.id} value={r.id}>{roleOptionLabel(r)}</option>)}
        </select></label>
        <label>Property / scope<select value={scopeId} onChange={(e) => setScopeId(e.target.value)} required aria-label="Invitation scope">
          <option value="">Select property</option>
          {data.scopes.map((s) => <option key={s.id} value={s.id}>{s.display_name} · {s.scope_type.replace('_', ' ')}</option>)}
        </select></label>
        <button className={styles.submitButton} type="submit" disabled={busy || !roleId || !scopeId}>{busy ? 'Working…' : `Create ${activeType.label.toLowerCase()} invitation`}</button>
      </form>

      {chosenRole && isAdministratorRole(chosenRole) && <p className={styles.adminWarning} role="alert">You are about to invite an administrator. This grants elevated access — only continue if that is intentional.</p>}
      {link && <div className={styles.inviteLink}><label htmlFor="identity-invite-link">Copy invitation link</label><input id="identity-invite-link" readOnly value={link} onFocus={(e) => e.target.select()} /><button type="button" className={styles.secondaryButton} onClick={() => navigator.clipboard?.writeText(link)}>Copy</button></div>}
      {message && <p className={styles.statusMessage} role="status">{message}</p>}

      <div className={styles.inviteList}><h3>Pending &amp; recent invitations</h3>{data.invitations.length === 0 ? <p className={styles.authCopy}>No invitations yet. Create your first tenant or staff invitation above.</p> : data.invitations.map((invite) => <div className={styles.inviteRow} key={invite.id}><div><strong>{invite.invitee_email}</strong><span>{invite.status} · {roleById.get(invite.role_id)?.display_name || ''} · expires {new Date(invite.expires_at).toLocaleDateString()}</span></div>{invite.status === 'pending' && <span><button type="button" className={styles.textButton} disabled={busy} onClick={() => resend(invite.id)}>Resend</button>{' '}<button type="button" className={styles.textButton} disabled={busy} onClick={() => revoke(invite.id)}>Revoke</button></span>}</div>)}</div>
    </>}

    <p className={styles.authCopy}>Staff for Kedu Apartments can also be managed in the <Link href="/os/apartments-staff">Apartments staff portal</Link>.</p>
  </section>;
}
