'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock, ArrowRight, BadgeCheck, Bike, Building2, BusFront, Car,
  CheckCircle2, CircleUserRound, Headset, MapPin, MapPinned, Navigation,
  Route, ShieldCheck, Siren, Users, WalletCards, X,
} from 'lucide-react';
import styles from './KeduRidesExperience.module.css';
import KeduRidesOperationsDemo from './KeduRidesOperationsDemo';
import KeduRidesPaymentsDemo from './KeduRidesPaymentsDemo';

const CUSTOMER_ACCOUNT = { id: 'customer', email: 'customer@kedu.demo', passcode: 'Kedu-Customer-Demo-2026' };
const HISTORY_KEY = 'kedu-rides-demo-trips-v1';
const CONTACT_NUMBER = '254115036535';
const TOWNS = ['Chala Town', 'Taveta Town', 'Voi', 'Mwatate', 'Wundanyi'];

const MODES = [
  { id: 'car', name: 'Local & inter-town car', detail: 'Private trip · demo option', icon: Car, unit: 'per trip' },
  { id: 'boda', name: 'Boda', detail: 'Short local hops · demo option', icon: Bike, unit: 'per trip' },
  { id: 'seat', name: 'Shared-seat route', detail: 'Scheduled town-to-town · demo option', icon: Users, unit: 'per seat' },
  { id: 'van', name: 'Group van', detail: 'Scheduled group travel · demo option', icon: BusFront, unit: 'per seat' },
];

const SAMPLE_FARES = {
  local: { car: 550, boda: 220, seat: null, van: null },
  regional: { car: 2600, boda: null, seat: 850, van: 1600 },
};

