'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { ArrowRight, Bike, BusFront, Car, CheckCircle2, CircleUserRound, MapPin, Route, ShieldCheck, Users } from 'lucide-react';
import styles from './KeduRidesExperience.module.css';

const TOWNS = ['Chala Town', 'Taveta Town', 'Voi', 'Mwatate', 'Wundanyi'];
const MODES = [
  { id: 'car', name: 'Car', icon: Car, fare: 550 },
  { id: 'boda', name: 'Boda', icon: Bike, fare: 220 },
  { id: 'seat', name: 'Shared seat', icon: Users, fare: 850 },
  { id: 'van', name: 'Group van', icon: BusFront, fare: 1600 },
];
const STATUS_LABELS = { requested: 'Request received', dispatching: 'Finding an approved driver', assigned: 'Driver assigned', en_route: 'Driver is on the way', arrived: 'Driver has arrived', in_progress: 'Journey in progress', completed: 'Journey completed', cancelled: 'Cancelled', needs_review: 'Needs staff review' };

function formatKes(value) { return `KSh ${Number(value || 0).toLocaleString('en-KE')}`; }
function normalizePhone(value) { const digits = String(value || '').replace(/\D/g, ''); return digits.startsWith('0') ? `254${digits.slice(1)}` : digits; }
function dateOffset(days) { const date = new Date(); date.setDate(date.getDate() + days); return date.toISOString().slice(0, 10); }

