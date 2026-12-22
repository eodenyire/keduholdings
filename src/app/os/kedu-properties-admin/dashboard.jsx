'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Archive, Building2, LogOut, RefreshCw, Save, X } from 'lucide-react';
import styles from '../apartments-admin/admin.module.css';

const TYPES = [
  ['residential', 'Residential'], ['commercial', 'Commercial'], ['land', 'Land'],
  ['mixed_use', 'Mixed use'], ['development', 'Development'], ['other', 'Other'],
];
const STATUSES = [
  ['planned', 'Planned'], ['under_development', 'Under development'], ['operational', 'Operational'], ['other', 'Other'],
];
const blankRecord = () => ({ propertyName: '', propertyType: 'residential', directions: '', description: '', developmentStatus: 'planned', isPublic: false });

let supabaseClient;
function getSupabaseClient() {
  if (!supabaseClient && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    supabaseClient = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

async function postAction(payload) {
  const response = await fetch('/api/kedu-properties/admin', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'The property change could not be saved.');
  return result;
}

function toDraft(record) {
  return {
    id: record.id, propertyName: record.property_name, propertyType: record.property_type,
    directions: record.directions, description: record.description || '',
    developmentStatus: record.development_status, isPublic: record.is_public,
  };
}

export default function KeduPropertiesAdminDashboard({ staff }) {
  const router = useRouter();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState(null);

  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/kedu-properties/admin', { cache: 'no-store', credentials: 'same-origin' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'The Kedu Properties register is unavailable.');
      setRecords(result.records || []);
    } catch (refreshError) {
      setError(refreshError.message || 'The Kedu Properties register is unavailable.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);

  async function save(event) {
    event.preventDefault();
    if (!draft) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await postAction({ action: draft.id ? 'update' : 'create', ...draft });
      setDraft(null);
      setNotice('Kedu Properties portfolio record saved to the database.');
      await refresh();
    } catch (saveError) { setError(saveError.message || 'The property could not be saved.'); }
    finally { setBusy(false); }
  }

  async function archive(record) {
    if (!window.confirm(`Archive ${record.property_name}? It will be removed from active records and public listings, while audit history is retained.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await postAction({ action: 'archive', id: record.id });
      setNotice(`${record.property_name} archived; its audit history is retained.`);
      await refresh();
    } catch (archiveError) { setError(archiveError.message || 'The property could not be archived.'); }
    finally { setBusy(false); }
  }

  async function signOut() {
    const client = getSupabaseClient();
    if (client) await client.auth.signOut();
    router.replace('/os/kedu-properties-admin/login');
    router.refresh();
  }

  const setField = (field, value) => setDraft((current) => ({
    ...current,
    [field]: value,
    ...(field === 'developmentStatus' && value !== 'operational' ? { isPublic: false } : {}),
  }));

  return <main className={styles.dashboard}>
    <header className={styles.topbar}>
      <Link className={styles.brandLockupSmall} href="/" aria-label="Kedu Holdings"><span className={styles.brandMark} aria-hidden="true">K</span><span>KEDU <small>PROPERTIES</small></span></Link>
      <div className={styles.topbarRight}><span className={styles.roleBadge}>{staff.role.replaceAll('_', ' ')}</span><span className={styles.loginDescription}>{staff.displayName}</span><button className={styles.signOutButton} type="button" onClick={signOut}><LogOut size={14} /> Sign out</button></div>
    </header>
    <div className={styles.dashboardContent}>
      <section className={styles.pageHeading}><div><p className={styles.eyebrow}>PRIVATE PORTFOLIO REGISTER</p><h1>Kedu Properties</h1><p>Manage portfolio property records separately from the Kedu Apartments rental inventory. Records are private by default; only operational records explicitly marked public appear in the public portfolio listing.</p></div><button className={styles.secondaryButton} type="button" onClick={refresh} disabled={loading}><RefreshCw size={14} /> Refresh</button></section>
      <div className={styles.notice}><strong>Separate data source:</strong> this register does not copy or replace Apartments property, room, rent, or occupancy records. No portfolio facts are pre-seeded.</div>
      {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}
      {notice && <div className={styles.notice} role="status">{notice}</div>}
      {loading ? <div className={styles.loadingState}>Loading protected Kedu Properties records…</div> : <section className={styles.panel}>
        <div className={styles.panelHeader}><div><h2><Building2 size={16} /> Portfolio records</h2><p>{records.length} records, including archived history</p></div><button className={styles.primaryButton} type="button" onClick={() => setDraft(blankRecord())} disabled={busy}>Add property record</button></div>
        <div className={styles.propertyGrid}>
          {records.map((record) => <article className={styles.propertyCard} key={record.id}>
            <div className={styles.panelHeader}><h3>{record.property_name}</h3><span className={`${styles.pill} ${record.is_active ? '' : styles.pillArchived}`}>{record.is_active ? (record.is_public ? 'Public' : 'Private') : 'Archived'}</span></div>
            <p className={styles.propertyAddress}>{record.directions}</p>
            <p className={styles.metricHint}>{TYPES.find(([value]) => value === record.property_type)?.[1] || record.property_type} · {STATUSES.find(([value]) => value === record.development_status)?.[1] || record.development_status}</p>
            {record.description && <p className={styles.metricHint}>{record.description}</p>}
            {record.is_active && <div className={styles.formActions}><button className={styles.compactButton} type="button" onClick={() => setDraft(toDraft(record))} disabled={busy}>Edit</button><button className={styles.dangerButton} type="button" onClick={() => archive(record)} disabled={busy}><Archive size={12} /> Archive</button></div>}
          </article>)}
          {!records.length && <div className={styles.emptyState}>No portfolio property records are registered.</div>}
        </div>
      </section>}
      {draft && <section className={styles.panel} style={{ marginTop: 15 }}>
        <div className={styles.panelHeader}><div><h2>{draft.id ? 'Edit property record' : 'Register property'}</h2><p>Save confirmed portfolio details. Do not include unverified claims.</p></div><button className={styles.signOutButton} type="button" onClick={() => setDraft(null)} aria-label="Close editor"><X size={15} /></button></div>
        <form onSubmit={save}>
          <div className={styles.formGrid}>
            <div className={styles.field}><label htmlFor="property-name">Property name</label><input id="property-name" maxLength="120" required value={draft.propertyName} onChange={(event) => setField('propertyName', event.target.value)} /></div>
            <div className={styles.field}><label htmlFor="property-type">Type / use</label><select id="property-type" value={draft.propertyType} onChange={(event) => setField('propertyType', event.target.value)}>{TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            <div className={`${styles.field} ${styles.fieldFull}`}><label htmlFor="property-directions">Location / directions</label><input id="property-directions" maxLength="500" required value={draft.directions} onChange={(event) => setField('directions', event.target.value)} /></div>
            <div className={styles.field}><label htmlFor="property-status">Development status</label><select id="property-status" value={draft.developmentStatus} onChange={(event) => setField('developmentStatus', event.target.value)}>{STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            <div className={styles.field}><label htmlFor="property-public">Public listing</label><select id="property-public" value={String(draft.isPublic)} disabled={draft.developmentStatus !== 'operational'} onChange={(event) => setField('isPublic', event.target.value === 'true')}><option value="false">Private</option><option value="true">Public</option></select></div>
            <div className={`${styles.field} ${styles.fieldFull}`}><label htmlFor="property-description">Description</label><textarea id="property-description" maxLength="3000" value={draft.description} onChange={(event) => setField('description', event.target.value)} /></div>
          </div>
          <div className={styles.formActions}><button className={styles.primaryButton} type="submit" disabled={busy}><Save size={14} /> Save record</button><button className={styles.secondaryButton} type="button" onClick={() => setDraft(null)}>Cancel</button></div>
        </form>
      </section>}
      <p className={styles.footerNote}>Access requires an active account in `kedu_properties_staff_access`. Archive rather than delete so the audit trail remains available.</p>
    </div>
  </main>;
}
