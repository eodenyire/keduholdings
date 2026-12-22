'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, CircleDashed, LoaderCircle, MapPin, ShieldCheck, Wifi } from 'lucide-react';
import styles from '../communication.module.css';

const places = [
  { slug: 'chala', name: 'Chala', ssid: 'Chala Connect' },
  { slug: 'taveta', name: 'Taveta', ssid: 'Taveta Connect' },
  { slug: 'wundanyi', name: 'Wundanyi', ssid: 'Wundanyi Connect' },
  { slug: 'voi', name: 'Voi', ssid: 'Voi Connect' },
  { slug: 'mwatate', name: 'Mwatate', ssid: 'Mwatate Connect' },
];

function normalizePhone(value) {
  const digits = value.replace(/\D/g, '');
  const phone = digits.startsWith('0') ? `254${digits.slice(1)}` : digits.startsWith('254') ? digits : '';
  return /^254[17]\d{8}$/.test(phone) ? phone : null;
}

export default function ConnectPortalPage({ searchParams }) {
  const params = use(searchParams);
  const requestedSite = Array.isArray(params?.site) ? params.site[0] : params?.site;
  const requestedSsid = Array.isArray(params?.ssid) ? params.ssid[0] : params?.ssid;
  const [site, setSite] = useState(() => places.some((item) => item.slug === requestedSite) ? requestedSite : 'chala');
  const [phone, setPhone] = useState('');
  const [packages, setPackages] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [payment, setPayment] = useState(null);
  const [status, setStatus] = useState(null);
  const ssidFromQuery = requestedSsid || '';
  const phoneValid = useMemo(() => normalizePhone(phone), [phone]);
  const place = places.find((item) => item.slug === site) || places[0];
  const available = packages.filter((item) => item.location?.slug === site);

  useEffect(() => {
    let active = true;
    fetch('/api/connect/packages', { cache: 'no-store' })
      .then(async (response) => ({ response, payload: await response.json() }))
      .then(({ response, payload }) => {
        if (active && response.ok) setPackages(payload.packages || []);
      })
      .catch(() => { if (active) setPackages([]); })
      .finally(() => { if (active) setCatalogLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!payment?.paymentId || !payment?.pollToken || ['active', 'failed', 'cancelled', 'review_required'].includes(status?.status)) return undefined;
    let stopped = false;
    const poll = async () => {
      try {
        const response = await fetch(`/api/connect/status/${payment.paymentId}?token=${encodeURIComponent(payment.pollToken)}`, { cache: 'no-store' });
        const payload = await response.json();
        if (!stopped && response.ok) setStatus(payload);
      } catch { /* Keep the pending state; the customer can retry the status check. */ }
    };
    poll();
    const timer = window.setInterval(poll, 3000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [payment, status?.status]);

  async function beginPayment(event) {
    event.preventDefault();
    setError('');
    if (!phoneValid) return setError('Enter a valid Kenyan mobile number, such as 0712 345 678.');
    if (!selected) return setError('Select an available package first.');
    setBusy(true);
    try {
      const response = await fetch('/api/connect/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneValid, packageId: selected, locationId: available.find((item) => item.id === selected)?.location?.id, idempotencyKey: crypto.randomUUID() }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Payment could not be started.');
      setPayment(payload);
      setStatus({ status: 'stk_pending', message: payload.message });
    } catch (requestError) {
      setError(requestError.message || 'Payment could not be started.');
    } finally {
      setBusy(false);
    }
  }

  const live = available.length > 0;
  const terminal = ['active', 'failed', 'cancelled', 'review_required'].includes(status?.status);

  return <main className={styles.portalPage}>
    <header className={styles.portalHeader}><Link href="/businesses/kedu-connect" className={styles.portalBack}><ArrowLeft size={16} /> Kedu Connect</Link><span className={styles.secureMark}><ShieldCheck size={15} /> Secure payment flow</span></header>
    <section className={styles.portalCard}>
      <div className={styles.portalBrand}><span className={styles.portalIcon}><Wifi size={22} /></span><div><span>KEDU CONNECT</span><small>COMMUNITY INTERNET</small></div></div>
      <div className={styles.portalIntro}><div className={styles.eyebrow}><span /> CUSTOMER WI-FI PORTAL</div><h1>Get connected<br /><em>with Kedu Connect.</em></h1><p>Choose the location and available internet package. M-PESA payment requests are approved on your phone.</p></div>
      <div className={styles.portalSite}><div><small>YOU ARE JOINING</small><b>{ssidFromQuery || place.ssid}</b></div><label htmlFor="site-picker">Location<select id="site-picker" value={site} onChange={(event) => { setSite(event.target.value); setSelected(''); setStatus(null); setPayment(null); }}><option value="chala">Chala</option><option value="taveta">Taveta</option><option value="wundanyi">Wundanyi</option><option value="voi">Voi</option><option value="mwatate">Mwatate</option></select></label></div>

      {!live && catalogLoaded && !status && <div className={styles.portalUnavailable}><CircleDashed size={20} /><div><b>Service is not available for purchase here yet.</b><p>Kedu Connect is preparing this network location. No payment will be requested. Check back after launch details are announced.</p></div></div>}
      {live && !status && <form onSubmit={beginPayment} className={styles.portalForm}>
        <label className={styles.phoneLabel}>M-PESA mobile number<input inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="0712 345 678" required aria-describedby="phone-help" /><small id="phone-help">Enter the number that should receive the STK Push.</small></label>
        <div className={styles.packageLabel}>Choose a package</div>
        <div className={styles.packageGrid}>{available.map((item) => <button type="button" key={item.id} className={`${styles.packageOption} ${selected === item.id ? styles.packageSelected : ''}`} onClick={() => setSelected(item.id)} aria-pressed={selected === item.id}><span>{item.name}</span><b>KES {Number(item.price_kes).toLocaleString('en-KE')}</b><small>{item.duration_minutes ? `${item.duration_minutes >= 1440 ? `${Math.round(item.duration_minutes / 1440)} day(s)` : `${item.duration_minutes} min`}` : item.data_limit_mb ? `${item.data_limit_mb} MB` : item.service_type}</small></button>)}</div>
        <button className={styles.payButton} type="submit" disabled={busy || !selected || !phoneValid}>{busy ? <><LoaderCircle className={styles.spin} size={16} /> Requesting M-PESA…</> : <>Continue to M-PESA <ArrowRight size={17} /></>}</button>
        {error && <p className={styles.formError} role="alert">{error}</p>}
        <p className={styles.pinNotice}>Kedu Connect will never ask for your M-PESA PIN on this website. Approve the request only on your phone.</p>
      </form>}
      {status && <div className={styles.paymentStatus} aria-live="polite">
        <span className={`${styles.statusIcon} ${status.status === 'active' ? styles.statusSuccess : ''}`}>{status.status === 'active' ? <CheckCircle2 size={24} /> : status.status === 'review_required' ? <AlertCircle size={24} /> : <LoaderCircle className={!terminal ? styles.spin : ''} size={23} />}</span>
        <small>{status.status === 'active' ? 'CONNECTED' : status.status === 'paid_awaiting_network' ? 'PAYMENT VERIFIED' : status.status === 'review_required' ? 'STAFF REVIEW' : status.status === 'failed' || status.status === 'cancelled' ? 'PAYMENT NOT COMPLETED' : 'CHECK YOUR PHONE'}</small>
        <h2>{status.status === 'active' ? 'You’re connected.' : status.status === 'paid_awaiting_network' ? 'Payment received.' : status.status === 'review_required' ? 'We’re reviewing this request.' : status.status === 'failed' || status.status === 'cancelled' ? 'No package was activated.' : 'Approve the M-PESA prompt.'}</h2>
        <p>{status.message}</p>
        {status.receipt && <div className={styles.receipt}>M-PESA receipt <b>{status.receipt}</b></div>}
        {terminal && status.status === 'review_required' && <div className={styles.receipt}>Support reference <b>{payment?.paymentId}</b></div>}
        {status.status === 'paid_awaiting_network' && <p className={styles.activationNote}>Your payment is verified. The network is completing activation; do not pay again.</p>}
        {terminal && status.status === 'review_required' && <p className={styles.activationNote}>Do not submit another payment. Call Kedu Connect support at <a href="tel:+254115036535">0115 036 535</a> and share the reference above.</p>}
        {terminal && status.status !== 'active' && <button className={styles.retryButton} type="button" onClick={() => { setPayment(null); setStatus(null); setError(''); }}>Return to packages</button>}
      </div>}
      <div className={styles.portalFooter}><span><MapPin size={13} /> {place.name}, Taita Taveta</span><span>Kedu Holdings</span></div>
    </section>
    <p className={styles.portalDisclaimer}>Service is available only where a location is shown as live and packages are listed. Joining a Wi-Fi network alone does not authorize internet access.</p>
  </main>;
}
