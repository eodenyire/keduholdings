'use client';

import { useState } from 'react';
import { Check, ShieldCheck, UserPlus, Users } from 'lucide-react';
import styles from './demo-role-management.module.css';

const ROLE_OPTIONS = [
  'Group owner',
  'Platform administrator',
  'Finance controller',
  'Procurement officer',
  'Site manager',
  'Cashier',
  'Stock clerk',
  'Auditor',
  'Supplier',
  'Customer',
  'Business partner',
];

const SCOPE_OPTIONS = [
  'Group · Taveta',
  'General Shop · Chala',
  'Hardware · Chala',
  'Swahili Threads · Taveta',
  'Supplier portal',
  'Customer portal',
  'Partner workspace',
];

function statusTone(status) {
  if (status === 'Active') return 'is-positive';
  if (status === 'Invitation pending' || status === 'Review due') return 'is-pending';
  return '';
}

export default function DemoRoleManagement({ users, events, onUpdate, onStatusChange, onInvite, onCancelInvite }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Site manager');
  const [scope, setScope] = useState('General Shop · Chala');
  const [error, setError] = useState('');

  function prepareIdentity(event) {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Enter a display name with at least two characters.');
      return;
    }
    onInvite({ name: cleanName, role, site: scope });
    setName('');
    setRole('Site manager');
    setScope('General Shop · Chala');
    setError('');
  }

  return <div className={styles.dashboardGrid}>
    <section className={`os-panel os-wide-panel ${styles.register}`} aria-labelledby="os-demo-access-title">
      <div className="os-panel-head">
        <div><h2 id="os-demo-access-title">Demo user access register</h2><p>Edit fictional role and scope assignments for this browser preview.</p></div>
        <span className="os-panel-count">{users.length} identities</span>
      </div>

      <div className={styles.demoNotice} role="note"><ShieldCheck size={17} /><p><strong>Demo simulation only.</strong> Changes are stored in this browser. They do not create accounts, send invitations or change sign-in permissions.</p></div>

      <form className={styles.inviteForm} onSubmit={prepareIdentity}>
        <div className={styles.formHeading}><span className={styles.formIcon}><UserPlus size={16} /></span><div><h3>Add a fictional identity</h3><p>This creates a local sample row marked “Invitation pending”. No email is collected or sent.</p></div></div>
        <div className={styles.formFields}>
          <label>Display name<input aria-label="New demo identity name" value={name} onChange={(event) => setName(event.target.value)} maxLength={70} placeholder="e.g. Demo procurement reviewer" required /></label>
          <label>Role<select aria-label="New demo identity role" value={role} onChange={(event) => setRole(event.target.value)}>{ROLE_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></label>
          <label>Scope<select aria-label="New demo identity scope" value={scope} onChange={(event) => setScope(event.target.value)}>{SCOPE_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></label>
          <button className="os-button os-button-navy" type="submit">Add to demo register <UserPlus size={14} /></button>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>

      <div className="os-table-wrap"><table className={`os-table ${styles.accessTable}`}>
        <thead><tr><th>Identity</th><th>Demo role</th><th>Assigned scope</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{users.map((item) => {
          const isInvitation = item.status === 'Invitation pending';
          return <tr key={item.id}>
            <td><strong>{item.name}</strong><small>{item.id}</small></td>
            <td><label className={styles.srOnly} htmlFor={`demo-role-${item.id}`}>Role for {item.name}</label><select id={`demo-role-${item.id}`} aria-label={`Role for ${item.name}`} value={item.role} onChange={(event) => onUpdate(item.id, 'role', event.target.value)}>{ROLE_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></td>
            <td><label className={styles.srOnly} htmlFor={`demo-scope-${item.id}`}>Scope for {item.name}</label><select id={`demo-scope-${item.id}`} aria-label={`Scope for ${item.name}`} value={item.site} onChange={(event) => onUpdate(item.id, 'site', event.target.value)}>{SCOPE_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></td>
            <td><span className={`os-status ${statusTone(item.status)}`}><i />{item.status}</span></td>
            <td><button className="os-table-action" type="button" onClick={() => isInvitation ? onCancelInvite(item.id) : onStatusChange(item.id)}>{isInvitation ? 'Cancel demo invite' : item.status === 'Suspended' ? 'Restore' : 'Suspend'}</button></td>
          </tr>;
        })}</tbody>
      </table></div>
    </section>

    <section className="os-panel" aria-labelledby="os-demo-audit-title">
      <div className="os-panel-head"><div><h2 id="os-demo-audit-title">Demo access activity</h2><p>Local sample audit feed</p></div><ShieldCheck size={17} /></div>
      <div className="os-activity-list">{events.map((item, index) => <div className="os-activity-item" key={`${item}-${index}`}><span className="os-activity-dot"><Check size={12} /></span><p>{item}<small>Demo activity · {index * 16 + 5} min ago</small></p></div>)}</div>
      <div className={styles.auditNote}><Users size={15} /> No real identity provider, employee directory or durable audit log is connected.</div>
    </section>
  </div>;
}
