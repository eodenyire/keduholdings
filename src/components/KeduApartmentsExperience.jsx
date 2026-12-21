'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BedDouble, Building2, CalendarDays, CheckCircle2, CircleUserRound, Home, MapPin, ShieldCheck, Users, X } from 'lucide-react';
import styles from './KeduApartmentsExperience.module.css';

const CUSTOMER_ACCOUNT = { id: 'customer', email: 'customer@kedu.demo', passcode: 'Kedu-Customer-Demo-2026' };
const HISTORY_KEY = 'kedu-apartments-demo-bookings-v1';
const CONTACT_NUMBER = '254115036535';

const LISTINGS = [
  {
    id: 'furnished-apartments', kind: 'monthly', category: 'FURNISHED APARTMENTS', title: 'Fully furnished apartment', subtitle: '6 furnished apartments · ready for occupancy', location: 'Kedu Apartments · exact town and address to confirm', count: '6 units', rate: 22000, rateSource: 'sample', visual: 'furnished', accent: '#d8c5a7', guests: 2,
    details: 'A furnished apartment demo with a private living and sleeping area. The number of units and readiness were supplied by Kedu; the monthly sample rate and pictured layout are illustrative.'
  },
  {
    id: 'chala-single-rooms', kind: 'monthly', category: 'SINGLE ROOMS', title: 'Single room · Chala Town', subtitle: 'About 10 rooms · monthly occupancy', location: 'Chala Town, Taveta · exact street to confirm', count: 'About 10 rooms', rate: 1500, rateSource: 'sample', visual: 'single', accent: '#b9c7b5', guests: 1,
    details: 'Owner-provided count: about 10 single rooms in Chala Town. Kedu has not supplied the rent amount, so the amount shown is a fictional demo rate only.'
  },
  {
    id: 'bypass-bedsitters', kind: 'monthly', category: 'FURNISHED BEDSITTERS', title: 'Furnished bedsitter · Bypass Taveta', subtitle: '18 furnished studios · Mshapa Road', location: 'Bypass, Taveta · along Mshapa Road', count: '18 units listed', rate: 5500, rateSource: 'owner', visual: 'studio', accent: '#c1c6a1', guests: 2,
    details: 'Owner-provided information: 18 furnished studios (bedsitters) at KSh 5,500 per month. Current vacancy and exact building entrance should be confirmed with Kedu.'
  },
  {
    id: 'half-london-single-rooms', kind: 'monthly', category: 'SINGLE ROOMS', title: 'Single room · Half London', subtitle: '10 rooms · Bypass Tarmack Road', location: 'Half London, Taveta Town · Bypass Tarmack Road', count: '10 rooms · owner says ready', rate: 1200, rateSource: 'owner', visual: 'single', accent: '#c9b8a1', guests: 1,
    details: 'Owner-provided information: 10 ready single rooms in Half London at KSh 1,200 per month each. Availability should still be confirmed before a real tenancy.'
  },
  {
    id: 'short-stay-voi', kind: 'nightly', category: 'SHORT STAY · DEMO', title: 'Voi town stay', subtitle: 'Airbnb-style short-stay sample', location: 'Voi, Taita Taveta · town-level location only', count: 'Sample listing', rate: 4500, rateSource: 'sample', visual: 'city', accent: '#bdc7b1', guests: 2,
    details: 'Illustrative short-stay listing for the Voi area. Address, property, nightly price, amenities, platform status and calendar are sample data and are not verified.'
  },
  {
    id: 'short-stay-mombasa', kind: 'nightly', category: 'SHORT STAY · DEMO', title: 'Mombasa coastal stay', subtitle: 'Airbnb-style short-stay sample', location: 'Mombasa · town-level location only', count: 'Sample listing', rate: 7500, rateSource: 'sample', visual: 'coastal', accent: '#b5cdd0', guests: 3,
    details: 'Illustrative Mombasa accommodation concept. No beachfront, ocean view, specific address, Airbnb listing or live availability is represented.'
  },
  {
    id: 'short-stay-nairobi', kind: 'nightly', category: 'SHORT STAY · DEMO', title: 'Nairobi city stay', subtitle: 'Airbnb-style short-stay sample', location: 'Nairobi · town-level location only', count: 'Sample listing', rate: 6500, rateSource: 'sample', visual: 'city', accent: '#c5c6ce', guests: 2,
    details: 'Illustrative Nairobi stay concept with sample dates and pricing. Address, furnishings, operator, platform status and actual availability remain unconfirmed.'
  },
  {
    id: 'short-stay-mwatate', kind: 'nightly', category: 'SHORT STAY · DEMO', title: 'Mwatate countryside stay', subtitle: 'Airbnb-style short-stay sample', location: 'Mwatate, Taita Taveta · town-level location only', count: 'Sample listing', rate: 4200, rateSource: 'sample', visual: 'cottage', accent: '#c8c7a8', guests: 2,
    details: 'Illustrative Mwatate accommodation sample. This does not identify a real Kedu building, street address, view or live bookable unit.'
  },
  {
    id: 'short-stay-wundanyi', kind: 'nightly', category: 'SHORT STAY · DEMO', title: 'Wundanyi hillside stay', subtitle: 'Airbnb-style short-stay sample', location: 'Wundanyi, Taita Taveta · town-level location only', count: 'Sample listing', rate: 4000, rateSource: 'sample', visual: 'cottage', accent: '#b6c7b9', guests: 2,
    details: 'Illustrative Wundanyi stay concept with fictional images and sample nightly rate. Exact address, property, amenities and availability have not been confirmed.'
  },
  {
    id: 'short-stay-taveta', kind: 'nightly', category: 'SHORT STAY · DEMO', title: 'Taveta town stay', subtitle: 'Airbnb-style short-stay sample', location: 'Taveta Town · town-level location only', count: 'Sample listing', rate: 4500, rateSource: 'sample', visual: 'furnished', accent: '#c9b898', guests: 2,
    details: 'Illustrative Taveta short-stay sample. Any nightly price, address, furnishing, online-platform status and availability must be verified by Kedu.'
  },
];