function formatKes(amount) {
  return `KSh ${Number(amount || 0).toLocaleString('en-KE')}`;
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function shortDate(value) {
  if (!value) return 'As soon as available';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' });
}

function TaitaRouteMap() {
  return <div className={styles.mapCard}>
    <div className={styles.mapTop}><span className={styles.mapKicker}><MapPinned size={14} /> Taita Taveta · schematic</span><span className={styles.mapDisclosure}>NOT A LIVE MAP OR COVERAGE PROMISE</span></div>
    <svg className={styles.mapSvg} viewBox="0 0 650 315" role="img" aria-label="Schematic, non-geographic connection diagram of Chala, Taveta, Voi, Mwatate and Wundanyi">
      <defs>
        <linearGradient id="rides-terrain" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#edf1e7" /><stop offset="1" stopColor="#f4eee1" /></linearGradient>
        <pattern id="rides-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#dfe5dc" strokeWidth=".65" /></pattern>
      </defs>
      <rect width="650" height="315" rx="16" fill="url(#rides-terrain)" />
      <rect width="650" height="315" rx="16" fill="url(#rides-grid)" opacity=".75" />
      <path d="M121 199C205 210 230 128 324 148S435 226 527 91" fill="none" stroke="#c5a65c" strokeDasharray="8 8" strokeWidth="3" />
      <path d="M121 199C222 235 350 272 455 224M324 148 455 224" fill="none" stroke="#1b3d58" strokeDasharray="5 8" strokeOpacity=".44" strokeWidth="2" />
      <path d="M81 86c44-37 100-40 139-9m117 196c42-41 83-47 127-24" fill="none" stroke="#7f9479" strokeWidth="1.5" opacity=".55" />
      {[
        { x: 121, y: 199, label: 'CHALA', sub: 'TOWN' },
        { x: 224, y: 107, label: 'TAVETA', sub: 'TOWN' },
        { x: 324, y: 148, label: 'VOI', sub: 'TOWN' },
        { x: 455, y: 224, label: 'MWATATE', sub: 'TOWN' },
        { x: 527, y: 91, label: 'WUNDANYI', sub: 'TOWN' },
      ].map((place) => <g key={place.label}>
        <circle cx={place.x} cy={place.y} r="12" fill="#fff" stroke="#b59752" strokeWidth="3" />
        <circle cx={place.x} cy={place.y} r="4" fill="#193a56" />
        <text x={place.x + 17} y={place.y - 4} className={styles.mapTown}>{place.label}</text>
        <text x={place.x + 17} y={place.y + 10} className={styles.mapTownSub}>{place.sub}</text>
      </g>)}
      <text x="24" y="286" className={styles.mapCaption}>Illustrative town-to-town concept · not to scale · no live route data</text>
    </svg>
  </div>;
}

function makeReference(prefix) {
  return `${prefix}-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

export default function KeduRidesExperience() {
  const [customer, setCustomer] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [tripOpen, setTripOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [origin, setOrigin] = useState('Chala Town');
  const [destination, setDestination] = useState('Voi');
  const [pickupNote, setPickupNote] = useState('');
  const [dropoffNote, setDropoffNote] = useState('');
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderEmail, setRiderEmail] = useState('');
  const [requestConsent, setRequestConsent] = useState(false);
  const [mode, setMode] = useState('car');
  const [schedule, setSchedule] = useState('now');
  const [rideDate, setRideDate] = useState(() => dateOffset(1));
  const [rideTime, setRideTime] = useState('09:00');
  const [passengers, setPassengers] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [pendingTrip, setPendingTrip] = useState(null);
  const [activeTrip, setActiveTrip] = useState(null);
  const [paymentStage, setPaymentStage] = useState('review');

  useEffect(() => {
    let active = true;
    fetch('/api/os/demo-session', { cache: 'no-store' })
      .then((response) => response.json())
      .then((result) => { if (active && result.authenticated && result.account?.role === 'customer') setCustomer(result.account); })
      .catch(() => {})
      .finally(() => { if (active) setAuthChecked(true); });
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(HISTORY_KEY) || '[]');
        if (active && Array.isArray(saved)) setHistory(saved.slice(0, 4));
      } catch { /* Demo history is optional and remains local to this browser. */ }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  const isRegional = origin !== destination;
  const selectedMode = MODES.find((item) => item.id === mode) || MODES[0];
  const modeSupported = SAMPLE_FARES[isRegional ? 'regional' : 'local'][mode] != null;
  const unitFare = SAMPLE_FARES[isRegional ? 'regional' : 'local'][mode];
  const chargeableSeats = mode === 'seat' || mode === 'van' ? Number(passengers) : 1;
  const sampleFare = modeSupported ? unitFare * chargeableSeats : 0;
  const scheduleText = schedule === 'now' ? 'Demo request · now' : `${shortDate(rideDate)} at ${rideTime}`;

  function quoteSnapshot() {
    if (!modeSupported) return null;
    if (schedule === 'scheduled' && (!rideDate || !rideTime)) return null;
    return {
      origin,
      destination,
      pickupNote: pickupNote.trim(),
      dropoffNote: dropoffNote.trim(),
      mode,
      modeLabel: selectedMode.name,
      schedule: scheduleText,
      passengers: Number(passengers),
      unitFare,
      chargeableSeats,
      amount: sampleFare,
      fareUnit: selectedMode.unit,
      paymentMethod,
      requestedFor: schedule === 'scheduled' ? `${rideDate}T${rideTime}:00+03:00` : null,
    };
  }

  function requestDemoRide(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const quote = quoteSnapshot();
    if (!quote) {
      setError(modeSupported ? 'Add a demo pickup date and time to preview a scheduled journey.' : 'This sample ride type does not support the selected route. Choose another demo mode.');
      return;
    }
    if (!riderName.trim() || !riderPhone.trim() || !requestConsent) {
      setError('Enter your name, Kenyan mobile number, and consent before requesting a ride.');
      return;
    }
    setPendingTrip(quote);
    if (!customer) {
      setLoginOpen(true);
      return;
    }
    openTripPreview(quote);
  }

  function openTripPreview(quote) {
    setActiveTrip({
      ...quote,
      reference: makeReference('KD-RIDE-DEMO'),
      status: 'Demo driver assigned · simulated',
      driverName: 'Kedu Demo Driver',
      vehicleLabel: 'SAMPLE VEHICLE · NO REAL PLATE',
      eta: 'Illustrative ETA · not live',
    });
    setPaymentStage('review');
    setTripOpen(true);
  }

  async function signInDemoCustomer() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/os/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: CUSTOMER_ACCOUNT.id, passcode: CUSTOMER_ACCOUNT.passcode }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.portal !== 'customer') throw new Error(result.error || 'Demo customer sign-in failed. Try again.');
      const sessionResponse = await fetch('/api/os/demo-session', { cache: 'no-store' });
      const session = await sessionResponse.json();
      if (!session.authenticated || session.account?.role !== 'customer') throw new Error('The demo customer session could not be verified.');
      setCustomer(session.account);
      setLoginOpen(false);
      if (pendingTrip) openTripPreview(pendingTrip);
      setPendingTrip(null);
    } catch (loginError) {
      setError(loginError.message || 'Demo customer sign-in failed.');
    } finally {
      setBusy(false);
      setAuthChecked(true);
    }
  }

  async function signOutDemoCustomer() {
    await fetch('/api/os/demo-logout', { method: 'POST' }).catch(() => {});
    setCustomer(null);
    setActiveTrip(null);
    setNotice('Signed out of the shared demo customer account.');
  }

  async function persistRideRequest() {
    const response = await fetch('/api/rides/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestMode: 'demo', customerName: riderName, customerPhone: riderPhone, customerEmail: riderEmail,
        origin: activeTrip.origin, destination: activeTrip.destination, pickupNote: activeTrip.pickupNote,
        dropoffNote: activeTrip.dropoffNote, rideMode: activeTrip.mode, passengers: activeTrip.passengers,
        fareQuoteKes: activeTrip.amount, requestedFor: activeTrip.requestedFor, consent: requestConsent,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.request?.request_reference) throw new Error(result.error || 'The ride request could not be saved.');
    return result.request;
  }

  async function completeDemoRide() {
    if (!activeTrip || !customer) return;
    setBusy(true);
    setError('');
    try {
      const request = await persistRideRequest();
      const receiptItem = {
        ...activeTrip,
        requestReference: request.request_reference,
        invoiceNumber: makeReference('KD-INV-DEMO'),
        paymentMethod,
        paymentReference: makeReference(paymentMethod === 'mpesa' ? 'SIM-MPESA' : 'SIM-CASH'),
        completedAt: new Date().toLocaleString('en-KE'),
        account: customer.email,
        paymentStatus: paymentMethod === 'mpesa' ? 'Paid · simulation only' : 'Cash recorded · simulation only',
        status: 'Request saved · demo only; no dispatch or charge',
      };
      const updated = [receiptItem, ...history].slice(0, 4);
      setHistory(updated);
      try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated)); } catch { /* Receipt remains available in memory. */ }
      setReceipt(receiptItem);
      setTripOpen(false);
      setActiveTrip(null);
      setPendingTrip(null);
      setPaymentStage('review');
      setNotice(`Demo ride request ${request.request_reference} saved. No driver was contacted, no ride was dispatched, and no payment was made.`);
    } catch (saveError) {
      setError(saveError.message || 'The ride request could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  const contactMessage = encodeURIComponent('Hello Kedu, I would like to discuss the Kedu Rides plan for Taita Taveta.');
  const latestHistory = useMemo(() => history.slice(0, 4), [history]);

  return <section className={styles.section} id="demo-storefront" aria-labelledby="rides-title">
    <div className={styles.wrap}>
      <div className={styles.demoNotice} role="note"><ShieldCheck size={18} aria-hidden="true" /><div><strong>Product prototype · not accepting live ride requests</strong><span>Routes, fares, vehicle types, drivers, ETAs, availability and service coverage below are sample data. This demo does not contact drivers, track a real trip, request an M-PESA PIN, send an STK prompt or charge money.</span></div><span className={styles.statusPill}>PLANNING</span></div>

      <div className={styles.heroGrid}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>KEDU RIDES · TAITA TAVETA MOBILITY CONCEPT</p>
          <h2 id="rides-title">Local rides.<br /><em>Connected journeys.</em></h2>
          <p className={styles.heroLead}>A locally designed ride network for short town trips, landmark pickups and scheduled journeys between Taita Taveta towns—supported by a real operations and safety system when Kedu is ready to launch.</p>
          <div className={styles.heroActions}><a className={styles.primaryButton} href="#ride-demo">Try the ride demo <ArrowRight size={16} /></a><a className={styles.secondaryButton} href="#operations-preview">Explore the operating model</a></div>
          <div className={styles.heroTrust}><span><MapPin size={14} /> Taita Taveta-first design</span><span><ShieldCheck size={14} /> Safety-led blueprint</span><span><span className={styles.dot} /> No live dispatch</span></div>
        </div>
        <TaitaRouteMap />
      </div>

      <section className={styles.featureSection} aria-labelledby="local-design-title">
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>BUILT AROUND LOCAL REALITY</p><h3 id="local-design-title">Not just a city taxi app.</h3></div><p>Design ideas for movement between neighbourhoods, town centres and regional hubs. All are concepts until Kedu confirms actual routes, vehicle supply and service readiness.</p></div>
        <div className={styles.featureGrid}>
          <article className={styles.featureCard}><span className={styles.featureIcon}><MapPinned size={19} /></span><p className={styles.featureNumber}>01 · LOCAL PICKUP</p><h4>Landmark-first journeys</h4><p>Give riders a practical way to describe a pickup point or nearby landmark where a precise street address or map pin is unavailable.</p></article>
          <article className={styles.featureCard}><span className={styles.featureIcon}><Route size={19} /></span><p className={styles.featureNumber}>02 · REGIONAL LINKS</p><h4>Town-to-town, planned</h4><p>Support both an on-demand local trip and a scheduled seat or group journey between towns—only where a confirmed route and operator exist.</p></article>
          <article className={styles.featureCard}><span className={styles.featureIcon}><ShieldCheck size={19} /></span><p className={styles.featureNumber}>03 · SAFETY BY DESIGN</p><h4>Know who and what you booked</h4><p>Production design should include verified driver and vehicle details, pickup PINs, trusted-contact trip sharing, support and a staffed incident process.</p></article>
          <article className={styles.featureCard}><span className={styles.featureIcon}><Building2 size={19} /></span><p className={styles.featureNumber}>04 · GROUP TRAVEL</p><h4>Business and community accounts</h4><p>Plan controlled travel accounts, trip approval, receipts and reporting for Kedu businesses and approved local organizations.</p></article>
        </div>
      </section>

      <section className={styles.bookingSection} id="ride-demo" aria-labelledby="booking-title">
        <div className={styles.bookingIntro}>
          <p className={styles.eyebrow}>CUSTOMER JOURNEY PREVIEW</p><h3 id="booking-title">Plan a demo journey.</h3><p>Try a local ride or an illustrative town-to-town route. You’ll see the sample fare before the demo request.</p>
          <div className={styles.modeSummary}><span><Car size={16} /> Private ride</span><span><Bike size={16} /> Local boda</span><span><Users size={16} /> Shared seat</span><span><BusFront size={16} /> Group van</span></div>
          <div className={styles.sampleLine}><AlarmClock size={16} /><span>Book now or preview a scheduled ride. Availability is not checked live.</span></div>
        </div>
        <form className={styles.bookingCard} onSubmit={requestDemoRide}>
          <div className={styles.bookingCardHeader}><div><p className={styles.eyebrow}>TRIP PLANNER · SAMPLE DATA</p><h4>Where are you going?</h4></div><span className={styles.bookingLock}><ShieldCheck size={14} /> DEMO ONLY</span></div>
          <div className={styles.routeFields}>
            <label className={styles.field}><span>Pickup town</span><select value={origin} onChange={(event) => setOrigin(event.target.value)}>{TOWNS.map((town) => <option key={town}>{town}</option>)}</select></label>
            <div className={styles.routeMarker} aria-hidden="true"><span /><i /></div>
            <label className={styles.field}><span>Destination town</span><select value={destination} onChange={(event) => setDestination(event.target.value)}>{TOWNS.map((town) => <option key={town}>{town}</option>)}</select></label>
          </div>
          <div className={styles.landmarkGrid}>
            <label className={styles.field}><span>Pickup landmark <small>optional in demo</small></span><input value={pickupNote} onChange={(event) => setPickupNote(event.target.value)} placeholder="e.g. nearby shop or meeting point" maxLength={70} /></label>
            <label className={styles.field}><span>Drop-off landmark <small>optional in demo</small></span><input value={dropoffNote} onChange={(event) => setDropoffNote(event.target.value)} placeholder="e.g. office, home or public place" maxLength={70} /></label>
          </div>
          <div className={styles.riderDetails}>
            <p className={styles.formSectionLabel}>Rider details <small>needed to save the request</small></p>
            <div className={styles.landmarkGrid}>
              <label className={styles.field}><span>Full name</span><input value={riderName} onChange={(event) => setRiderName(event.target.value)} placeholder="Your name" maxLength={120} autoComplete="name" /></label>
              <label className={styles.field}><span>Kenyan mobile number</span><input value={riderPhone} onChange={(event) => setRiderPhone(event.target.value)} placeholder="0712 345 678" maxLength={20} inputMode="tel" autoComplete="tel" /></label>
            </div>
            <label className={styles.field}><span>Email <small>optional</small></span><input value={riderEmail} onChange={(event) => setRiderEmail(event.target.value)} placeholder="you@example.com" maxLength={254} type="email" autoComplete="email" /></label>
            <label className={styles.consentField}><input type="checkbox" checked={requestConsent} onChange={(event) => setRequestConsent(event.target.checked)} /><span>I consent to Kedu saving this ride request so the team can review it. This prototype still will not dispatch a driver or take payment.</span></label>
          </div>
          <fieldset className={styles.modeFieldset}><legend>Choose a demo ride type</legend><div className={styles.modeGrid}>{MODES.map((rideMode) => {
            const Icon = rideMode.icon;
            const fareExists = SAMPLE_FARES[isRegional ? 'regional' : 'local'][rideMode.id] != null;
            return <button key={rideMode.id} type="button" disabled={!fareExists} aria-pressed={mode === rideMode.id} className={`${styles.modeCard} ${mode === rideMode.id ? styles.modeCardActive : ''} ${!fareExists ? styles.modeCardDisabled : ''}`} onClick={() => { setMode(rideMode.id); if (rideMode.id === 'seat' || rideMode.id === 'van') setSchedule('scheduled'); }}><Icon size={18} /><strong>{rideMode.name}</strong><small>{!fareExists ? isRegional ? 'Not in this demo route' : 'Town-to-town only' : rideMode.detail}</small></button>;
          })}</div></fieldset>
          <div className={styles.bookingOptions}>
            <fieldset className={styles.timingFieldset}><legend>When?</legend><div className={styles.segmented}><button type="button" aria-pressed={schedule === 'now'} className={schedule === 'now' ? styles.segmentActive : ''} disabled={mode === 'seat' || mode === 'van'} onClick={() => setSchedule('now')}>Ride now</button><button type="button" aria-pressed={schedule === 'scheduled'} className={schedule === 'scheduled' ? styles.segmentActive : ''} onClick={() => setSchedule('scheduled')}>Schedule</button></div></fieldset>
            <label className={styles.field}><span>Passengers</span><select value={passengers} onChange={(event) => setPassengers(event.target.value)}><option value="1">1 passenger</option><option value="2">2 passengers</option><option value="3">3 passengers</option><option value="4">4 passengers</option><option value="5">5 passengers</option><option value="6">6 passengers</option></select></label>
          </div>
          {schedule === 'scheduled' && <div className={styles.scheduleGrid}><label className={styles.field}><span>Travel date</span><input type="date" min={dateOffset(0)} value={rideDate} onChange={(event) => setRideDate(event.target.value)} /></label><label className={styles.field}><span>Preferred time</span><input type="time" value={rideTime} onChange={(event) => setRideTime(event.target.value)} /></label></div>}
          <div className={styles.quoteBox}>
            <div><span className={styles.quoteLabel}><WalletCards size={15} /> Sample fare · no charge</span><strong>{modeSupported ? formatKes(sampleFare) : 'Choose a route type'}</strong><small>{modeSupported ? `${selectedMode.name} · ${selectedMode.unit}${chargeableSeats > 1 ? ` × ${chargeableSeats} seats` : ''}` : 'Choose a ride type that supports this journey.'}</small></div>
            <span className={styles.quotePill}>NOT A LIVE QUOTE</span>
          </div>
          {error && !loginOpen && !tripOpen && !receipt && <p className={styles.error} role="alert">{error}</p>}
          {notice && <p className={styles.notice} role="status"><CheckCircle2 size={15} />{notice}</p>}
          <button className={styles.primaryButton} type="submit" disabled={!authChecked || !modeSupported}>{!authChecked ? 'Checking demo account…' : customer ? 'Request a simulated ride' : 'Sign in to request a demo ride'} <ArrowRight size={16} /></button>
          <p className={styles.formFootnote}>Sign-in is required to simulate a ride. Your request details are saved only after you approve the demo flow; no precise GPS location or payment PIN is requested.</p>
        </form>
      </section>

      {customer && latestHistory.length > 0 && <section className={styles.historySection} aria-labelledby="history-heading"><div className={styles.historyHeader}><div><p className={styles.eyebrow}>THIS BROWSER ONLY</p><h3 id="history-heading">Recent demo journeys</h3></div><button type="button" className={styles.textButton} onClick={signOutDemoCustomer}>Sign out</button></div><div className={styles.historyGrid}>{latestHistory.map((item) => <article key={item.reference}><span className={styles.historyIcon}><Route size={16} /></span><div><strong>{item.origin} → {item.destination}</strong><small>{item.modeLabel} · {item.schedule}</small><small>{item.reference} · simulation only</small></div><b>{formatKes(item.amount)}</b></article>)}</div></section>}

      <section className={styles.operationsSection} id="operations-preview" aria-labelledby="operations-title">
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>THE CONNECTED OPERATING SYSTEM</p><h3 id="operations-title">Enterprise-grade means safe operations, not just a booking screen.</h3></div><span className={styles.previewTag}>OPERATING MODEL PREVIEW · NOT CONNECTED</span></div>
        <div className={styles.operationsGrid}>
          <article className={styles.operationCard}><span className={styles.operationIcon}><CircleUserRound size={19} /></span><p className={styles.featureNumber}>RIDER EXPERIENCE</p><h4>Clear trip intent</h4><ul><li>Local pickup notes and saved landmarks</li><li>Visible sample fare before request</li><li>Immediate or scheduled journey flow</li></ul></article>
          <article className={styles.operationCard}><span className={styles.operationIcon}><BadgeCheck size={19} /></span><p className={styles.featureNumber}>DRIVER & FLEET</p><h4>Eligible supply only</h4><ul><li>Driver identity and required credential review</li><li>Vehicle inspection and document expiry checks</li><li>Availability, trip accept and earnings ledger</li></ul></article>
          <article className={styles.operationCard}><span className={styles.operationIcon}><Headset size={19} /></span><p className={styles.featureNumber}>DISPATCH & SAFETY</p><h4>A staffed control desk</h4><ul><li>Trip assignment, exception queue and audit trail</li><li>Pickup-code and trip-share workflows</li><li>Escalation, incident response and support rota</li></ul></article>
          <article className={styles.operationCard}><span className={styles.operationIcon}><WalletCards size={19} /></span><p className={styles.featureNumber}>FINANCE & PARTNERS</p><h4>Accountable money flow</h4><ul><li>Fare rules, receipts and refund approvals</li><li>M-PESA reconciliation and driver settlements</li><li>Business travel accounts and spend reporting</li></ul></article>
        </div>
        <KeduRidesOperationsDemo />
        <KeduRidesPaymentsDemo customerPayments={history} />
        <div className={styles.safetyBand}><div className={styles.safetyHeading}><span><Siren size={19} /></span><div><p className={styles.eyebrow}>GO-LIVE SAFETY GATE</p><h4>Human support behind the app</h4></div></div><p>Before real trips, Kedu needs a named operating owner, approved coverage and fare policy, vetted drivers and compliant vehicles, insurance confirmation, trained support, incident procedures, privacy controls, and tested dispatch/payment integrations. These are launch prerequisites—not features this demo claims to provide.</p><a href={`https://wa.me/${CONTACT_NUMBER}?text=${contactMessage}`} target="_blank" rel="noreferrer">Discuss readiness with Kedu <ArrowRight size={15} /></a></div>
      </section>
    </div>

    {loginOpen && <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setLoginOpen(false); setPendingTrip(null); } }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="login-title"><button type="button" className={styles.closeButton} aria-label="Close sign-in dialog" onClick={() => { setLoginOpen(false); setPendingTrip(null); }}><X size={18} /></button><span className={styles.dialogIcon}><CircleUserRound size={21} /></span><p className={styles.eyebrow}>KEDU CUSTOMER ACCOUNT · DEMO</p><h3 id="login-title">Sign in to try the ride flow</h3><p>Use the shared fictional customer account to preview a ride request. This does not create a real account or send information to a driver.</p><div className={styles.demoIdentity}><small>DEMO CUSTOMER</small><strong>{CUSTOMER_ACCOUNT.email}</strong></div>{error && <p className={styles.error} role="alert">{error}</p>}<button type="button" className={styles.primaryButton} onClick={signInDemoCustomer} disabled={busy}>{busy ? 'Signing in…' : 'Continue with demo customer'} <ArrowRight size={16} /></button></section></div>}

    {tripOpen && activeTrip && <div className={styles.overlay} role="presentation"><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="trip-title"><button type="button" className={styles.closeButton} aria-label="Close simulated ride" onClick={() => { setTripOpen(false); setActiveTrip(null); setPaymentStage('review'); }}><X size={18} /></button><span className={styles.dialogIcon}><Navigation size={21} /></span><p className={styles.eyebrow}>SIMULATED DISPATCH · NO DRIVER CONTACTED</p><h3 id="trip-title">Demo ride assigned</h3><div className={styles.tripSummary}><strong>{activeTrip.origin} → {activeTrip.destination}</strong><span><Route size={14} /> {activeTrip.modeLabel} · {activeTrip.schedule}</span>{activeTrip.pickupNote && <small>Pickup note: {activeTrip.pickupNote}</small>}{activeTrip.dropoffNote && <small>Drop-off note: {activeTrip.dropoffNote}</small>}<b>{formatKes(activeTrip.amount)} · sample total</b></div><div className={styles.driverCard}><span className={styles.driverIcon}><Car size={20} /></span><div><strong>{activeTrip.driverName}</strong><small>{activeTrip.vehicleLabel}</small><small>{activeTrip.eta}</small></div><span className={styles.driverBadge}><CheckCircle2 size={14} /> DEMO</span></div>{paymentStage === 'review' ? <div className={styles.paymentChoice}><label className={styles.field}><span>Demo payment method</span><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="mpesa">M-PESA · simulation only</option><option value="cash">Cash · simulation only</option></select></label><p>No phone number, PIN, STK push, card or cash is collected. M-PESA mode opens a mock on-page prompt only.</p><button type="button" className={styles.primaryButton} onClick={() => paymentMethod === 'mpesa' ? setPaymentStage('prompt') : completeDemoRide()} disabled={busy}>{busy ? 'Recording demo…' : paymentMethod === 'mpesa' ? 'Continue to simulated M-PESA' : 'Record simulated cash collection'} <ArrowRight size={16} /></button></div> : <div className={styles.paymentPrompt}><p className={styles.eyebrow}>MOCK CHECKOUT · NO NETWORK REQUEST</p><h4>Simulated M-PESA prompt</h4><p>This screen stands in for a payment prompt. It does not contact Safaricom or any wallet, and no PIN or phone number is entered.</p><div className={styles.promptAmount}><small>Sample fare</small><strong>{formatKes(activeTrip.amount)}</strong><span>Invoice will be marked demo-only</span></div><button type="button" className={styles.primaryButton} onClick={completeDemoRide} disabled={busy}>{busy ? 'Recording sample receipt…' : 'Approve demo payment · no charge'} <ArrowRight size={16} /></button><button type="button" className={styles.secondaryButton} onClick={() => setPaymentStage('review')} disabled={busy}>Cancel prompt simulation</button></div>}{error && <p className={styles.error} role="alert">{error}</p>}<p className={styles.formFootnote}>No live trip, driver match, payment request, cash collection or charge occurs.</p></section></div>}

      {receipt && <div className={styles.overlay} role="presentation"><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="receipt-title"><span className={styles.receiptIcon}><CheckCircle2 size={24} /></span><p className={styles.eyebrow}>REQUEST SAVED · NO RIDE OR PAYMENT</p><h3 id="receipt-title">Demo request receipt</h3><div className={styles.receiptRef}>{receipt.requestReference}</div><div className={styles.receiptRows}><span>Journey<strong>{receipt.origin} → {receipt.destination}</strong></span><span>Ride reference<strong>{receipt.reference}</strong></span><span>Ride type<strong>{receipt.modeLabel}</strong></span><span>Sample total<strong>{formatKes(receipt.amount)}</strong></span><span>Payment status<strong>{receipt.paymentStatus}</strong></span><span>Sample payment reference<strong>{receipt.paymentReference}</strong></span></div><div className={styles.warning}><ShieldCheck size={16} /><span>This is a saved prototype request, not a tax invoice, ride confirmation, real driver assignment, M-PESA transaction, refund or Kedu payment.</span></div><button type="button" className={styles.primaryButton} onClick={() => setReceipt(null)}>Back to Kedu Rides <ArrowRight size={16} /></button></section></div>}
  </section>;
}
