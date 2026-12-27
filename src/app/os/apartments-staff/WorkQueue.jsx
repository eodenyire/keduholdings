'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import styles from './staff.module.css';

const taskRole = { maintenance: 'apartments_caretaker', cleaning_turnover: 'apartments_cleaner', security_patrol: 'apartments_security' };
const taskLabels = { maintenance: 'Maintenance', cleaning_turnover: 'Cleaning / turnover', security_patrol: 'Security patrol' };
async function call(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error?.message || 'The work action could not be completed.');
  return result;
}

export default function WorkQueue() {
  const [data, setData] = useState({ workItems: [], incidents: [], scopes: [], incidentScopes: [], canCreateWork: false, canReportIncident: false });
  const [staff, setStaff] = useState([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [page, setPage] = useState(1);
  const [incidentPage, setIncidentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [taskType, setTaskType] = useState('maintenance');
  const [scopeKey, setScopeKey] = useState('');
  const [assignee, setAssignee] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [checklistText, setChecklistText] = useState('');
  const [priority, setPriority] = useState('normal');
  const [dueAt, setDueAt] = useState('');
  const [incidentScope, setIncidentScope] = useState('');
  const [incidentType, setIncidentType] = useState('safety');
  const [severity, setSeverity] = useState('medium');
  const [summary, setSummary] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [immediateAction, setImmediateAction] = useState('');
  const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString().slice(0, 16));

  const refresh = useCallback(async () => {
    setError(''); setLoading(true);
    try {
      const result = await call(`/api/os/apartments/v1/work?page=${page}&incidentPage=${incidentPage}`);
      setData(result);
      setScopeKey((current) => result.scopes?.some((scope) => scope.key === current) ? current : result.scopes?.[0]?.key || '');
      setIncidentScope((current) => result.incidentScopes?.some((scope) => scope.key === current) ? current : result.incidentScopes?.[0]?.key || '');
    } catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, [incidentPage, page]);

  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 100); return () => window.clearTimeout(timer); }, [refresh]);

  useEffect(() => {
    if (!data.canCreateWork) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await call(`/api/os/apartments/v1/staff?page=1&pageSize=100&q=${encodeURIComponent(staffSearch)}`);
        if (!cancelled) {
          const allowed = (result.staff || []).filter((person) => person.roleKey === taskRole[taskType]
            && (person.scopeKey === scopeKey || scopeKey.startsWith(`${person.scopeKey}.`)));
          setStaff(allowed);
          if (!allowed.some((person) => person.principalId === assignee)) setAssignee(allowed[0]?.principalId || '');
        }
      } catch { if (!cancelled) setStaff([]); }
    }, 200);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [assignee, data.canCreateWork, scopeKey, staffSearch, taskType]);

  async function submitWork(event) {
    event.preventDefault(); setError(''); setNotice('');
    const checklist = checklistText.split('\n').map((line, index) => line.trim()).filter(Boolean).map((label, index) => ({ id: `step-${index + 1}`, label, completed: false }));
    if (!scopeKey || !assignee || title.trim().length < 3) { setError('Choose a mapped property, a worker with the matching Identity role, and a title.'); return; }
    setBusy(true);
    try {
      await call('/api/os/apartments/v1/work', { method: 'POST', body: JSON.stringify({ action: 'create_work_item', scopeKey, taskType, assigneePrincipalId: assignee, title, instructions, checklist, priority, dueAt: dueAt ? new Date(dueAt).toISOString() : null, reason: 'Manager created a scoped work assignment.' }) });
      setNotice('Work item assigned. The assigned worker can see it in their Identity work queue.');
      setTitle(''); setInstructions(''); setChecklistText(''); setDueAt('');
      await refresh();
    } catch (submitError) { setError(submitError.message); }
    finally { setBusy(false); }
  }

  async function submitIncident(event) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try {
      await call('/api/os/apartments/v1/work', { method: 'POST', body: JSON.stringify({ action: 'report_incident', scopeKey: incidentScope, incidentType, severity, summary, locationDetail, immediateAction, occurredAt: new Date(occurredAt).toISOString(), reason: 'Security staff recorded an operational incident.' }) });
      setNotice('Incident recorded with an append-only audit event.');
      setSummary(''); setLocationDetail(''); setImmediateAction('');
      await refresh();
    } catch (submitError) { setError(submitError.message); }
    finally { setBusy(false); }
  }

  async function update(item, action, checklist) {
    setError(''); setNotice(''); setBusy(true);
    if (action === 'cancel' && !window.confirm('Cancel this work item? This action will be recorded in the audit trail.')) { setBusy(false); return; }
    const note = action === 'complete' ? window.prompt('Completion note (optional):') : undefined;
    if (action === 'complete' && note === null) { setBusy(false); return; }
    const reasons = { accept: 'Staff accepted assigned work.', start: 'Staff started assigned work.', complete: 'Staff completed assigned work.', cancel: 'Authorized manager cancelled assigned work.', checklist: 'Staff updated the work checklist.' };
    try {
      await call(`/api/os/apartments/v1/work/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: JSON.stringify({ action, completionNote: note || '', checklist, reason: reasons[action] }) });
      setNotice('Work item updated.');
      await refresh();
    } catch (updateError) { setError(updateError.message); }
    finally { setBusy(false); }
  }

  const tasks = useMemo(() => data.workItems || [], [data.workItems]);
  return <>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {notice && <p className={styles.success} role="status">{notice}</p>}
    <section className={styles.card}>
      <div className={styles.cardHeading}><div><h2>Work queue</h2><p>Tasks are limited to your active Identity role, assigned worker, and property scope. No booking, customer-contact, or finance fields are returned here.</p></div><button type="button" className={styles.secondary} disabled={loading} onClick={refresh}>Refresh</button></div>
      {loading ? <p className={styles.empty}>Loading authorized work…</p> : tasks.length === 0 ? <p className={styles.empty}>No work items are assigned in your authorized scope.</p> : <div className={styles.taskList}>{tasks.map((item) => <article className={styles.taskCard} key={item.id}>
        <div className={styles.taskHeading}><div><p className={styles.kicker}>{item.scopeName} · {taskLabels[item.task_type] || item.task_type}</p><h3>{item.title}</h3></div><span className={styles.taskMeta}>{item.priority} · {item.status.replace('_', ' ')}</span></div>
        {item.instructions && <p>{item.instructions}</p>}
        {item.due_at && <p className={styles.taskMeta}>Due {new Date(item.due_at).toLocaleString()}</p>}
        {Array.isArray(item.checklist) && item.checklist.length > 0 && <div className={styles.checklist}><strong>Checklist</strong>{item.checklist.map((step) => <label key={step.id}><input type="checkbox" checked={step.completed === true} disabled={busy || !item.canUpdate || !['accepted', 'in_progress'].includes(item.status)} onChange={(event) => update(item, 'checklist', item.checklist.map((row) => row.id === step.id ? { ...row, completed: event.target.checked } : row))} />{step.label}</label>)}</div>}
        {item.completion_note && <p><strong>Completion note:</strong> {item.completion_note}</p>}
        <div className={styles.taskActions}>
          {item.canUpdate && item.status === 'assigned' && <button type="button" className={styles.secondary} disabled={busy} onClick={() => update(item, 'accept')}>Accept</button>}
          {item.canUpdate && ['assigned', 'accepted'].includes(item.status) && <button type="button" className={styles.primary} disabled={busy} onClick={() => update(item, 'start')}>Start work</button>}
          {item.canUpdate && item.status === 'in_progress' && <button type="button" className={styles.primary} disabled={busy || (item.checklist || []).some((step) => !step.completed)} onClick={() => update(item, 'complete')}>Complete</button>}
          {item.canManage && ['assigned', 'accepted', 'in_progress'].includes(item.status) && <button type="button" className={styles.danger} disabled={busy} onClick={() => update(item, 'cancel')}>Cancel</button>}
        </div>
      </article>)}</div>}
      <div className={styles.pagination}><span>{data.pagination?.total || 0} work items · page {data.pagination?.page || 1}</span><div><button type="button" className={styles.secondary} disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><button type="button" className={styles.secondary} disabled={loading || !data.pagination?.hasMore} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>
    </section>

    {data.canCreateWork && <section className={styles.card}><h2>Assign work</h2><p>Only an active Identity caretaker, cleaner, or security officer can receive the matching task type at this site.</p><form className={styles.form} onSubmit={submitWork}>
      <label>Property<select value={scopeKey} onChange={(event) => setScopeKey(event.target.value)} required><option value="">Select a property</option>{(data.scopes || []).map((scope) => <option key={scope.key} value={scope.key}>{scope.name}</option>)}</select></label>
      <label>Work type<select value={taskType} onChange={(event) => setTaskType(event.target.value)}>{Object.entries(taskLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Find assigned staff<input type="search" value={staffSearch} onChange={(event) => setStaffSearch(event.target.value)} placeholder="Search name or work email" /></label>
      <label>Assigned worker<select value={assignee} onChange={(event) => setAssignee(event.target.value)} required><option value="">Select worker</option>{staff.map((person) => <option key={`${person.principalId}:${person.assignmentId}`} value={person.principalId}>{person.displayName || person.email} · {person.scopeName}</option>)}</select></label>
      <label>Task title<input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={160} required /></label>
      <label>Instructions<textarea rows={3} value={instructions} onChange={(event) => setInstructions(event.target.value)} maxLength={2000} placeholder="Operational steps only. Do not include customer contact or finance information." /></label>
      <label>Priority<select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
      <label>Due date (optional)<input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></label>
      <label>Checklist (one step per line)<textarea rows={4} value={checklistText} onChange={(event) => setChecklistText(event.target.value)} maxLength={5000} /></label>
      <button className={styles.primary} disabled={busy || !assignee || !scopeKey || !title.trim()}>{busy ? 'Saving…' : 'Assign work item'}</button>
    </form></section>}

    {data.canReportIncident && <section className={styles.card}><h2>Record a security incident</h2><p>Report operational facts only. Do not enter resident or visitor contact details in this incident form.</p><form className={styles.form} onSubmit={submitIncident}>
      <label>Property<select value={incidentScope} onChange={(event) => setIncidentScope(event.target.value)} required><option value="">Select a property</option>{(data.incidentScopes || []).map((scope) => <option key={scope.key} value={scope.key}>{scope.name}</option>)}</select></label>
      <label>Incident type<select value={incidentType} onChange={(event) => setIncidentType(event.target.value)}>{[['safety','Safety'],['access_control','Access control'],['property_damage','Property damage'],['disturbance','Disturbance'],['suspicious_activity','Suspicious activity'],['other','Other']].map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Severity<select value={severity} onChange={(event) => setSeverity(event.target.value)}>{['low','medium','high','critical'].map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>Occurred at<input type="datetime-local" value={occurredAt} onChange={(event) => setOccurredAt(event.target.value)} required /></label>
      <label>Summary<input value={summary} onChange={(event) => setSummary(event.target.value)} minLength={5} maxLength={500} required /></label>
      <label>Location detail (avoid apartment/resident identifying detail)<input value={locationDetail} onChange={(event) => setLocationDetail(event.target.value)} maxLength={300} /></label>
      <label>Immediate action taken<textarea rows={3} value={immediateAction} onChange={(event) => setImmediateAction(event.target.value)} minLength={1} maxLength={1500} required /></label>
      <button className={styles.primary} disabled={busy || !incidentScope || !summary.trim() || !immediateAction.trim()}>{busy ? 'Saving…' : 'Record incident'}</button>
    </form>
    <h3>Recent incidents in authorized sites</h3>{(data.incidents || []).length ? data.incidents.map((incident) => <div className={styles.inviteRow} key={incident.id}><div><strong>{incident.severity} · {incident.incident_type.replace('_', ' ')}</strong><small>{incident.scopeName} · {new Date(incident.occurred_at).toLocaleString()}</small><span>{incident.summary}</span></div><span>{incident.status.replace('_', ' ')}</span></div>) : <p className={styles.empty}>No incidents to display.</p>}
    <div className={styles.pagination}><span>{data.incidentPagination?.total || 0} incidents · page {data.incidentPagination?.page || 1}</span><div><button type="button" className={styles.secondary} disabled={loading || incidentPage <= 1} onClick={() => setIncidentPage((value) => Math.max(1, value - 1))}>Previous</button><button type="button" className={styles.secondary} disabled={loading || !data.incidentPagination?.hasMore} onClick={() => setIncidentPage((value) => value + 1)}>Next</button></div></div></section>}
  </>;
}
