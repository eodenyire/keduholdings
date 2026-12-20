'use client';

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import styles from '../communication.module.css';

export default function LocationReadiness({ locations, canGoLive }) {
  const [siteId, setSiteId] = useState('');
  const [checks, setChecks] = useState({ regulatoryApproved: false, upstreamResaleAuthorized: false, networkTested: false });
  const [confirmName, setConfirmName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const site = locations.find((item) => item.id === siteId);

  async function submit(event) {
    event.preventDefault();
    setError(''); setMessage(''); setBusy(true);
    try {
      const response = await fetch(`/api/communication/locations/${siteId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'live', ...checks, confirmLocationName: confirmName }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Location could not be launched.');
      setMessage(`${site?.name || 'Location'} is marked live. Refresh to see the updated service status.`);
      setConfirmName(''); setChecks({ regulatoryApproved: false, upstreamResaleAuthorized: false, networkTested: false });
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }

  if (!canGoLive) return null;
  return <section className={styles.adminSection}>
    <div className={styles.adminSectionHead}><div><h2>Site go-live approval</h2><p>This does not create regulatory approval; an administrator must confirm evidence is already in place.</p></div><ShieldCheck size={18} color="#9a7740" /></div>
    <div className={styles.readinessBox}><h3>All checks must be true before customer sales</h3><p>A site must have the appropriate approvals, written permission to resell the upstream service, and a successful portal-to-payment-to-network test.</p></div>
    <form onSubmit={submit} className={styles.packageForm}>
      <label>Location<select value={siteId} onChange={(event) => { setSiteId(event.target.value); setConfirmName(''); }} required><option value="">Choose a location</option>{locations.filter((item) => item.status !== 'live').map((item) => <option key={item.id} value={item.id}>{item.name} · {item.status}</option>)}</select></label>
      <label>Confirm location name<input value={confirmName} onChange={(event) => setConfirmName(event.target.value)} placeholder={site?.name || 'Exact site name'} required /></label>
      <div className={styles.goLiveChecks}>
        <label><input type="checkbox" checked={checks.regulatoryApproved} onChange={(event) => setChecks((current) => ({ ...current, regulatoryApproved: event.target.checked }))} required /> Required licence and radio approvals are confirmed.</label>
        <label><input type="checkbox" checked={checks.upstreamResaleAuthorized} onChange={(event) => setChecks((current) => ({ ...current, upstreamResaleAuthorized: event.target.checked }))} required /> Written upstream permission for the service being sold is confirmed.</label>
        <label><input type="checkbox" checked={checks.networkTested} onChange={(event) => setChecks((current) => ({ ...current, networkTested: event.target.checked }))} required /> Captive portal, payment verification and network activation passed an end-to-end test.</label>
        <button type="submit" disabled={busy || !site}>{busy ? 'Saving…' : 'Confirm site is ready'}</button>
      </div>
    </form>
    {message && <p className={styles.adminNotice} role="status">{message}</p>}{error && <p className={styles.adminLoginError} role="alert">{error}</p>}
  </section>;
}
