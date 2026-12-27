'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import styles from './StaffDashboard.module.css';

const API = '/api/os/apartments/v1';

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error?.message || body?.error || 'The request could not be completed.';
    throw new Error(message);
  }
  return body;
}

const EMPTY_FORM = {
  email: '',
  roleKey: '',
  scopeKey: '',
  validFrom: '',
  validUntil: '',
  reason: '',
};

export default function StaffDashboard() {
  const [staff, setStaff] = useState([]);
  const [options, setOptions] = useState({ roles: [], scopes: [], canInvite: false, canAssign: false });
  const [form, setForm] = useState(EMPTY_FORM);
  const [assignmentTarget, setAssignmentTarget] = useState(null);
  const [propertyFilter, setPropertyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [directory, allowedOptions] = await Promise.all([
        request('/staff?limit=50'),
        request('/staff/options'),
      ]);
      setStaff(directory.staff || []);
      setOptions(allowedOptions);
      setPropertyFilter((current) => current || allowedOptions.scopes?.[0]?.scopeKey || '');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const visibleStaff = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return staff.filter((person) => {
      const matchesScope = !propertyFilter || person.scopeKey === propertyFilter;
      const matchesSearch = !needle || `${person.displayName || ''} ${person.email || ''} ${person.roleLabel || ''}`.toLowerCase().includes(needle);
      return matchesScope && matchesSearch;
    });
  }, [staff, propertyFilter, search]);

  function startInvite() {
    setAssignmentTarget(null);
    setInviteLink('');
    setNotice('');
    setError('');
    setForm({ ...EMPTY_FORM, roleKey: options.roles?.[0]?.roleKey || '', scopeKey: options.scopes?.[0]?.scopeKey || '' });
  }

  function startAssignment(person) {
    setAssignmentTarget(person);
    setInviteLink('');
    setNotice('');
    setError('');
    setForm({ ...EMPTY_FORM, roleKey: options.roles?.[0]?.roleKey || '', scopeKey: options.scopes?.[0]?.scopeKey || '' });
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setInviteLink('');
    if (!form.roleKey || !form.scopeKey || form.reason.trim().length < 5) {
      setError('Choose a role and property scope, and enter a reason of at least five characters.');
      return;
    }
    if (!assignmentTarget && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError('Enter a valid staff email address.');
      return;
    }

    const common = {
      roleKey: form.roleKey,
      scopeKey: form.scopeKey,
      validFrom: form.validFrom ? new Date(form.validFrom).toISOString() : new Date().toISOString(),
      validUntil: form.validUntil ? new Date(form.validUntil).toISOString() : null,
      reason: form.reason.trim(),
    };

    setSaving(true);
    try {
      if (assignmentTarget) {
        await request(`/staff/${encodeURIComponent(assignmentTarget.principalId)}/assignments`, {
          method: 'POST',
          body: JSON.stringify(common),
        });
        setNotice(`Role assigned to ${assignmentTarget.displayName || assignmentTarget.email}.`);
        setAssignmentTarget(null);
        setForm(EMPTY_FORM);
        await load();
      } else {
        const result = await request('/staff/invitations', {
          method: 'POST',
          body: JSON.stringify({ ...common, email: form.email.trim().toLowerCase() }),
        });
        setInviteLink(result.invitation?.link || '');
        setNotice('Invitation created. The recipient must accept with this exact email address.');
        setForm(EMPTY_FORM);
        await load();
      }
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  async function suspend(person) {
    if (!person.assignmentId) return;
    const reason = window.prompt(`Reason for suspending ${person.displayName || person.email}?`);
    if (!reason || reason.trim().length < 5) return;
    setError('');
    setNotice('');
    try {
      await request(`/staff/${encodeURIComponent(person.principalId)}/assignments/${encodeURIComponent(person.assignmentId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'suspended', reason: reason.trim() }),
      });
      setNotice('The access assignment was suspended.');
      await load();
    } catch (suspendError) {
      setError(suspendError.message);
    }
  }

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setNotice('One-time invitation link copied. Send it privately; do not post it in chat or logs.');
    } catch {
      setError('Clipboard access was unavailable. Select and copy the link manually.');
    }
  }

  const selectedRole = options.roles?.find((role) => role.roleKey === form.roleKey);
  const selectedScope = options.scopes?.find((scope) => scope.scopeKey === form.scopeKey);

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>KEDU APARTMENTS · ACCESS</p>
          <h1>Staff and access</h1>
          <p className={styles.subheading}>Invite workers and grant access only to their assigned property and duties.</p>
        </div>
        {options.canInvite && <button type="button" className={styles.primaryButton} onClick={startInvite}>Invite staff</button>}
      </header>

      {error && <div className={styles.error} role="alert">{error}</div>}
      {notice && <div className={styles.notice} role="status">{notice}</div>}

      {inviteLink && (
        <section className={styles.inviteLink} aria-labelledby="invite-link-title">
          <h2 id="invite-link-title">One-time invitation link</h2>
          <p>Email delivery is not configured. Copy this link and send it privately to the invited address. Anyone holding it may attempt acceptance, so do not share it elsewhere.</p>
          <div className={styles.copyRow}>
            <input aria-label="One-time invitation link" readOnly value={inviteLink} onFocus={(event) => event.target.select()} />
            <button type="button" onClick={copyInviteLink}>Copy link</button>
          </div>
        </section>
      )}

      {(options.canInvite || options.canAssign) && (form.roleKey || assignmentTarget) && (
        <section className={styles.formCard} aria-labelledby="form-title">
          <div className={styles.formHeading}>
            <div>
              <h2 id="form-title">{assignmentTarget ? `Assign access to ${assignmentTarget.displayName || assignmentTarget.email}` : 'Invite a staff member'}</h2>
              <p>Role choices and property scopes are supplied by the server for your own access.</p>
            </div>
            <button type="button" className={styles.textButton} onClick={() => { setAssignmentTarget(null); setForm(EMPTY_FORM); setInviteLink(''); }}>Close</button>
          </div>
          <form onSubmit={submit} className={styles.form}>
            {!assignmentTarget && (
              <label>
                Staff email
                <input type="email" required autoComplete="email" value={form.email} onChange={(event) => update('email', event.target.value)} />
              </label>
            )}
            <label>
              Role
              <select required value={form.roleKey} onChange={(event) => update('roleKey', event.target.value)}>
                <option value="" disabled>Select a role</option>
                {(options.roles || []).map((role) => <option key={role.roleKey} value={role.roleKey}>{role.displayName}</option>)}
              </select>
              {selectedRole?.description && <small>{selectedRole.description}</small>}
            </label>
            <label>
              Property scope
              <select required value={form.scopeKey} onChange={(event) => update('scopeKey', event.target.value)}>
                <option value="" disabled>Select a property</option>
                {(options.scopes || []).map((scope) => <option key={scope.scopeKey} value={scope.scopeKey}>{scope.displayName}</option>)}
              </select>
              {selectedScope?.scopeType && <small>Scope type: {selectedScope.scopeType}</small>}
            </label>
            <div className={styles.dateGrid}>
              <label>Starts on<input type="date" value={form.validFrom} onChange={(event) => update('validFrom', event.target.value)} /></label>
              <label>Ends on (optional)<input type="date" value={form.validUntil} onChange={(event) => update('validUntil', event.target.value)} /></label>
            </div>
            <label>
              Reason for access
              <textarea required minLength={5} maxLength={1000} rows={3} value={form.reason} onChange={(event) => update('reason', event.target.value)} placeholder="For example: approved caretaker coverage at Taveta Town" />
            </label>
            <div className={styles.permissionPreview}>
              <strong>Access preview</strong>
              <span>{selectedRole?.displayName || 'Select a role'} · {selectedScope?.displayName || 'Select a property'}</span>
              <small>Access is checked on the server for every request. Identity Administrator access is not included.</small>
            </div>
            <div className={styles.formActions}>
              <button type="button" className={styles.secondaryButton} onClick={() => { setAssignmentTarget(null); setForm(EMPTY_FORM); }}>Cancel</button>
              <button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? 'Saving…' : assignmentTarget ? 'Assign role' : 'Create invitation'}</button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.directory} aria-labelledby="directory-title">
        <div className={styles.directoryHeader}>
          <div>
            <h2 id="directory-title">Staff directory</h2>
            <p>Access is limited to the sites and roles returned for your account.</p>
          </div>
          <button type="button" className={styles.secondaryButton} onClick={load} disabled={loading}>Refresh</button>
        </div>
        <div className={styles.filters}>
          <label className={styles.searchLabel}>Search<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, email, or role" /></label>
          <label>Property scope<select value={propertyFilter} onChange={(event) => setPropertyFilter(event.target.value)}><option value="">All permitted sites</option>{(options.scopes || []).map((scope) => <option key={scope.scopeKey} value={scope.scopeKey}>{scope.displayName}</option>)}</select></label>
        </div>
        {loading ? <p className={styles.empty}>Loading staff…</p> : visibleStaff.length === 0 ? <p className={styles.empty}>No staff match this search.</p> : (
          <div className={styles.tableWrap}>
            <table>
              <thead><tr><th>Name</th><th>Role</th><th>Property</th><th>Status</th><th><span className={styles.srOnly}>Actions</span></th></tr></thead>
              <tbody>
                {visibleStaff.map((person) => (
                  <tr key={`${person.principalId}-${person.assignmentId}`}>
                    <td><strong>{person.displayName || 'Staff member'}</strong><small>{person.email || ''}</small></td>
                    <td>{person.roleLabel}</td>
                    <td>{person.scopeName}</td>
                    <td><span className={`${styles.status} ${person.status === 'active' ? styles.active : styles.pending}`}>{person.status}</span></td>
                    <td className={styles.rowActions}>
                      {options.canAssign && person.status === 'active' && <button type="button" className={styles.textButton} onClick={() => startAssignment(person)}>Assign role</button>}
                      {options.canSuspend && person.status === 'active' && <button type="button" className={styles.dangerButton} onClick={() => suspend(person)}>Suspend</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
