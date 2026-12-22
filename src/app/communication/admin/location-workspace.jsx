'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Plus, Save, X } from 'lucide-react';
import styles from '../communication.module.css';

const emptyForm = { slug: '', name: '', town: '', ssid: '' };

function makeSlug(value) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
}

export default function LocationWorkspace({ locations, canManage }) {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function change(name, value) {
    setForm((current) => {
      const next = { ...current, [name]: value };
      if (name === 'name' && !slugTouched && !editingId) next.slug = makeSlug(value);
      return next;
    });
    if (name === 'slug') setSlugTouched(true);
  }

  function startEdit(site) {
    setEditingId(site.id);
    setSlugTouched(true);
    setForm({ slug: site.slug, name: site.name, town: site.town, ssid: site.ssid });
    setMessage(''); setError('');
  }

  function resetForm() {
    setEditingId(''); setSlugTouched(false); setForm(emptyForm);
  }

  async function save(event) {
    event.preventDefault();
    setMessage(''); setError(''); setBusy(true);
    try {
      const response = await fetch(editingId ? `/api/communication/locations/${editingId}` : '/api/communication/locations', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { action: 'update-details', name: form.name, town: form.town, ssid: form.ssid } : form),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Hotspot site could not be saved.');
      setMessage(payload.note || (editingId ? 'Site details updated.' : 'Site saved as planned.'));
      resetForm();
      router.refresh();
    } catch (requestError) {
      setError(requestError.message || 'Hotspot site could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.adminSection} id="locations">
    <div className={styles.adminSectionHead}><div><h2>Hotspot sites and SSIDs</h2><p>Each record represents one captive-portal site/SSID. Add a separate record for future variants such as Taveta Connect 1, 2 or 3.</p></div><MapPin size={18} color="#9a7740" /></div>
    {canManage && <form className={styles.packageForm} onSubmit={save}>
      <label>Site name<input value={form.name} onChange={(event) => change('name', event.target.value)} maxLength={60} required placeholder="e.g. Taveta Connect 1" /></label>
      <label>Town<input value={form.town} onChange={(event) => change('town', event.target.value)} maxLength={80} required placeholder="e.g. Taveta" /></label>
      {!editingId && <label>Portal slug<input value={form.slug} onChange={(event) => change('slug', event.target.value)} maxLength={64} pattern="[a-z0-9]+(-[a-z0-9]+)*" required placeholder="e.g. taveta-connect-1" /></label>}
      <label>Exact Wi-Fi SSID<input value={form.ssid} onChange={(event) => change('ssid', event.target.value)} maxLength={32} required placeholder="e.g. Taveta Connect 1" /></label>
      <div className={styles.goLiveChecks}>
        <p>New sites are saved as <b>planned</b>. This does not create router settings, authorize resale, or enable checkout.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="submit" disabled={busy}>{busy ? 'Saving…' : editingId ? <><Save size={13} /> Save site settings</> : <><Plus size={13} /> Add planned site</>}</button>
          {editingId && <button type="button" className={styles.packageToggle} onClick={resetForm} disabled={busy}><X size={13} /> Cancel</button>}
        </div>
      </div>
    </form>}
    {message && <p className={styles.adminNotice} role="status">{message}</p>}
    {error && <p className={styles.adminLoginError} role="alert">{error}</p>}
    <div style={{ overflowX: 'auto' }}><table className={styles.siteTable}><thead><tr><th>SITE</th><th>TOWN</th><th>SSID</th><th>PORTAL SLUG</th><th>STATUS</th>{canManage && <th>ACTION</th>}</tr></thead><tbody>
      {locations.length === 0 && <tr><td colSpan={canManage ? 6 : 5}>No configured sites are available to this staff account.</td></tr>}
      {locations.map((site) => <tr key={site.id}><td>{site.name}</td><td>{site.town}</td><td>{site.ssid}</td><td><code>{site.slug}</code></td><td>{site.status}</td>{canManage && <td><button className={styles.packageToggle} type="button" disabled={busy || site.status === 'live'} title={site.status === 'live' ? 'Suspend the site before changing its identity.' : ''} onClick={() => startEdit(site)}>Edit settings</button></td>}</tr>)}
    </tbody></table></div>
  </section>;
}
