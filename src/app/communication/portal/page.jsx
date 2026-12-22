'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, CheckCircle2, CircleDashed, LoaderCircle, MapPin, ShieldCheck, Smartphone, Wifi } from 'lucide-react';
import styles from './portal.module.css';

const fallbackPlaces = [
  { slug: 'taveta', name: 'Taveta', ssid: 'Taveta Connect' },
  { slug: 'voi', name: 'Voi', ssid: 'Voi' },
  { slug: 'wundanyi', name: 'Wundanyi', ssid: 'Wundanyi' },
  { slug: 'mwatate', name: 'Mwatate', ssid: 'Mwatate Connect' },
];

const towns = ['Taveta', 'Wundanyi', 'Voi', 'Mwatate'];
const previewOffers = [
  { name: '30-minute pass', duration: '30 minutes', price: 10 },
  { name: 'Full-day pass', duration: '24 hours', price: 40 },
  { name: 'Monthly pass', duration: '30 days', price: 700 },
];
const terminalStatuses = ['active', 'failed', 'cancelled', 'review_required'];
const pendingPaymentKey = 'kedu-connect-pending-payment';
const pendingPaymentTtl = 24 * 60 * 60 * 1000;

function normalizePhone(value) {
  const digits = value.replace(/\D/g, '');
  const phone = digits.startsWith('0') ? `254${digits.slice(1)}` : digits.startsWith('254') ? digits : '';
  return /^254[17]\d{8}$/.test(phone) ? phone : null;
}

function packageLocation(item) {
  return Array.isArray(item?.location) ? item.location[0] : item?.location;
}

function formatCurrency(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `KSh ${amount.toLocaleString('en-KE')}` : 'Price shown at checkout';
}

function formatDuration(item) {
  const duration = Number(item.duration_minutes);
  if (duration >= 43200) return '1 month';
  if (duration >= 1440) return `${Math.round(duration / 1440)} ${Math.round(duration / 1440) === 1 ? 'day' : 'days'}`;
  if (duration > 0) return `${duration} minutes`;
  if (item.data_limit_mb) return `${Number(item.data_limit_mb).toLocaleString('en-KE')} MB`;
  return item.service_type || 'Internet access';
}

function formatSpeed(item) {
  const down = Number(item.download_mbps);
  const up = Number(item.upload_mbps);
  if (down > 0 && up > 0 && down !== up) return `${down} Mbps down · ${up} Mbps up`;
  if (down > 0) return `${down} Mbps`;
  return 'Speed set by this package';
}

function createIdempotencyKey() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function maskPhone(value) {
  const phone = normalizePhone(value);
  return phone ? `+${phone.slice(0, 3)} ••• ••• ${phone.slice(-3)}` : '';
}

