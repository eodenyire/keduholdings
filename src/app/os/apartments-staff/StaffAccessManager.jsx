'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  groupRolesForInvitation,
  isAdministratorRole,
  pickDefaultInvitationRole,
  pickDefaultInvitationScope,
  roleOptionLabel,
} from '@/lib/kedu-identity/invitation-roles.mjs';
import styles from './staff.module.css';

async function call(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error?.message || 'Unable to complete this access change.');
  return result;
}

export default function StaffAccessManager() {
  const [directory, setDirectory] = useState({ staff: [], invitations: [] });
  const [options, setOptions] = useState({ roles: [], scopes: [], canInvite: false, canAssign: false, canSuspend: false });
  const [mode, setMode] = useState('invite');
  const [target, setTarget] = useState(null);
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [scopeId, setScopeId] = useState('');
  const [reason, setReason] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [invitePage, setInvitePage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 25, total: 0, hasMore: false });
  const [invitationPagination, setInvitationPagination] = useState({ page: 1, pageSize: 25, total: 0, hasMore: false });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [staff, allowed] = await Promise.all([
        call(`/api/os/apartments/v1/staff?page=${page}&invitePage=${invitePage}&pageSize=25&q=${encodeURIComponent(query)}`),
        call('/api/os/apartments/v1/staff?view=options'),
      ]);
      setDirectory({ staff: staff.staff || [], invitations: staff.invitations || [] });
      setPagination(staff.pagination || { page, pageSize: 25, total: 0, hasMore: false });
      setInvitationPagination(staff.invitationPagination || { page: invitePage, pageSize: 25, total: 0, hasMore: false });
      setOptions(allowed);
      // Never default to the first role in the list: an administrator role
      // would otherwise be selected silently. Prefer tenant/staff roles.
      setRoleId((current) => pickDefaultInvitationRole(allowed.roles, current));
      setScopeId((current) => pickDefaultInvitationScope(allowed.scopes, current));
    } catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, [invitePage, page, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 250);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  function openInvite() {
    setMode('invite'); setTarget(null); setEmail(''); setReason(''); setInviteLink(''); setMessage(''); setError('');
  }
  function openAssign(person) {
    setMode('assign'); setTarget(person); setEmail(''); setReason(''); setInviteLink(''); setMessage(''); setError('');
  }

  async function submit(event) {
    event.preventDefault();
    setError(''); setMessage(''); setInviteLink('');
    if (!roleId || !scopeId || reason.trim().length < 5) { setError('Choose a role and property and enter a reason of at least five characters.'); return; }
    if (mode === 'invite' && !/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Enter a valid work email address.'); return; }
    setBusy(true);
    try {
      if (mode === 'invite') {
        const result = await call('/api/os/apartments/v1/staff', { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), roleId, scopeId, reason: reason.trim() }) });
        setInviteLink(result.invitation?.emailDelivered ? '' : (result.invitation?.link || ''));
        setMessage(result.invitation?.emailDelivered ? `Invitation emailed to ${result.invitation?.email}. The link is one-time and expires in seven days.` : `Invitation created for ${result.invitation?.email}. Email delivery is not configured, so copy the one-time link below and send it privately. It expires in seven days.`);
        setEmail('');
      } else {
        await call('/api/os/apartments/v1/staff', { method: 'POST', body: JSON.stringify({ action: 'assign', principalId: target.principalId, roleId, scopeId, reason: reason.trim() }) });
        setMessage(`Role assigned to ${target.displayName || target.email}.`);
        setMode('invite'); setTarget(null);
      }
      setReason('');
      await refresh();
    } catch (submitError) { setError(submitError.message); }
    finally { setBusy(false); }
  }

  async function suspend(person) {
    const suspensionReason = window.prompt(`Reason for suspending ${person.displayName || person.email}?`);
    if (!suspensionReason || suspensionReason.trim().length < 5) return;
    setError(''); setMessage('');
    try {
      await call(`/api/os/apartments/v1/staff/${encodeURIComponent(person.principalId)}/assignments/${encodeURIComponent(person.assignmentId)}`, {
        method: 'PATCH', body: JSON.stringify({ status: 'suspended', reason: suspensionReason.trim() }),
      });
      setMessage('Access suspended. The next server authorization check will deny this assignment.');
      await refresh();
    } catch (suspendError) { setError(suspendError.message); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(inviteLink); setMessage('Invitation link copied. Send it privately to the invited staff email.'); }
    catch { setError('Clipboard access is unavailable; select and copy the link manually.'); }
  }

  const visible = directory.staff;
  const chosenRole = options.roles.find((role) => role.id === roleId);
  const chosenScope = options.scopes.find((scope) => scope.id === scopeId);

  return <div className={styles.page}>
    <header className={styles.header}>
      <div><p className={styles.kicker}>KEDU APARTMENTS · KEDU IDENTITY</p><h1>Staff access</h1><p>Invite staff to sign in with their own Kedu Identity account and grant only the role and property they need.</p></div>
      <nav><Link href="/OS/identity">Identity</Link><Link href="/os/apartments-staff">Staff home</Link></nav>
    </header>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {message && <p className={styles.success} role="status">{message}</p>}

    {inviteLink && <section className={styles.linkCard}><h2>Send the invitation link privately</h2><p>Email delivery is not configured. The link is shown once and works only for the invited email address.</p><div><input readOnly aria-label="One-time invitation link" value={inviteLink} onFocus={(event) => event.target.select()} /><button type="button" onClick={copyLink}>Copy link</button></div></section>}

    {(options.canInvite || (mode === 'assign' && options.canAssign)) && <section className={styles.card}>
      <div className={styles.cardHeading}><div><h2>{mode === 'assign' ? `Assign a role to ${target?.displayName || target?.email}` : 'Invite Apartments staff'}</h2><p>Role and scope choices are filtered by your current authority.</p></div>{mode === 'assign' && <button type="button" className={styles.quiet} onClick={openInvite}>Cancel</button>}</div>
      <form onSubmit={submit} className={styles.form}>
        {mode === 'invite' && <label>Staff work email<input type="email" autoComplete="email" maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} required /></label>}
        <label>Role<select value={roleId} onChange={(event) => setRoleId(event.target.value)} required aria-label="Staff role"><option value="">Select role</option>{groupRolesForInvitation(options.roles).map((group) => <optgroup key={group.label} label={group.label}>{group.roles.map((role) => <option key={role.id} value={role.id}>{roleOptionLabel(role)}</option>)}</optgroup>)}</select></label>
        <label>Property / scope<select value={scopeId} onChange={(event) => setScopeId(event.target.value)} required><option value="">Select property</option>{options.scopes.map((scope) => <option key={scope.id} value={scope.id}>{scope.displayName} · {scope.scopeType.replace('_', ' ')}</option>)}</select></label>
        <label>Reason<textarea rows={3} minLength={5} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="For example: cleaner coverage for Taveta Town" required /></label>
        <div className={styles.preview}><strong>Access preview</strong><span>{chosenRole?.displayName || 'Role'} · {chosenScope?.displayName || 'Property'}</span><small>Identity Administrator does not automatically grant Apartments access. Server checks this assignment on every request.</small>{chosenRole && isAdministratorRole(chosenRole) && <small role="alert">You are about to grant an administrator role. Only continue if that is intentional.</small>}</div>
        <button className={styles.primary} disabled={busy || !roleId || !scopeId}>{busy ? 'Saving…' : mode === 'assign' ? 'Assign role' : 'Create invitation'}</button>
      </form>
    </section>}

    <section className={styles.card}>
      <div className={styles.cardHeading}><div><h2>Staff directory</h2><p>Shows assignments within the sites you are authorized to manage.</p></div><button type="button" className={styles.secondary} disabled={loading} onClick={refresh}>Refresh</button></div>
      <input className={styles.search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, role, or property" aria-label="Search staff" />
      {loading ? <p className={styles.empty}>Loading staff…</p> : visible.length === 0 ? <p className={styles.empty}>No staff assignments found for this view.</p> : <div className={styles.tableWrap}><table><thead><tr><th>Staff</th><th>Role</th><th>Property</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        {visible.map((person) => <tr key={`${person.principalId}:${person.assignmentId}`}><td><strong>{person.displayName || 'Staff member'}</strong><small>{person.email}</small></td><td>{person.roleLabel}</td><td>{person.scopeName}</td><td><span className={person.status === 'active' ? styles.active : styles.inactive}>{person.status}</span></td><td className={styles.actions}>{person.canAssign && person.status === 'active' && <button type="button" className={styles.quiet} onClick={() => openAssign(person)}>Assign role</button>}{person.canSuspend && person.status === 'active' && <button type="button" className={styles.danger} onClick={() => suspend(person)}>Suspend</button>}</td></tr>)}
      </tbody></table></div>}
      <div className={styles.pagination}><span>{pagination.total} assignments · page {pagination.page}</span><div><button type="button" className={styles.secondary} disabled={loading || page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button><button type="button" className={styles.secondary} disabled={loading || !pagination.hasMore} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>
    </section>

    <section className={styles.card}><h2>Invitation history</h2>{directory.invitations.length ? directory.invitations.map((invite) => <div className={styles.inviteRow} key={invite.id}><div><strong>{invite.invitee_email}</strong><small>{invite.role} · {invite.scope}</small></div><span>{invite.status} · expires {new Date(invite.expires_at).toLocaleDateString()}</span></div>) : <p className={styles.empty}>No invitations to display.</p>}<div className={styles.pagination}><span>{invitationPagination.total} invitations · page {invitationPagination.page}</span><div><button type="button" className={styles.secondary} disabled={loading || invitePage <= 1} onClick={() => setInvitePage((current) => Math.max(1, current - 1))}>Previous</button><button type="button" className={styles.secondary} disabled={loading || !invitationPagination.hasMore} onClick={() => setInvitePage((current) => current + 1)}>Next</button></div></div></section>
  </div>;
}
