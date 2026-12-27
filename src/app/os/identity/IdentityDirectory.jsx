'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, RefreshCw, Search, ShieldCheck, UserRoundCog } from 'lucide-react';
import styles from './identity.module.css';

const ERROR_TEXT = {
  access_denied: 'Your administrator permissions do not cover this identity.',
  authentication_required: 'Your session expired. Sign in again.',
  identity_unavailable: 'The directory is temporarily unavailable. Please try again.',
  invalid_request: 'Check the details and try again.',
  email_already_in_use: 'That login email is already associated with another account.',
};

export default function IdentityDirectory({ tenantId }) {
  const [directory, setDirectory] = useState(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState('');
  const [edit, setEdit] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(false);
  const [actionLink, setActionLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/os/identity/v1/members?tenantId=${encodeURIComponent(tenantId)}`, {
        credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' },
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'identity_unavailable');
      setDirectory(payload);
      setError(false);
    } catch (loadError) {
      setNotice(ERROR_TEXT[loadError.message] || ERROR_TEXT.identity_unavailable);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return directory?.members ?? [];
    return (directory?.members ?? []).filter((member) => [member.displayName, member.email, member.authEmail, ...member.roles.map((role) => role.label), ...member.scopes].join(' ').toLowerCase().includes(needle));
  }, [directory, query]);

  async function submit(action, member, values = {}) {
    setBusyId(member.principalId);
    setNotice('');
    setActionLink('');
    setCopied(false);
    try {
      const response = await fetch('/api/os/identity/v1/members', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, principalId: member.principalId, action, ...values }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'identity_unavailable');
      if (payload.actionLink) setActionLink(payload.actionLink);
      setNotice(payload.unchanged
        ? 'The requested login email already matches the confirmed Auth email.'
        : payload.alreadyVerified
          ? 'This login email is already confirmed.'
          : payload.emailDelivered
            ? `A secure link was emailed to ${payload.destination}.`
            : payload.actionLink
              ? `Email delivery is not configured. Copy this single-use link and send it securely to ${payload.destination}.`
              : 'The request was recorded. Check the destination mailbox if email delivery is configured.');
      setError(false);
      setEdit(null);
      await load();
    } catch (submitError) {
      setNotice(ERROR_TEXT[submitError.message] || ERROR_TEXT.identity_unavailable);
      setError(true);
    } finally {
      setBusyId('');
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(actionLink);
      setCopied(true);
    } catch {
      setNotice('Your browser could not copy the link. Select and copy it manually.');
      setError(true);
    }
  }

  return (
    <section className={styles.directoryPanel} aria-labelledby={`identity-directory-${tenantId}`}>
      <div className={styles.directoryHeading}>
        <div>
          <span className={styles.stateLabel}><UserRoundCog size={13} /> ADMINISTRATOR DIRECTORY</span>
          <h2 id={`identity-directory-${tenantId}`}>Identity members</h2>
          <p>Only identities within your assigned scopes are shown. Admin changes are recorded in the append-only audit log.</p>
        </div>
        <button type="button" className={styles.directoryRefresh} onClick={() => { setLoading(true); void load(); }} disabled={loading} aria-label="Refresh identity directory"><RefreshCw size={15} /> Refresh</button>
      </div>
      <label className={styles.directorySearch}>
        <Search size={16} aria-hidden="true" />
        <span className={styles.visuallyHidden}>Search identities</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, role, or scope" />
      </label>
      {notice && <p role={error ? 'alert' : 'status'} className={error ? styles.errorMessage : styles.statusMessage}>{notice}</p>}
      {actionLink && <div className={styles.adminActionLink}>
        <label htmlFor={`identity-action-link-${tenantId}`}>Single-use secure link</label>
        <input id={`identity-action-link-${tenantId}`} type="url" value={actionLink} readOnly onFocus={(event) => event.currentTarget.select()} />
        <button type="button" className={styles.secondaryButton} onClick={() => void copyLink()}><Copy size={14} /> {copied ? 'Copied' : 'Copy link'}</button>
      </div>}
      {loading && !directory ? <p className={styles.directoryEmpty}>Loading scoped identities…</p> : rows.length === 0 ? <p className={styles.directoryEmpty}>{directory ? 'No identities match this search in your assigned scopes.' : 'Directory data could not be loaded.'}</p> : (
        <div className={styles.directoryList}>
          {rows.map((member) => (
            <article className={styles.directoryMember} key={member.principalId}>
              <div className={styles.memberSummary}>
                <div className={styles.memberIdentity}>
                  <strong>{member.displayName}</strong>
                  <span>{member.email || 'No directory email'}</span>
                  {member.authEmail && member.authEmail.toLowerCase() !== (member.email || '').toLowerCase() && <small>Login email: {member.authEmail}</small>}
                </div>
                <div className={styles.memberBadges}>
                  <span className={member.status === 'active' ? styles.badgeActive : styles.badgeMuted}>{member.status}</span>
                  <span className={member.emailConfirmed ? styles.badgeActive : styles.badgeWarning}>{member.emailConfirmed ? 'email verified' : 'email unverified'}</span>
                </div>
              </div>
              <div className={styles.memberMeta}>
                <span><b>Roles</b> {member.roles.length ? member.roles.map((role) => role.label).join(', ') : 'No active role'}</span>
                <span><b>Scopes</b> {member.scopes.length ? member.scopes.join(', ') : '—'}</span>
              </div>
              {edit?.principalId === member.principalId && (
                <form className={styles.directoryEditForm} onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  void submit(edit.mode === 'profile' ? 'update_profile' : 'request_email_change', member,
                    edit.mode === 'profile' ? { displayName: data.get('displayName') } : { email: data.get('email') });
                }}>
                  <label>{edit.mode === 'profile' ? 'Display name' : 'New login email'}
                    <input name={edit.mode === 'profile' ? 'displayName' : 'email'} type={edit.mode === 'profile' ? 'text' : 'email'} defaultValue={edit.mode === 'profile' ? member.displayName : ''} required maxLength={edit.mode === 'profile' ? 160 : 320} autoComplete={edit.mode === 'profile' ? 'name' : 'email'} />
                  </label>
                  {edit.mode === 'email' && <p>Email changes take effect only after the new mailbox confirms the secure link.</p>}
                  <button className={styles.submitButton} type="submit" disabled={busyId === member.principalId}>{busyId === member.principalId ? 'Saving…' : edit.mode === 'profile' ? 'Save profile' : 'Request email change'}</button>
                  <button className={styles.secondaryButton} type="button" onClick={() => setEdit(null)} disabled={busyId === member.principalId}>Cancel</button>
                </form>
              )}
              <div className={styles.memberActions}>
                {member.permissions?.edit && <button type="button" className={styles.textAction} onClick={() => setEdit({ principalId: member.principalId, mode: 'profile' })}>Edit profile</button>}
                {member.permissions?.changeEmail && <button type="button" className={styles.textAction} onClick={() => setEdit({ principalId: member.principalId, mode: 'email' })}>Change login email</button>}
                {member.permissions?.resetPassword && <button type="button" className={styles.textAction} disabled={busyId === member.principalId} onClick={() => void submit('request_password_reset', member)}>Send password-reset link</button>}
                {member.permissions?.changeEmail && !member.emailConfirmed && <button type="button" className={styles.textAction} disabled={busyId === member.principalId} onClick={() => void submit('resend_email_verification', member)}>Resend email verification</button>}
              </div>
            </article>
          ))}
        </div>
      )}
      {directory?.truncated && <p className={styles.directoryEmpty}>This view reached the 500-identity safety limit. Refine your search scope or request a paginated directory view.</p>}
      <p className={styles.directoryFootnote}><ShieldCheck size={14} /> The administrator can request recovery links but cannot view, set, or receive a member’s password.</p>
    </section>
  );
}