const LOCATION_OPTIONS = [
  'Voi', 'Mombasa', 'Nairobi', 'Mwatate', 'Wundanyi', 'Taveta', 'Chala Town', 'Bypass Taveta', 'Half London'
];

function formatKes(amount) {
  return `KSh ${Number(amount || 0).toLocaleString('en-KE')}`;
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function daysBetween(start, end) {
  if (!start || !end) return 0;
  return Math.round((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000);
}

function ApartmentVisual({ listing, view }) {
  const accent = listing.accent || '#c9bea8';
  const inside = view === 'inside';
  const isCottage = listing.visual === 'cottage';
  const isCoastal = listing.visual === 'coastal';
  return <svg className={styles.visualSvg} viewBox="0 0 680 420" role="img" aria-label={`${listing.title}, schematic ${inside ? 'inside' : 'outside'} view`}>
    <defs>
      <linearGradient id={`sky-${listing.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={isCoastal ? '#d8edf0' : '#dce8ed'} /><stop offset="1" stopColor="#f4efe3" /></linearGradient>
      <linearGradient id={`wall-${listing.id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f5f1e8" /><stop offset="1" stopColor={accent} /></linearGradient>
    </defs>
    {inside ? <g>
      <rect width="680" height="420" fill="#e8e2d7" />
      <rect x="24" y="24" width="632" height="318" rx="3" fill={`url(#wall-${listing.id})`} />
      <path d="M24 342h632v54H24z" fill="#b69b7a" />
      <rect x="64" y="72" width="164" height="134" rx="2" fill="#d7e8e8" stroke="#fffaf1" strokeWidth="12" />
      <path d="M146 72v134M64 139h164" stroke="#f8f2e8" strokeWidth="9" />
      <path d="M56 67h180v18H56zM56 205h180v15H56z" fill="#a47e63" />
      <rect x="274" y="287" width="314" height="26" rx="4" fill="#8d765d" />
      <rect x="294" y="190" width="250" height="96" rx="15" fill={listing.visual === 'single' ? '#768a7c' : '#748691'} />
      <rect x="310" y="169" width="94" height="45" rx="12" fill="#fbf5e9" />
      <rect x="411" y="169" width="94" height="45" rx="12" fill="#eae3d7" />
      <path d="M294 258h250" stroke="#566a72" strokeWidth="6" />
      <rect x="451" y="86" width="140" height="102" rx="3" fill="#b89469" />
      <rect x="465" y="99" width="112" height="75" rx="2" fill="#efe9de" />
      <path d="M493 99v75M550 99v75" stroke="#c3b297" strokeWidth="3" />
      {listing.visual === 'studio' && <><rect x="41" y="272" width="153" height="49" fill="#d9cab2" /><rect x="44" y="258" width="147" height="14" fill="#8d765d" /><path d="M45 321v17M190 321v17" stroke="#785e47" strokeWidth="7" /></>}
      <rect x="53" y="230" width="18" height="70" rx="8" fill="#617861" /><circle cx="62" cy="221" r="24" fill="#8ca383" />
      <ellipse cx="360" cy="373" rx="204" ry="19" fill="#d9c7ad" opacity=".75" />
      <path d="M287 314v21M553 314v21" stroke="#735b46" strokeWidth="8" />
    </g> : <g>
      <rect width="680" height="420" fill={`url(#sky-${listing.id})`} />
      <circle cx="550" cy="79" r="37" fill="#f4d99a" />
      <path d="M0 287c106-28 172-11 258 2 115 17 228-23 422-2v133H0z" fill="#9ba888" />
      {isCottage ? <g>
        <path d="M154 224 338 91l190 133v137H154z" fill="#e6ddc8" stroke="#b6a68d" strokeWidth="6" />
        <path d="M133 229 337 75l214 154-18 23L338 111 153 252z" fill="#756454" />
        <rect x="208" y="251" width="68" height="111" fill="#8b7058" />
        <rect x="326" y="242" width="84" height="68" fill="#96b4bb" stroke="#f8f1e2" strokeWidth="9" />
        <path d="M367 242v68M326 276h84" stroke="#efe6d3" strokeWidth="5" />
        <rect x="454" y="248" width="48" height="64" fill="#92aeb3" stroke="#f8f1e2" strokeWidth="8" />
      </g> : <g>
        <rect x="143" y="115" width="393" height="222" fill="#eadfcf" stroke="#b7a78f" strokeWidth="5" />
        <path d="M130 117 339 57l220 60" fill="#756c60" />
        <rect x="177" y="151" width="82" height="68" fill="#8eabb1" stroke="#fbf3e6" strokeWidth="8" />
        <rect x="303" y="151" width="82" height="68" fill="#8eabb1" stroke="#fbf3e6" strokeWidth="8" />
        <rect x="429" y="151" width="78" height="68" fill="#8eabb1" stroke="#fbf3e6" strokeWidth="8" />
        <rect x="177" y="250" width="82" height="66" fill="#8eabb1" stroke="#fbf3e6" strokeWidth="8" />
        <rect x="303" y="250" width="82" height="66" fill="#8eabb1" stroke="#fbf3e6" strokeWidth="8" />
        <rect x="429" y="250" width="78" height="66" fill="#8eabb1" stroke="#fbf3e6" strokeWidth="8" />
        <path d="M163 230h354M163 329h354" stroke="#b39d7e" strokeWidth="9" />
        <rect x="310" y="273" width="63" height="64" fill="#8d7056" />
      </g>}
      <path d="M0 359h680v61H0z" fill="#a8a08b" />
      <path d="M264 420 339 363l74 57" fill="#e4d9c4" />
      <path d="M80 342c0-39 22-60 44-60 21 0 37 21 37 60M85 318c-26-22-24-48-6-55 22-9 36 14 40 31 7-29 23-41 39-31 18 12 9 39-8 55" fill="#708668" />
      <rect x="121" y="338" width="9" height="35" fill="#80674f" />
      <path d="M514 349c0-28 16-46 32-46s28 18 28 46M520 329c-18-17-18-35-4-42 16-8 28 9 30 22 7-20 18-29 30-20 13 9 6 29-6 40" fill="#809070" />
      <rect x="540" y="345" width="8" height="29" fill="#80674f" />
    </g>}
  </svg>;
}

export default function KeduApartmentsExperience() {
  const [customer, setCustomer] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [history, setHistory] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [filterLocation, setFilterLocation] = useState('all');
  const [views, setViews] = useState({});
  const [checkIn, setCheckIn] = useState(() => dateOffset(1));
  const [checkOut, setCheckOut] = useState(() => dateOffset(2));
  const [guests, setGuests] = useState('2');
  const [moveIn, setMoveIn] = useState(() => dateOffset(7));
  const [rentalMonths, setRentalMonths] = useState('1');
  const [pendingBooking, setPendingBooking] = useState(null);
  const [activeBooking, setActiveBooking] = useState(null);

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
        if (active && Array.isArray(saved)) setHistory(saved.slice(0, 5));
      } catch { /* Demo history is best-effort and local to this browser. */ }
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  const nights = daysBetween(checkIn, checkOut);
  const visibleListings = useMemo(() => LISTINGS.filter((listing) => {
    const matchesType = filterType === 'all' || listing.kind === filterType;
    const normalizeLocation = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const matchesLocation = filterLocation === 'all' || normalizeLocation(listing.location).includes(normalizeLocation(filterLocation));
    return matchesType && matchesLocation;
  }), [filterType, filterLocation]);

  function makeBooking(listing) {
    if (listing.kind === 'nightly' && nights < 1) {
      setError('Choose a check-out date at least one night after check-in.');
      return;
    }
    const multiplier = listing.kind === 'nightly' ? nights : Math.max(1, Number(rentalMonths) || 1);
    const period = listing.kind === 'nightly' ? `${checkIn} to ${checkOut} · ${nights} night${nights === 1 ? '' : 's'} · ${guests} guest${guests === '1' ? '' : 's'}` : `Move-in from ${moveIn} · ${multiplier} month${multiplier === 1 ? '' : 's'}`;
    const booking = {
      listingId: listing.id,
      title: listing.title,
      location: listing.location,
      kind: listing.kind,
      rate: listing.rate,
      rateSource: listing.rateSource,
      quantity: multiplier,
      rateUnit: listing.kind === 'nightly' ? 'night' : 'month',
      amount: listing.rate * multiplier,
      period,
    };
    setError('');
    setNotice('');
    setPendingBooking(booking);
    if (!customer) {
      setLoginOpen(true);
      return;
    }
    setActiveBooking(booking);
    setCheckoutOpen(true);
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
      if (pendingBooking) {
        setActiveBooking(pendingBooking);
        setCheckoutOpen(true);
      }
      setPendingBooking(null);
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
    setActiveBooking(null);
    setNotice('Signed out of the shared demo customer account.');
  }

  async function simulateMpesaPayment() {
    if (!activeBooking || !customer) return;
    setBusy(true);
    setError('');
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    const reference = `KD-APT-DEMO-${Date.now().toString(36).slice(-6).toUpperCase()}`;
    const mpesaReference = `MPESA-DEMO-${Date.now().toString(36).slice(-5).toUpperCase()}`;
    const item = {
      ...activeBooking,
      reference,
      mpesaReference,
      createdAt: new Date().toLocaleString('en-KE'),
      account: customer.email,
      status: 'Demo payment simulation complete · booking not confirmed',
    };
    const updated = [item, ...history].slice(0, 5);
    setHistory(updated);
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated)); } catch { /* Demo history remains available in memory. */ }
    setReceipt(item);
    setCheckoutOpen(false);
    setActiveBooking(null);
    setPendingBooking(null);
    setNotice('Demo payment flow complete. Nothing was reserved, charged or sent to Kedu.');
    setBusy(false);
  }

  const waMessage = encodeURIComponent('Hello Kedu, I would like to confirm a Kedu Apartments room or short-stay listing.');

  return <section className={styles.section} id="demo-storefront" aria-labelledby="apartments-title">
    <div className={styles.wrap}>
      <div className={styles.demoBanner} role="note">
        <ShieldCheck size={19} aria-hidden="true" />
        <div><strong>Public lodging demo · no real booking or charge</strong><span>Owner-provided Taveta counts and two monthly rents are shown as supplied. Other monthly rates, all six-city short-stay rates, dates, availability and unit details are sample data. Gallery artwork is schematic, not a photograph of an actual Kedu property. Sign-in, bookings and M-PESA are browser-only simulations; no real reservation, tenancy, lease or payment is created.</span></div>
      </div>

      <div className={styles.headingRow}>
        <div><p className={styles.eyebrow}>KEDU APARTMENTS · STAYS & RENTALS</p><h2 id="apartments-title">Find a place to stay.</h2><p className={styles.intro}>Browse furnished apartments, monthly bedsitters and rooms, plus Airbnb-style short-stay examples in Voi, Mombasa, Nairobi, Mwatate, Wundanyi and Taveta.</p></div>
        <div className={styles.accountBox}>
          <span className={styles.accountIcon}><CircleUserRound size={18} /></span>
          <div><strong>{customer ? 'Demo customer signed in' : 'Browse without an account'}</strong><small>{customer ? customer.email : 'Sign in only to start a booking or rent payment simulation.'}</small></div>
          {customer ? <button type="button" className={styles.textButton} onClick={signOutDemoCustomer}>Sign out</button> : <button type="button" className={styles.textButton} onClick={() => { setPendingBooking(null); setLoginOpen(true); }}>Sign in</button>}
        </div>
      </div>

      {notice && <p className={styles.notice} role="status"><CheckCircle2 size={16} />{notice}</p>}
      {error && !loginOpen && !checkoutOpen && <p className={styles.error} role="alert">{error}</p>}

      <div className={styles.filterPanel}>
        <div className={styles.filterHeading}><div><p className={styles.eyebrow}>SEARCH SAMPLE INVENTORY</p><h3>Choose stay type and location</h3></div><span className={styles.demoOnly}>DEMO CALENDAR · NOT LIVE</span></div>
        <div className={styles.filterControls}>
          <label className={styles.filterField}><span>Stay type</span><select value={filterType} onChange={(event) => setFilterType(event.target.value)}><option value="all">All stays and rentals</option><option value="nightly">Short stays · nightly</option><option value="monthly">Monthly rentals</option></select></label>
          <label className={styles.filterField}><span>Location</span><select value={filterLocation} onChange={(event) => setFilterLocation(event.target.value)}><option value="all">All locations</option>{LOCATION_OPTIONS.map((location) => <option key={location} value={location}>{location}</option>)}</select></label>
          {filterType !== 'monthly' && <>
            <label className={styles.filterField}><span>Check in</span><input type="date" min={dateOffset(0)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
            <label className={styles.filterField}><span>Check out</span><input type="date" min={checkIn || dateOffset(0)} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} /></label>
            <label className={styles.filterField}><span>Guests</span><select value={guests} onChange={(event) => setGuests(event.target.value)}><option value="1">1 guest</option><option value="2">2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option></select></label>
          </>}
          {filterType !== 'nightly' && <>
            <label className={styles.filterField}><span>Move-in date</span><input type="date" min={dateOffset(0)} value={moveIn} onChange={(event) => setMoveIn(event.target.value)} /></label>
            <label className={styles.filterField}><span>Months to preview</span><select value={rentalMonths} onChange={(event) => setRentalMonths(event.target.value)}><option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></label>
          </>}
        </div>
        <p className={styles.filterFootnote}><CalendarDays size={14} /> Dates and unit status are only used to preview totals; this page does not check a live availability calendar.</p>
      </div>

      <div className={styles.resultHeading}><div><span>{visibleListings.length} sample {visibleListings.length === 1 ? 'listing' : 'listings'}</span><strong>{filterType === 'nightly' ? 'Short stays' : filterType === 'monthly' ? 'Monthly rentals' : 'All Kedu stays and rentals'}</strong></div><span>All reservations are simulations</span></div>

      {visibleListings.length ? <div className={styles.listingGrid}>
        {visibleListings.map((listing) => {
          const view = views[listing.id] || 'inside';
          const quantity = listing.kind === 'nightly' ? nights : Math.max(1, Number(rentalMonths) || 1);
          const totalPreview = listing.rate * quantity;
          const priceSuffix = listing.kind === 'nightly' ? '/ night' : '/ month';
          return <article className={styles.listingCard} key={listing.id}>
            <div className={styles.visual}><ApartmentVisual listing={listing} view={view} /><span className={styles.visualBadge}>SCHEMATIC · NOT A PROPERTY PHOTO</span></div>
            <div className={styles.galleryControls} role="group" aria-label={`Schematic gallery for ${listing.title}`}>
              <button type="button" aria-pressed={view === 'outside'} className={view === 'outside' ? styles.galleryButtonActive : ''} onClick={() => setViews((current) => ({ ...current, [listing.id]: 'outside' }))}><Building2 size={13} /> Outside</button>
              <button type="button" aria-pressed={view === 'inside'} className={view === 'inside' ? styles.galleryButtonActive : ''} onClick={() => setViews((current) => ({ ...current, [listing.id]: 'inside' }))}><Home size={13} /> Inside</button>
            </div>
            <div className={styles.listingCopy}>
              <div className={styles.chipRow}><span className={styles.demoChip}>{listing.category}</span><span className={listing.rateSource === 'owner' ? styles.ownerChip : styles.sampleChip}>{listing.rateSource === 'owner' ? 'OWNER-PROVIDED RENT' : 'SAMPLE DATA'}</span></div>
              <h3>{listing.title}</h3><p className={styles.subtitle}>{listing.subtitle}</p>
              <p className={styles.location}><MapPin size={14} />{listing.location}</p>
              <p className={styles.details}>{listing.details}</p>
              <div className={styles.unitNote}><BedDouble size={15} /><span>{listing.count} · availability is not checked live</span></div>
              <div className={styles.featureLine}><Users size={14} /><span>Sample capacity: up to {listing.guests} guest{listing.guests === 1 ? '' : 's'}</span><span className={styles.featureDivider}>·</span><span>{listing.kind === 'nightly' ? 'Short stay' : 'Monthly tenancy'}</span></div>
              <div className={styles.priceRow}><span>{listing.rateSource === 'owner' ? 'Owner-provided rent' : 'Sample rate'}<small>{priceSuffix}</small></span><strong>{formatKes(listing.rate)}</strong></div>
              {listing.rateSource !== 'owner' && <p className={styles.priceDisclosure}>{listing.kind === 'nightly' ? 'Nightly rate is a fictional sample; confirm the real price with Kedu.' : 'Kedu has not provided this rent amount; the rate above is for demo calculations only.'}</p>}
              <button type="button" className={styles.bookButton} onClick={() => makeBooking(listing)} disabled={!authChecked && !customer}>{!customer ? listing.kind === 'nightly' ? 'Sign in to book a demo stay' : 'Sign in to preview monthly rent' : listing.kind === 'nightly' ? 'Continue to demo booking' : 'Continue to rent payment demo'} <ArrowRight size={16} /></button>
            </div>
          </article>;
        })}
      </div> : <div className={styles.emptyState}><Home size={23} /><strong>No sample listings match those filters</strong><p>Choose another location or stay type to continue browsing.</p><button type="button" onClick={() => { setFilterType('all'); setFilterLocation('all'); }}>Clear filters</button></div>}

      <section className={styles.bookingSteps} aria-labelledby="booking-steps-title">
        <div><p className={styles.eyebrow}>HOW THE DEMO WORKS</p><h3 id="booking-steps-title">Browse, review, simulate.</h3><p>This is a front-end prototype of a future stay and tenancy journey.</p></div>
        <ol><li><span>01</span><div><strong>Select a room or stay</strong><small>See the sample dates, term, rate and estimated total.</small></div></li><li><span>02</span><div><strong>Sign in with the demo customer</strong><small>The same shared Kedu customer account is used by storefront previews.</small></div></li><li><span>03</span><div><strong>Run the payment simulation</strong><small>No STK push, PIN, real payment, lease or reservation is created.</small></div></li></ol>
      </section>

      <div className={styles.contactStrip}><div><strong>Need current availability or a confirmed rate?</strong><span>Contact Kedu directly before travelling or making any payment.</span></div><a href={`https://wa.me/${CONTACT_NUMBER}?text=${waMessage}`} target="_blank" rel="noreferrer">Ask Kedu <ArrowRight size={15} /></a></div>

      {history.length > 0 && <section className={styles.history} aria-labelledby="history-title"><div><p className={styles.eyebrow}>THIS BROWSER ONLY</p><h3 id="history-title">Recent demo booking activity</h3></div><div className={styles.historyList}>{history.map((item) => <article key={item.reference}><strong>{item.title}</strong><span>{item.location}</span><small>{item.period} · {item.reference}</small><b>{formatKes(item.amount)} · simulation</b></article>)}</div></section>}
    </div>

    {loginOpen && <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLoginOpen(false); }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="login-title">
      <button type="button" className={styles.closeButton} aria-label="Close sign-in dialog" onClick={() => setLoginOpen(false)}><X size={18} /></button>
      <span className={styles.dialogIcon}><CircleUserRound size={22} /></span><p className={styles.eyebrow}>KEDU CUSTOMER ACCOUNT · DEMO</p><h2 id="login-title">Sign in to continue</h2><p>Use the shared fictional customer account to preview this booking. Do not enter real identity, contact or payment details.</p>
      <div className={styles.demoIdentity}><small>DEMO CUSTOMER</small><strong>{CUSTOMER_ACCOUNT.email}</strong></div>
      <div className={styles.warning}><ShieldCheck size={16} /><span>Demo sign-in only. It does not create a real customer account or send information to Kedu.</span></div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="button" className={styles.bookButton} onClick={signInDemoCustomer} disabled={busy}>{busy ? 'Signing in…' : 'Continue with demo customer account'} <ArrowRight size={16} /></button>
    </section></div>}

    {checkoutOpen && activeBooking && <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="checkout-title">
      <button type="button" className={styles.closeButton} aria-label="Close payment simulation" onClick={() => setCheckoutOpen(false)}><X size={18} /></button>
      <span className={styles.dialogIcon}><CalendarDays size={21} /></span><p className={styles.eyebrow}>BOOKING & RENT PAYMENT SIMULATION</p><h2 id="checkout-title">Review your demo request</h2>
      <div className={styles.checkoutSummary}><strong>{activeBooking.title}</strong><span><MapPin size={14} />{activeBooking.location}</span><small>{activeBooking.period}</small><small>{formatKes(activeBooking.rate)} / {activeBooking.rateUnit} × {activeBooking.quantity}</small><b>{formatKes(activeBooking.amount)}</b></div>
      {activeBooking.rateSource !== 'owner' && <div className={styles.warning}><ShieldCheck size={16} /><span>This rate is sample data, not a Kedu price offer. Your simulated total is only for prototype testing.</span></div>}
      <div className={styles.paymentBox}><span className={styles.paymentBadge}>M-PESA SIMULATION</span><p>For a real service, a payment provider would present an approved prompt after you confirm the amount. This prototype does not request a phone number or PIN, send an STK push, or charge money.</p></div>
      <div className={styles.totalRow}><span>Demo total · no charge</span><strong>{formatKes(activeBooking.amount)}</strong></div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="button" className={styles.bookButton} onClick={simulateMpesaPayment} disabled={busy}>{busy ? 'Simulating…' : 'Simulate M-PESA payment · no charge'} <ArrowRight size={16} /></button>
      <p className={styles.modalFootnote}>A completed demo does not reserve the room, confirm a stay or create a tenancy agreement.</p>
    </section></div>}

    {receipt && <div className={styles.overlay} role="presentation"><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="receipt-title">
      <span className={styles.receiptIcon}><CheckCircle2 size={24} /></span><p className={styles.eyebrow}>SIMULATION COMPLETE · NOTHING WAS CHARGED</p><h2 id="receipt-title">Demo reference created</h2><div className={styles.receiptRef}>{receipt.reference}</div><p>{receipt.title} · {receipt.period}</p><div className={styles.receiptRow}><span>Simulated amount</span><strong>{formatKes(receipt.amount)}</strong></div><div className={styles.receiptRow}><span>Sample M-PESA reference</span><strong>{receipt.mpesaReference}</strong></div><p className={styles.receiptWarning}>This receipt exists only in this browser. It is not a booking confirmation, tenancy, lease, M-PESA transaction or Kedu payment.</p><button type="button" className={styles.bookButton} onClick={() => setReceipt(null)}>Return to listings <ArrowRight size={16} /></button>
    </section></div>}
  </section>;
}
