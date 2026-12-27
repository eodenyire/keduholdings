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
  const [mode, setMode] = useState('create');
  const [displayName, setDisplayName] = useState('');
  const [initialPassword, setInitialPassword] = useState('');
  const [reason, setReason] = useState('');
  const [roleId, setRoleId] = useState('');
  const [secondRoleId, setSecondRoleId] = useState('');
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

  async function createIdentity(event) {
    event.preventDefault(); setBusy(true); setMessage(''); setLink('');
    try {
      const response = await fetch('/api/os/identity/v1/invitations', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ action: 'create_identity', tenantId, email, displayName, password: initialPassword, roleId, secondRoleId: secondRoleId || null, scopeId, reason }) });
      const result = await response.json();
      if (!response.ok) {
        const reasons = {
          identity_already_exists: 'An account or identity already exists for this email address. Use a different email, or ask the person to sign in to Kedu Identity.',
          invalid_request: 'Some details are not valid. Check the full name, email, temporary password (at least 12 characters), role, property, and reason (at least 5 characters), then try again.',
          access_denied: 'Your administrator session is not permitted to create this account at the selected property. Make sure you completed the authenticator check, then try again.',
          authentication_required: 'Your session has expired. Sign in to Kedu Identity again (including the authenticator check), then retry.',
          identity_unavailable: 'Identity service is temporarily unavailable. No account was created — please wait a moment and try again.',
        };
        throw new Error(reasons[result.error] || 'This account could not be created. Please try again.');
      }
      const created = result.identity;
      setMessage(`${activeType.label} account created for ${created.displayName} (${created.email}) as ${created.roleLabel || created.roleKey}${created.secondRoleLabel ? ` plus ${created.secondRoleLabel}` : ''}. Give them the temporary password you set through a secure channel — they will be asked to change it and set up an authenticator on first sign-in. A confirmation email ${created.confirmationSent ? 'was sent to them' : 'could not be sent automatically — please tell them to sign in at Kedu Identity'}; membership is active immediately.`);
      setEmail(''); setDisplayName(''); setInitialPassword(''); setReason(''); setSecondRoleId('');
    } catch (error) { setMessage(error?.message || 'This account could not be created. Please try again.'); }
    setBusy(false);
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
      <p>As the Kedu Identity administrator you can create tenant, staff and administrator accounts directly, or send an invitation link instead. Direct accounts are active immediately.</p>
    </div>

    {loadError ? <p className={styles.errorMessage} role="alert">{loadError}</p> : <>
      <div className={styles.inviteTabs} role="tablist" aria-label="Creation method">
        <button type="button" role="tab" aria-selected={mode === 'create'} className={mode === 'create' ? styles.inviteTabActive : styles.inviteTab} disabled={busy} onClick={() => { setMode('create'); setMessage(''); setLink(''); }}>Create account directly</button>
        <button type="button" role="tab" aria-selected={mode === 'invite'} className={mode === 'invite' ? styles.inviteTabActive : styles.inviteTab} disabled={busy} onClick={() => { setMode('invite'); setMessage(''); setLink(''); }}>Send invitation</button>
      </div>
      <div className={styles.inviteTabs} role="tablist" aria-label="Identity type">
        {TYPES.map((t) => <button key={t.key} type="button" role="tab" aria-selected={type === t.key} className={type === t.key ? styles.inviteTabActive : styles.inviteTab} disabled={busy} onClick={() => chooseType(t.key)}>{t.label}</button>)}
      </div>
      <p className={styles.authCopy}>{activeType.hint}</p>

      {mode === 'create' ? <form className={styles.inviteForm} onSubmit={createIdentity}>
        <label>Full name<input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={160} required placeholder="e.g. Jane Mwangi" autoComplete="off" /></label>
        <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={320} required placeholder="person@example.com" autoComplete="off" /></label>
        <label>Temporary password<input type="password" value={initialPassword} onChange={(e) => setInitialPassword(e.target.value)} minLength={12} maxLength={256} required placeholder="At least 12 characters" autoComplete="new-password" /></label>
        <label>{activeType.label} role<select value={roleId} onChange={(e) => setRoleId(e.target.value)} required aria-label="Identity role">
          <option value="">Select role</option>
          {typeRoles.map((r) => <option key={r.id} value={r.id}>{roleOptionLabel(r)}</option>)}
        </select></label>
        <label>Second role (optional)<select value={secondRoleId} onChange={(e) => setSecondRoleId(e.target.value)} aria-label="Second identity role">
          <option value="">No second role</option>
          {data.roles.filter((r) => r.id !== roleId).map((r) => <option key={r.id} value={r.id}>{roleOptionLabel(r)}{isTenantRole(r) ? ' — tenant portal' : isAdministratorRole(r) ? '' : ' — staff portal'}</option>)}
        </select></label>
        <p className={styles.authCopy}>Use a second role only when one person needs two kinds of access at the same property — for example Apartments Tenant plus Apartments Finance, so they can use both the tenant portal and the staff portal with one Kedu Identity.</p>
        <label>Property / scope<select value={scopeId} onChange={(e) => setScopeId(e.target.value)} required aria-label="Identity scope">
          <option value="">Select property</option>
          {data.scopes.map((s) => <option key={s.id} value={s.id}>{s.display_name} · {s.scope_type.replace('_', ' ')}</option>)}
        </select></label>
        <label>Reason for creating this account<input type="text" value={reason} onChange={(e) => setReason(e.target.value)} minLength={5} maxLength={1000} required placeholder="Recorded in the audit log" autoComplete="off" /></label>
        <button className={styles.submitButton} type="submit" disabled={busy || !roleId || !scopeId}>{busy ? 'Working…' : `Create ${activeType.label.toLowerCase()} account`}</button>
        <p className={styles.authCopy}>The account is created and active right away. Share the temporary password securely (not by email); the person must change it and set up an authenticator on first sign-in at Kedu Identity.</p>
      </form> : <form className={styles.inviteForm} onSubmit={create}>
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
      </form>}

      {chosenRole && isAdministratorRole(chosenRole) && <p className={styles.adminWarning} role="alert">You are about to {mode === 'create' ? 'create an administrator account' : 'invite an administrator'}. This grants elevated access — only continue if that is intentional.</p>}
      {link && <div className={styles.inviteLink}><label htmlFor="identity-invite-link">Copy invitation link</label><input id="identity-invite-link" readOnly value={link} onFocus={(e) => e.target.select()} /><button type="button" className={styles.secondaryButton} onClick={() => navigator.clipboard?.writeText(link)}>Copy</button></div>}
      {message && <p className={styles.statusMessage} role="status">{message}</p>}

      <div className={styles.inviteList}><h3>Pending &amp; recent invitations</h3>{data.invitations.length === 0 ? <p className={styles.authCopy}>No invitations yet. Create your first tenant or staff invitation above.</p> : data.invitations.map((invite) => <div className={styles.inviteRow} key={invite.id}><div><strong>{invite.invitee_email}</strong><span>{invite.status} · {invite.role_label || roleById.get(invite.role_id)?.display_name || 'Role'} · {invite.scope_label ? ` · ${invite.scope_label}` : ''} · expires {new Date(invite.expires_at).toLocaleDateString()}</span></div>{invite.status === 'pending' && <span><button type="button" className={styles.textButton} disabled={busy} onClick={() => resend(invite.id)}>Resend</button>{' '}<button type="button" className={styles.textButton} disabled={busy} onClick={() => revoke(invite.id)}>Revoke</button></span>}</div>)}</div>
    </>}

    <p className={styles.authCopy}>Staff for Kedu Apartments can also be managed in the <Link href="/os/apartments-staff">Apartments staff portal</Link>.</p>
  </section>;
}