export default function KeduRidesExperience() {
  const [supabase, setSupabase] = useState(null);
  const [user, setUser] = useState(null);
  const [trips, setTrips] = useState([]);
  const [authMode, setAuthMode] = useState('login');
  const [authOpen, setAuthOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [origin, setOrigin] = useState('Chala Town');
  const [destination, setDestination] = useState('Voi');
  const [pickupNote, setPickupNote] = useState('');
  const [dropoffNote, setDropoffNote] = useState('');
  const [mode, setMode] = useState('car');
  const [passengers, setPassengers] = useState('1');
  const [schedule, setSchedule] = useState('now');
  const [rideDate, setRideDate] = useState(dateOffset(1));
  const [rideTime, setRideTime] = useState('09:00');
  const [consent, setConsent] = useState(false);

  const selectedMode = MODES.find((item) => item.id === mode) || MODES[0];
  const fare = selectedMode.fare * ((mode === 'seat' || mode === 'van') ? Number(passengers) : 1);
  const configured = Boolean(supabase);
  const liveTrips = useMemo(() => trips.slice(0, 5), [trips]);

  const profile = useMemo(() => user ? { fullName: user.user_metadata?.full_name || '', phone: user.user_metadata?.phone || '' } : null, [user]);

  const loadTrips = useCallback(async () => {
    if (!user) return;
    const response = await fetch('/api/rides/trips', { cache: 'no-store' });
    const result = await response.json().catch(() => ({}));
    if (response.ok) setTrips(result.trips || []);
  }, [user]);

  useEffect(() => {
    let active = true;
    fetch('/api/rides/auth/config', { cache: 'no-store' }).then((response) => response.json()).then((config) => {
      if (!active || !config.configured) return;
      const client = createBrowserClient(config.supabaseUrl, config.publishableKey);
      setSupabase(client);
      client.auth.getUser().then(({ data }) => { if (active) setUser(data.user || null); });
      const { data: listener } = client.auth.onAuthStateChange((_event, session) => { if (active) setUser(session?.user || null); });
      return () => listener.subscription.unsubscribe();
    }).catch(() => { if (active) setError('Rides authentication is not configured yet.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    queueMicrotask(() => loadTrips());
    const timer = window.setInterval(() => loadTrips(), 15000);
    return () => window.clearInterval(timer);
  }, [user, loadTrips]);

  function openAuth(modeToOpen = 'login') { setAuthMode(modeToOpen); setAuthOpen(true); setError(''); }

  async function submitAuth(event) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setError(''); setNotice('');
    try {
      if (authMode === 'register') {
        const response = await fetch('/api/rides/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: authEmail, password: authPassword, fullName: authName, phone: normalizePhone(authPhone), role: 'rider' }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Registration failed.');
        setNotice(result.emailConfirmationRequired ? 'Account created. Check your email, then sign in.' : 'Account created. You can now request a ride.');
        setAuthMode('login');
      } else {
        const { error: loginError } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (loginError) throw loginError;
        setAuthOpen(false);
      }
    } catch (authError) { setError(authError.message || 'Authentication failed.'); } finally { setAuthBusy(false); }
  }

  async function signOut() { await supabase?.auth.signOut(); setUser(null); setTrips([]); setNotice('You have signed out.'); }

  async function requestRide(event) {
    event.preventDefault(); setError(''); setNotice('');
    if (!user) { openAuth('login'); return; }
    if (!consent) { setError('Please consent to Kedu saving this booking request.'); return; }
    if (origin === destination) { setError('Choose different pickup and destination towns.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/rides/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestMode: 'customer', customerName: profile?.fullName || user.user_metadata?.full_name || user.email, customerPhone: normalizePhone(profile?.phone || user.user_metadata?.phone), customerEmail: user.email, origin, destination, pickupNote, dropoffNote, rideMode: mode, passengers: Number(passengers), fareQuoteKes: fare, requestedFor: schedule === 'scheduled' ? `${rideDate}T${rideTime}:00+03:00` : null, consent }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'We could not save your ride request.');
      setNotice(`Booking ${result.request.request_reference} received. Staff will dispatch an approved driver when available.`);
      setConsent(false); await loadTrips();
    } catch (requestError) { setError(requestError.message || 'Booking failed.'); } finally { setBusy(false); }
  }

  async function cancelTrip(tripId) {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/rides/trips', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tripId, reason: 'Cancelled by rider' }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'This trip could not be cancelled.');
      setNotice('The trip was cancelled.'); await loadTrips();
    } catch (cancelError) { setError(cancelError.message || 'Cancellation failed.'); } finally { setBusy(false); }
  }

  return <section className={styles.section} id="rides" aria-labelledby="rides-title"><div className={styles.wrap}>
    <div className={styles.demoNotice} role="status"><ShieldCheck size={18} /><div><strong>Live Kedu Rides booking</strong><span>Sign in to submit a real booking request. Dispatch, driver assignment and trip status are updated from Kedu’s operations system.</span></div><span className={styles.statusPill}>{configured ? 'AUTH READY' : 'CONFIGURING'}</span></div>
    <div className={styles.heroGrid}><div className={styles.heroCopy}><p className={styles.eyebrow}>KEDU RIDES · TAITA TAVETA</p><h2 id="rides-title">Local rides.<br /><em>Connected journeys.</em></h2><p className={styles.heroLead}>Request a ride between supported towns, follow its operational status, and cancel before the journey begins. Fare quotes are provided before you submit.</p><div className={styles.heroActions}><a className={styles.primaryButton} href="#ride-booking">Book a ride <ArrowRight size={16} /></a>{user ? <button className={styles.secondaryButton} type="button" onClick={signOut}>Sign out</button> : <button className={styles.secondaryButton} type="button" onClick={() => openAuth('login')}>Rider sign in</button>}</div><div className={styles.heroTrust}><span><MapPin size={14} /> Taita Taveta coverage</span><span><ShieldCheck size={14} /> Approved-driver dispatch</span><span><span className={styles.dot} /> Live trip status</span></div></div><div className={styles.mapCard}><div className={styles.mapTop}><span className={styles.mapKicker}><MapPin size={14} /> Supported towns</span><span className={styles.mapDisclosure}>COVERAGE CONFIRMED BY DISPATCH</span></div><p>Chala Town · Taveta Town · Voi · Mwatate · Wundanyi</p><p className={styles.mapCaption}>Availability is checked by the operations team after you submit.</p></div></div>
    <section className={styles.bookingSection} id="ride-booking" aria-labelledby="booking-title"><div className={styles.bookingIntro}><p className={styles.eyebrow}>CUSTOMER BOOKING</p><h3 id="booking-title">Request your journey.</h3><p>Use your rider account to create a persistent booking that staff can dispatch.</p><div className={styles.modeSummary}><span><Car size={16} /> Car</span><span><Bike size={16} /> Boda</span><span><Users size={16} /> Shared seat</span><span><BusFront size={16} /> Van</span></div></div>
      <form className={styles.bookingCard} onSubmit={requestRide}><div className={styles.bookingCardHeader}><div><p className={styles.eyebrow}>LIVE REQUEST</p><h4>Where are you going?</h4></div><span className={styles.bookingLock}><ShieldCheck size={14} /> AUTHENTICATED</span></div><div className={styles.routeFields}><label className={styles.field}><span>Pickup town</span><select value={origin} onChange={(event) => setOrigin(event.target.value)}>{TOWNS.map((town) => <option key={town}>{town}</option>)}</select></label><label className={styles.field}><span>Destination town</span><select value={destination} onChange={(event) => setDestination(event.target.value)}>{TOWNS.map((town) => <option key={town}>{town}</option>)}</select></label></div><div className={styles.landmarkGrid}><label className={styles.field}><span>Pickup landmark <small>optional</small></span><input value={pickupNote} onChange={(event) => setPickupNote(event.target.value)} maxLength={240} placeholder="Nearby landmark or meeting point" /></label><label className={styles.field}><span>Drop-off landmark <small>optional</small></span><input value={dropoffNote} onChange={(event) => setDropoffNote(event.target.value)} maxLength={240} placeholder="Destination detail" /></label></div><fieldset className={styles.modeFieldset}><legend>Ride type</legend><div className={styles.modeGrid}>{MODES.map((rideMode) => { const Icon = rideMode.icon; return <button key={rideMode.id} type="button" aria-pressed={mode === rideMode.id} className={`${styles.modeCard} ${mode === rideMode.id ? styles.modeCardActive : ''}`} onClick={() => setMode(rideMode.id)}><Icon size={18} /><strong>{rideMode.name}</strong><small>{formatKes(rideMode.fare)} base fare</small></button>; })}</div></fieldset><div className={styles.bookingOptions}><fieldset className={styles.timingFieldset}><legend>When?</legend><div className={styles.segmented}><button type="button" aria-pressed={schedule === 'now'} className={schedule === 'now' ? styles.segmentActive : ''} onClick={() => setSchedule('now')}>As soon as available</button><button type="button" aria-pressed={schedule === 'scheduled'} className={schedule === 'scheduled' ? styles.segmentActive : ''} onClick={() => setSchedule('scheduled')}>Schedule</button></div></fieldset><label className={styles.field}><span>Passengers</span><select value={passengers} onChange={(event) => setPassengers(event.target.value)}>{[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count} passenger{count > 1 ? 's' : ''}</option>)}</select></label></div>{schedule === 'scheduled' && <div className={styles.scheduleGrid}><label className={styles.field}><span>Travel date</span><input type="date" min={dateOffset(0)} value={rideDate} onChange={(event) => setRideDate(event.target.value)} /></label><label className={styles.field}><span>Preferred time</span><input type="time" value={rideTime} onChange={(event) => setRideTime(event.target.value)} /></label></div>}<div className={styles.quoteBox}><div><span className={styles.quoteLabel}><Route size={15} /> Fare quote</span><strong>{formatKes(fare)}</strong><small>Final fare may be confirmed by dispatch before assignment.</small></div><span className={styles.quotePill}>ESTIMATE</span></div><label className={styles.consentField}><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I consent to Kedu saving this booking and using my account details to coordinate the ride.</span></label>{error && !authOpen && <p className={styles.error} role="alert">{error}</p>}{notice && <p className={styles.notice} role="status"><CheckCircle2 size={15} />{notice}</p>}<button className={styles.primaryButton} type="submit" disabled={busy || !configured}>{busy ? 'Submitting…' : user ? 'Request live ride' : 'Sign in to request a ride'} <ArrowRight size={16} /></button></form>
    </section>
    {user && <section className={styles.historySection} aria-labelledby="trip-status-title"><div className={styles.historyHeader}><div><p className={styles.eyebrow}>YOUR ACCOUNT</p><h3 id="trip-status-title">Live trip status</h3><p>{user.email}</p></div><button type="button" className={styles.textButton} onClick={() => loadTrips()}>Refresh</button></div>{liveTrips.length === 0 ? <p>No bookings yet.</p> : <div className={styles.historyGrid}>{liveTrips.map((trip) => { const request = trip.kedu_rides_requests; return <article key={trip.id}><span className={styles.historyIcon}><Route size={16} /></span><div><strong>{request?.origin} → {request?.destination}</strong><small>{request?.request_reference} · {STATUS_LABELS[trip.status] || trip.status}</small><small>{formatKes(trip.fare_final_kes || request?.fare_quote_kes)} · {new Date(trip.created_at).toLocaleString('en-KE')}</small></div>{['requested', 'accepted'].includes(trip.status) && <button type="button" className={styles.textButton} disabled={busy} onClick={() => cancelTrip(trip.id)}>Cancel</button>}</article>; })}</div>}</section>}
    <div className={styles.safetyBand}><div className={styles.safetyHeading}><span><ShieldCheck size={19} /></span><div><p className={styles.eyebrow}>PAYMENT SAFETY</p><h4>Payments are not marked successful by the browser.</h4></div></div><p>Daraja payment callbacks are reconciled server-side. Never enter an M-PESA PIN on this website. A payment request is only confirmed after Safaricom’s callback is verified.</p></div>
    </div>
    {authOpen && <div className={styles.overlay} role="presentation"><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="auth-title"><button type="button" className={styles.closeButton} aria-label="Close" onClick={() => setAuthOpen(false)}>×</button><span className={styles.dialogIcon}><CircleUserRound size={21} /></span><p className={styles.eyebrow}>KEDU RIDER ACCOUNT</p><h3 id="auth-title">{authMode === 'login' ? 'Sign in to book' : 'Create your rider account'}</h3><form onSubmit={submitAuth}>{authMode === 'register' && <><label className={styles.field}><span>Full name</span><input value={authName} onChange={(event) => setAuthName(event.target.value)} required /></label><label className={styles.field}><span>Kenyan mobile number</span><input value={authPhone} onChange={(event) => setAuthPhone(event.target.value)} placeholder="0712 345 678" required /></label></>}<label className={styles.field}><span>Email</span><input type="email" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} required /></label><label className={styles.field}><span>Password</span><input type="password" minLength={8} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} required /></label>{error && <p className={styles.error} role="alert">{error}</p>}<button className={styles.primaryButton} type="submit" disabled={authBusy}>{authBusy ? 'Working…' : authMode === 'login' ? 'Sign in securely' : 'Create rider account'}</button></form><button type="button" className={styles.textButton} onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setError(''); }}>{authMode === 'login' ? 'New rider? Create an account' : 'Already registered? Sign in'}</button></section></div>}
  </section>;
}