export default function ConnectPortalPage({ searchParams }) {
  const params = use(searchParams);
  const requestedSite = Array.isArray(params?.site) ? params.site[0] : params?.site;
  const requestedSsid = Array.isArray(params?.ssid) ? params.ssid[0] : params?.ssid;
  const initialSite = requestedSite || 'taveta';
  const [places, setPlaces] = useState(fallbackPlaces);
  const [site, setSite] = useState(initialSite);
  const [phone, setPhone] = useState('');
  const [packages, setPackages] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogConfigured, setCatalogConfigured] = useState(false);
  const [catalogMessage, setCatalogMessage] = useState('');
  const [catalogError, setCatalogError] = useState(false);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [payment, setPayment] = useState(null);
  const [status, setStatus] = useState(null);
  const phoneValid = useMemo(() => normalizePhone(phone), [phone]);
  const place = places.find((item) => item.slug === site) || fallbackPlaces.find((item) => item.slug === site) || fallbackPlaces[0];
  const available = packages.filter((item) => packageLocation(item)?.slug === site);
  const live = catalogConfigured && available.length > 0;
  const terminal = terminalStatuses.includes(status?.status);
  const siteMismatch = Boolean(requestedSite === site && requestedSsid && requestedSsid.trim() !== place.ssid);
  const stage = !status ? 0 : status.status === 'active' ? 4 : status.status === 'paid_awaiting_network' ? 3 : 2;

  useEffect(() => {
    let active = true;
    fetch('/api/connect/locations', { cache: 'no-store' })
      .then(async (response) => ({ response, payload: await response.json().catch(() => ({})) }))
      .then(({ response, payload }) => {
        if (!active || !response.ok || payload.configured !== true || !Array.isArray(payload.locations) || payload.locations.length === 0) return;
        setPlaces(payload.locations);
        if (!requestedSite) setSite((current) => payload.locations.some((item) => item.slug === current) ? current : payload.locations[0].slug);
      })
      .catch(() => { /* Keep the agreed planned-site labels; purchases remain disabled without live catalogue data. */ });
    return () => { active = false; };
  }, [requestedSite]);

  useEffect(() => {
    let active = true;
    fetch('/api/connect/packages', { cache: 'no-store' })
      .then(async (response) => {
        let payload = {};
        try { payload = await response.json(); } catch { /* Handle a non-JSON availability response below. */ }
        return { response, payload };
      })
      .then(({ response, payload }) => {
        if (!active) return;
        setPackages(Array.isArray(payload.packages) ? payload.packages : []);
        setCatalogConfigured(response.ok && payload.configured === true);
        setCatalogMessage(payload.message || '');
        setCatalogError(!response.ok && response.status !== 503);
      })
      .catch(() => {
        if (!active) return;
        setPackages([]);
        setCatalogConfigured(false);
        setCatalogError(true);
        setCatalogMessage('We could not check package availability just now.');
      })
      .finally(() => { if (active) setCatalogLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let restoreTimer;
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(pendingPaymentKey) || 'null');
      const isFresh = saved && Date.now() - Number(saved.savedAt) < pendingPaymentTtl;
      if (isFresh && saved.payment?.paymentId && saved.payment?.pollToken) {
        restoreTimer = window.setTimeout(() => {
          setPayment(saved.payment);
          setStatus(saved.status || { status: 'stk_pending', message: 'Checking the latest M-PESA request status.' });
        }, 0);
      } else if (saved) {
        window.sessionStorage.removeItem(pendingPaymentKey);
      }
    } catch {
      try { window.sessionStorage.removeItem(pendingPaymentKey); } catch { /* Storage may be unavailable. */ }
    }
    return () => { if (restoreTimer !== undefined) window.clearTimeout(restoreTimer); };
  }, []);

  useEffect(() => {
    if (!payment?.paymentId || !payment?.pollToken) return;
    try {
      if (terminal) {
        window.sessionStorage.removeItem(pendingPaymentKey);
      } else {
        window.sessionStorage.setItem(pendingPaymentKey, JSON.stringify({ payment, status, savedAt: Date.now() }));
      }
    } catch { /* Payment polling still works for the current page if session storage is unavailable. */ }
  }, [payment, status, terminal]);

  useEffect(() => {
    if (!payment?.paymentId || !payment?.pollToken || terminal) return undefined;
    let stopped = false;
    let inFlight = false;
    const poll = async () => {
      if (stopped || inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(`/api/connect/status/${payment.paymentId}?token=${encodeURIComponent(payment.pollToken)}`, { cache: 'no-store' });
        const payload = await response.json();
        if (!stopped && response.ok && payload?.status) setStatus(payload);
      } catch { /* Keep the pending state; polling retries automatically. */ }
      finally { inFlight = false; }
    };
    poll();
    const timer = window.setInterval(poll, 3000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [payment, status?.status, terminal]);

  function clearCheckout() {
    try { window.sessionStorage.removeItem(pendingPaymentKey); } catch { /* Storage may be unavailable. */ }
    setPayment(null);
    setStatus(null);
    setSelected('');
    setError('');
  }

  async function beginPayment(event) {
    event.preventDefault();
    setError('');
    if (!live || siteMismatch) return setError('Online checkout is not available for this portal selection.');
    if (!phoneValid) return setError('Enter a valid Kenyan mobile number, such as 0712 345 678.');
    const packageInfo = available.find((item) => item.id === selected);
    const locationInfo = packageLocation(packageInfo);
    if (!packageInfo || !locationInfo?.id) return setError('Select a package currently listed for this location.');

    setBusy(true);
    let response;
    try {
      response = await fetch('/api/connect/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneValid, packageId: packageInfo.id, locationId: locationInfo.id, idempotencyKey: createIdempotencyKey() }),
      });
    } catch {
      setStatus({ status: 'review_required', message: 'We could not confirm whether the M-PESA request reached your phone. Do not try paying again yet. Check for a prompt, then call Kedu Connect support for help.' });
      setBusy(false);
      return;
    }

    let payload = {};
    try { payload = await response.json(); } catch { /* A missing response body is treated as ambiguous below. */ }
    if (response.status === 409 || (response.ok && (!payload.paymentId || !payload.pollToken))) {
      setStatus({ status: 'review_required', message: 'We could not safely confirm this payment request. Do not submit another payment; check your phone and contact support.' });
      setBusy(false);
      return;
    }
    if (!response.ok) {
      setError(payload.error || 'Payment could not be started. No package was activated.');
      setBusy(false);
      return;
    }

    setPayment(payload);
    setStatus({ status: 'stk_pending', message: payload.message || 'Check your phone and approve the M-PESA request there.' });
    setBusy(false);
  }

  return <main className={styles.page}>
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/businesses/kedu-connect" className={styles.brand} aria-label="Kedu Connect home"><span className={styles.brandMark}>K</span><span>KEDU <b>CONNECT</b></span></Link>
        <div className={styles.secureLabel}><ShieldCheck size={16} /><span>M-PESA PIN stays on your phone</span></div>
      </div>
    </header>

    <div className={styles.main}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}><span /> CUSTOMER WI-FI PORTAL</div>
          <h1>Get online.<br /><em>Stay connected.</em></h1>
          <p>Choose a pass for your local Kedu Connect hotspot. Approve any M-PESA request on your phone; this website never asks for your PIN.</p>
          <div className={styles.heroFacts}><span><Wifi size={15} /> Community Wi-Fi</span><span><MapPin size={15} /> Taita Taveta</span></div>
        </div>
        <div className={styles.journeyCard}>
          <div className={styles.journeyTitle}><span className={styles.journeyIcon}><Smartphone size={17} /></span><div><small>YOUR CUSTOMER JOURNEY</small><b>Simple, secure, prepaid.</b></div></div>
          <ol className={styles.journeyList}>
            <li><i>01</i><span>Enter your M-PESA number</span></li>
            <li><i>02</i><span>Choose an internet pass</span></li>
            <li><i>03</i><span>Approve on your handset</span></li>
            <li><i>04</i><span>Connect after verification</span></li>
          </ol>
        </div>
      </section>

      <div className={styles.contentGrid}>
        <section className={styles.checkoutCard} aria-labelledby="portal-title">
          <div className={styles.cardHeading}>
            <div><span className={styles.cardEyebrow}>KEDU CONNECT · {place.name.toUpperCase()}</span><h2 id="portal-title">Choose your internet pass</h2></div>
            <span className={`${styles.availabilityPill} ${live ? styles.pillLive : ''}`}><i />{live ? 'Packages available' : 'Not taking purchases yet'}</span>
          </div>

          <div className={styles.progress} aria-label="Customer journey progress">
            {['Your number', 'Choose a pass', 'M-PESA approval', 'Connected'].map((label, index) => <span key={label} className={`${stage === index ? styles.progressActive : ''} ${stage > index ? styles.progressDone : ''}`} aria-current={stage === index ? 'step' : undefined}><i>{stage > index ? <CheckCircle2 size={13} /> : index + 1}</i>{label}</span>)}
          </div>

          {siteMismatch && !status && <div className={styles.warningNotice} role="alert"><AlertCircle size={18} /><div><b>Check this Wi-Fi location</b><p>The network name in this portal link does not match {place.name}. Confirm the correct location before starting a payment.</p></div></div>}

          {!catalogLoaded && !status && <div className={styles.loadingNotice} role="status"><LoaderCircle className={styles.spin} size={19} /><span>Checking which packages are available at {place.name}…</span></div>}

          {catalogLoaded && !live && !status && <div className={styles.unavailableState}>
            <div className={styles.unavailableNotice} role="status"><CircleDashed size={20} /><div><b>{catalogError ? 'We can’t confirm packages just now.' : `Online purchases are not open at ${place.name} yet.`}</b><p>{catalogMessage || `No live packages are listed for ${place.name}. No payment will be requested from this page.`}</p></div></div>
            <div className={styles.previewHeading}><div><small>PLANNED PACKAGE GUIDE</small><h3>Simple passes. One speed.</h3></div><span>PREVIEW ONLY</span></div>
            <p className={styles.previewCopy}>These are the Kedu Connect rate-guide offers. They are not available to buy here until this location is launched and packages are enabled.</p>
            <div className={styles.previewGrid}>{previewOffers.map((offer) => <article className={styles.previewOffer} key={offer.name}><span>{offer.name}</span><b>{formatCurrency(offer.price)}</b><small>{offer.duration} · 10 Mbps</small><i>Not available to purchase</i></article>)}</div>
            <p className={styles.demoDisclaimer}>No M-PESA request will be sent and no access will be granted until this site, its package catalogue, payment verification and router integration are configured and approved.</p>
          </div>}

          {live && !status && !siteMismatch && <form onSubmit={beginPayment} className={styles.portalForm} aria-busy={busy}>
            <label className={styles.phoneLabel} htmlFor="mpesa-phone">M-PESA mobile number</label>
            <input id="mpesa-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="0712 345 678" required aria-describedby="phone-help" />
            <small id="phone-help" className={styles.fieldHelp}>Use the number that should receive the payment prompt.</small>

            <div className={styles.packageHeading}><b>Choose a pass</b><span>Prices are checked again by Kedu before checkout.</span></div>
            <div className={styles.packageGrid}>{available.map((item) => <button type="button" key={item.id} className={`${styles.packageOption} ${selected === item.id ? styles.packageSelected : ''}`} onClick={() => setSelected(item.id)} aria-pressed={selected === item.id}>
              <span className={styles.packageTop}><b>{item.name}</b>{selected === item.id && <CheckCircle2 size={17} />}</span>
              <strong>{formatCurrency(item.price_kes)}</strong>
              <small>{formatDuration(item)} · {formatSpeed(item)}</small>
            </button>)}</div>
            {error && <p className={styles.formError} role="alert">{error}</p>}
            <button className={styles.payButton} type="submit" disabled={busy || !selected || !phoneValid}>{busy ? <><LoaderCircle className={styles.spin} size={17} /> Starting secure request…</> : <>Continue to M-PESA <ArrowRight size={17} /></>}</button>
            <p className={styles.pinNotice}><ShieldCheck size={15} /> Your PIN is entered only on your phone. Never type or share it on this website.</p>
          </form>}

          {status && <div className={styles.statusPanel} aria-live="polite">
            <span className={`${styles.statusIcon} ${status.status === 'active' ? styles.statusSuccess : status.status === 'failed' || status.status === 'cancelled' ? styles.statusFailure : status.status === 'review_required' ? styles.statusReview : ''}`}>
              {status.status === 'active' ? <CheckCircle2 size={25} /> : status.status === 'review_required' || status.status === 'failed' || status.status === 'cancelled' ? <AlertCircle size={25} /> : <LoaderCircle className={styles.spin} size={24} />}
            </span>
            <small className={styles.statusEyebrow}>{status.status === 'active' ? 'ACCESS ACTIVATED' : status.status === 'paid_awaiting_network' ? 'PAYMENT VERIFIED' : status.status === 'review_required' ? 'STAFF REVIEW REQUIRED' : status.status === 'failed' || status.status === 'cancelled' ? 'PAYMENT NOT COMPLETED' : 'CHECK YOUR PHONE'}</small>
            <h3>{status.status === 'active' ? 'You’re connected.' : status.status === 'paid_awaiting_network' ? 'Payment verified. Finishing setup.' : status.status === 'review_required' ? 'Please don’t pay again.' : status.status === 'failed' || status.status === 'cancelled' ? 'No package was activated.' : 'Approve the prompt on your phone.'}</h3>
            <p>{status.message}</p>
            {status.status === 'stk_pending' && maskPhone(phone) && <div className={styles.maskedNumber}>M-PESA prompt sent to <b>{maskPhone(phone)}</b></div>}
            {(status.packageName || status.amountKes != null) && <div className={styles.paymentSummary}>{status.packageName && <span>Package <b>{status.packageName}</b></span>}{status.amountKes != null && <span>Amount <b>{formatCurrency(status.amountKes)}</b></span>}</div>}
            {status.receipt && <div className={styles.receipt}>M-PESA receipt <b>{status.receipt}</b></div>}
            {status.status === 'paid_awaiting_network' && <p className={styles.activationNote}>Your payment is verified. We’re waiting for the network to confirm access. Please don’t pay again.</p>}
            {status.status === 'review_required' && <div className={styles.supportNote}><b>Need help?</b><span>Call <a href="tel:+254115036535">0115 036 535</a> and share {payment?.paymentId ? <>reference <strong>{payment.paymentId}</strong></> : 'the phone number and approximate time of your request'}. Do not share your M-PESA PIN.</span></div>}
            {(status.status === 'failed' || status.status === 'cancelled') && <button className={styles.retryButton} type="button" onClick={clearCheckout}>Return to available packages</button>}
          </div>}
        </section>

        <aside className={styles.sideColumn}>
          <section className={styles.sideCard} aria-labelledby="site-title">
            <div className={styles.sideCardTop}><span className={styles.siteIcon}><Wifi size={18} /></span><span className={live ? styles.siteStatusLive : styles.siteStatusPlanned}><i />{live ? 'Live packages listed' : 'Preparing'}</span></div>
            <small className={styles.sideEyebrow}>SELECTED WI-FI LOCATION</small>
            <h2 id="site-title">{place.ssid}</h2>
            <p className={styles.siteTown}><MapPin size={14} /> {place.name}, Taita Taveta County</p>
            <label className={styles.locationLabel} htmlFor="site-picker">Choose portal location</label>
            <select id="site-picker" value={site} onChange={(event) => { clearCheckout(); setSite(event.target.value); }}>
              {places.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select>
            <p className={styles.locationHelp}>Choose the town matching the Wi-Fi hotspot you joined.</p>
          </section>

          <section className={styles.sideCard}>
            <small className={styles.sideEyebrow}>ROLLOUT FOCUS</small>
            <div className={styles.townList}>{towns.map((town) => <span key={town}><MapPin size={12} />{town}</span>)}</div>
            <p className={styles.rolloutNote}>A town on this list is not a live-coverage promise. Purchases open only when a specific site and its network are ready.</p>
          </section>

          <section className={styles.safetyCard}>
            <ShieldCheck size={19} /><div><b>Your M-PESA PIN stays private</b><p>Approve the payment request on your handset. Kedu Connect will never ask you to enter your PIN on this page.</p></div>
          </section>
          <p className={styles.supportLink}>Need assistance? <a href="tel:+254115036535">Call 0115 036 535</a></p>
        </aside>
      </div>

      <footer className={styles.footer}><Link href="/businesses/kedu-connect">Kedu Holdings · Kedu Connect</Link><span>Only server-verified payment and confirmed network access can complete a purchase.</span></footer>
    </div>
  </main>;
}
