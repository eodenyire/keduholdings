'use client';

import { useEffect, useState } from 'react';
import { Check, PackagePlus } from 'lucide-react';
import styles from '../communication.module.css';

const initialForm = { name: '', locationIds: [], serviceType: 'hotspot', priceKes: '', durationMinutes: '', dataLimitMb: '', downloadMbps: '', uploadMbps: '' };

export default function AdminWorkspace({ locations, canManage }) {
  const [packages, setPackages] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadPackages() {
    try {
      const response = await fetch('/api/communication/packages', { cache: 'no-store' });
      const payload = await response.json();
      if (response.ok) setPackages(payload.packages || []);
    } catch { /* Keep the page available and surface the setup notice below. */ }
  }
  useEffect(() => {
    let active = true;
    fetch('/api/communication/packages', { cache: 'no-store' })
      .then(async (response) => ({ response, payload: await response.json() }))
      .then(({ response, payload }) => {
        if (active && response.ok) setPackages(payload.packages || []);
      })
      .catch(() => { /* Keep the page available and surface the setup notice below. */ });
    return () => { active = false; };
  }, []);

  function change(name, value) { setForm((current) => ({ ...current, [name]: value })); }

  async function createPackage(event) {
    event.preventDefault();
    setError(''); setMessage(''); setBusy(true);
    try {
      const response = await fetch('/api/communication/packages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Package could not be saved.');
      setMessage(payload.note || 'Package saved as a draft.'); setForm(initialForm); await loadPackages();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  async function togglePackage(item) {
    setError(''); setMessage('');
    try {
      const response = await fetch(`/api/communication/packages/${item.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !item.active }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Package status could not be changed.');
      setMessage(item.active ? 'Package paused.' : 'Package activated for the live location.'); await loadPackages();
    } catch (requestError) { setError(requestError.message); }
  }

  return <section className={styles.adminSection} id="packages">
    <div className={styles.adminSectionHead}><div><h2>Package catalogue</h2><p>Apply one package definition to selected SSIDs. Each copy starts as a draft and must be explicitly activated per live site.</p></div><PackagePlus size={18} color="#9a7740" /></div>
    {canManage && <form className={styles.packageForm} onSubmit={createPackage}>
      <label>Package name<input value={form.name} onChange={(event) => change('name', event.target.value)} placeholder="e.g. Daily Wi-Fi" required maxLength={60} /></label>
      <fieldset className={styles.goLiveChecks}><legend>Sites / SSIDs</legend>{locations.length === 0 && <p>No sites are available to this staff account.</p>}{locations.map((site) => <label key={site.id}><input type="checkbox" checked={form.locationIds.includes(site.id)} onChange={(event) => setForm((current) => ({ ...current, locationIds: event.target.checked ? [...current.locationIds, site.id] : current.locationIds.filter((id) => id !== site.id) }))} /> {site.name} · {site.ssid} · {site.status}</label>)}</fieldset>
      <label>Service type<select value={form.serviceType} onChange={(event) => change('serviceType', event.target.value)}><option value="hotspot">Public hotspot</option><option value="home_broadband">Home broadband</option><option value="office_broadband">Office broadband</option></select></label>
      <label>Price (KES)<input type="number" min="1" step="1" value={form.priceKes} onChange={(event) => change('priceKes', event.target.value)} required placeholder="Price set by Kedu" /></label>
      <label>Duration (minutes)<input type="number" min="1" step="1" value={form.durationMinutes} onChange={(event) => change('durationMinutes', event.target.value)} placeholder="Optional" /></label>
      <label>Data cap (MB)<input type="number" min="1" step="1" value={form.dataLimitMb} onChange={(event) => change('dataLimitMb', event.target.value)} placeholder="Optional" /></label>
      <label>Download (Mbps)<input type="number" min="0.1" step="0.1" value={form.downloadMbps} onChange={(event) => change('downloadMbps', event.target.value)} placeholder="Optional" /></label>
      <label>Upload (Mbps)<input type="number" min="0.1" step="0.1" value={form.uploadMbps} onChange={(event) => change('uploadMbps', event.target.value)} placeholder="Optional" /></label>
      <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save draft package'}</button>
    </form>}
    {message && <p className={styles.adminNotice} role="status">{message}</p>}{error && <p className={styles.adminLoginError} role="alert">{error}</p>}
    <div style={{ overflowX: 'auto' }}><table className={styles.packageTable}><thead><tr><th>PACKAGE</th><th>LOCATION</th><th>SERVICE</th><th>PRICE</th><th>STATUS</th>{canManage && <th>ACTION</th>}</tr></thead><tbody>
      {packages.length === 0 && <tr><td colSpan={canManage ? 6 : 5}>No packages configured. Add approved packages after confirming the location and price.</td></tr>}
      {packages.map((item) => { const location = Array.isArray(item.location) ? item.location[0] : item.location; const canActivate = location?.status === 'live'; return <tr key={item.id}><td>{item.name}</td><td>{location?.name || '—'}</td><td>{item.service_type.replaceAll('_', ' ')}</td><td>KES {Number(item.price_kes).toLocaleString('en-KE')}</td><td>{item.active ? 'Active' : 'Draft'}</td>{canManage && <td><button className={styles.packageToggle} type="button" disabled={!item.active && !canActivate} title={!canActivate ? 'Location must be live first' : ''} onClick={() => togglePackage(item)}>{item.active ? 'Pause' : canActivate ? <><Check size={11} /> Activate</> : 'Site not live'}</button></td>}</tr>; })}
    </tbody></table></div>
  </section>;
}
