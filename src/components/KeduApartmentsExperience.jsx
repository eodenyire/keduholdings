'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, BedDouble, CalendarDays, CheckCircle2, CircleUserRound,
  Clock3, Home, MapPin, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import styles from './KeduApartmentsExperience.module.css';

const LEGACY_DEMO_HISTORY_KEY = 'kedu-apartments-chala-demo-bookings-v2';
const CONTACT_NUMBER = '254115036535';
const IDENTITY_NEXT = '/OS/identity?next=%2Fbusinesses%2Fkedu-apartments';
const PHOTOS = [
  { src: '/images/apartments/chala-exterior.webp', alt: 'Illustrative exterior of a modest low-rise apartment building in a small Kenyan town', label: 'The building' },
  { src: '/images/apartments/chala-room-daylight.webp', alt: 'Illustrative tidy single room with a bed and daylight from a window', label: 'Room in daylight' },
  { src: '/images/apartments/chala-room-evening.webp', alt: 'Illustrative view of a modest single room with a bed and small writing table', label: 'Room details' },
];

function formatKes(amount) { return `KSh ${Number(amount || 0).toLocaleString('en-KE')}`; }
function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function nightsBetween(start, end) {
  if (!start || !end) return 0;
  return Math.max(0, Math.round((new Date(`${end}T00:00:00Z`) - new Date(`${start}T00:00:00Z`)) / 86400000));
}
function addMonths(dateString, months) {
  const [year, month, day] = dateString.split('-').map(Number);
  const monthIndex = month - 1 + Number(months);
  const targetYear = year + Math.floor(monthIndex / 12);
  const targetMonth = ((monthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDay);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
}
function unitName(unitType) { return unitType === 'single_room' ? 'Single room' : unitType === 'studio_bedsitter' ? 'Bedsitter' : 'Room'; }

function Modal({ title, eyebrow, icon: Icon, onClose, children }) {
  return <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <button type="button" className={styles.closeButton} aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
      {Icon && <span className={styles.dialogIcon}><Icon size={21} /></span>}
      <p className={styles.eyebrow}>{eyebrow}</p><h2 id="dialog-title">{title}</h2>{children}
    </section>
  </div>;
}

export default function KeduApartmentsExperience() {
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [propertyListings, setPropertyListings] = useState([]);
  const [propertyAmenities, setPropertyAmenities] = useState([]);
  const [databaseListingsLoaded, setDatabaseListingsLoaded] = useState(false);
  const [listingsError, setListingsError] = useState(false);
  const [customerState, setCustomerState] = useState('loading');
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [selectedListing, setSelectedListing] = useState(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [stayType, setStayType] = useState('monthly');
  const [checkIn, setCheckIn] = useState(() => dateOffset(7));
  const [checkOut, setCheckOut] = useState(() => dateOffset(8));
  const [rentalMonths, setRentalMonths] = useState('1');
  const [paymentInputs, setPaymentInputs] = useState({});

  useEffect(() => {
    try { window.localStorage.removeItem(LEGACY_DEMO_HISTORY_KEY); } catch { /* Remove only the retired browser-demo data. */ }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/kedu-apartments/listings', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Current listings are unavailable.');
        const listings = (result.properties || []).flatMap((property) => (property.inventory || []).map((group) => {
          const type = unitName(group.unitType);
          const shortStay = group.bookingMode === 'short_stay' && group.furnished === true && Number(group.nightlyRateKsh) > 0;
          return {
            id: group.id,
            propertyName: property.name,
            title: `${type} · ${property.name}`,
            location: property.directions,
            rate: shortStay ? Number(group.nightlyRateKsh) : Number(group.monthlyRentKsh),
            bookingMode: shortStay ? 'short_stay' : 'monthly',
            totalUnits: Number(group.totalUnits),
            availableUnits: Number(group.availableUnits),
            type,
            detail: shortStay
              ? `Furnished short-stay item · nightly price configured by Kedu. Date availability is checked again during admin review.`
              : `Unfurnished monthly rental · ${group.availableUnits} currently marked available of ${group.totalUnits}. Date availability is checked again during admin review.`,
            amenities: property.amenities || [],
          };
        }));
        if (active) {
          setPropertyListings(listings);
          setPropertyAmenities([...new Set(listings.flatMap((listing) => listing.amenities))]);
          setDatabaseListingsLoaded(true);
        }
      })
      .catch(() => { if (active) { setListingsError(true); setDatabaseListingsLoaded(true); } });
    return () => { active = false; };
  }, []);

  async function loadCustomer() {
    setCustomerState('loading');
    try {
      const response = await fetch('/api/kedu-apartments/customer', { cache: 'no-store', credentials: 'same-origin' });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) { setCustomerState('unauthenticated'); setProfile(null); setRequests([]); return; }
      if (!response.ok) {
        setCustomerState(result.status || 'unavailable');
        setError(result.error || 'Complete email confirmation and your Kedu Identity authenticator check.');
        return;
      }
      setProfile(result.profile);
      setRequests(result.requests || []);
      setCustomerState(result.profile?.applicant_status || 'not_applied');
      if (result.profile) { setFullName(result.profile.full_name); setPhone(result.profile.phone); }
      setError('');
    } catch {
      setCustomerState('unavailable');
      setError('The customer portal could not be reached. Please try again.');
    }
  }

  async function postCustomer(payload, successMessage) {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/kedu-apartments/customer', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
      setNotice(successMessage);
      await loadCustomer();
      return true;
    } catch (requestError) {
      setError(requestError.message || 'The request could not be completed.');
      return false;
    } finally { setBusy(false); }
  }

  async function openBooking(listing) {
    setSelectedListing(listing);
    setStayType(listing.bookingMode);
    setError(''); setNotice(''); setModal('booking');
    await loadCustomer();
  }

  async function submitApplicant(event) {
    event.preventDefault();
    await postCustomer({ action: 'apply', fullName, phone }, 'Your customer application was submitted for Kedu staff review.');
  }

  async function submitBooking(event) {
    event.preventDefault();
    if (!selectedListing) return;
    const isShortStay = selectedListing.bookingMode === 'short_stay';
    const months = isShortStay ? null : Number(rentalMonths);
    const startDate = isShortStay ? checkIn : checkIn;
    const endDate = isShortStay ? checkOut : addMonths(checkIn, months);
    if (isShortStay && nightsBetween(startDate, endDate) < 1) return setError('Choose a check-out date at least one night after check-in.');
    await postCustomer({ action: 'create_request', inventoryId: selectedListing.id, stayType: selectedListing.bookingMode, startDate, endDate, months }, 'Your room request was sent for availability and terms review. No payment is due until Kedu approves it.');
  }

  async function submitPayment(event, request) {
    event.preventDefault();
    const values = paymentInputs[request.id] || {};
    const submitted = await postCustomer({ action: 'submit_payment', requestId: request.id, paymentProof: values.proof || '', customerReference: values.reference || '' }, 'Your payment evidence is recorded as unverified. Kedu Finance must match it to the Till statement before confirmation or a receipt.');
    if (submitted) setPaymentInputs((current) => ({ ...current, [request.id]: { proof: '', reference: '' } }));
  }

  const monthlyListings = propertyListings.filter((listing) => listing.bookingMode === 'monthly');
  const shortStayListings = propertyListings.filter((listing) => listing.bookingMode === 'short_stay');
  const primaryListing = monthlyListings[0] || shortStayListings[0] || null;
  const nights = nightsBetween(checkIn, checkOut);
  const amountPreview = selectedListing?.bookingMode === 'short_stay'
    ? (nights > 0 ? selectedListing.rate * nights : null)
    : selectedListing ? selectedListing.rate * Number(rentalMonths) : null;

  return <section className={styles.section} id="kedu-apartments" aria-labelledby="apartments-title">
    <div className={styles.wrap}>
      <div className={styles.topNote}><ShieldCheck size={17} /><span><strong>Kedu Apartments · Taita Taveta</strong> New customers use Kedu Identity, submit an application for staff review, then request a room. Payment instructions appear only after a booking request is approved. Tenant portal access is granted separately after tenancy is established.</span></div>

      <div className={styles.hero}>
        <div className={styles.heroImage}>
          <Image src={PHOTOS[activePhoto].src} alt={PHOTOS[activePhoto].alt} fill priority sizes="(max-width: 760px) 100vw, 58vw" />
          <span className={styles.imageLabel}><Sparkles size={13} /> ILLUSTRATIVE IMAGE · {PHOTOS[activePhoto].label.toUpperCase()}</span>
          <span className={styles.photoCount}>{activePhoto + 1} / {PHOTOS.length}</span>
        </div>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>KEDU APARTMENTS · {primaryListing?.propertyName?.toUpperCase() || 'ROOMS & STAYS'}</p>
          <h1 id="apartments-title">A simple room.<br /><em>A good place to land.</em></h1>
          <p className={styles.heroIntro}>Choose a furnished short stay or an unfurnished monthly rental. Published prices come from each explicitly configured item; every request is reviewed before payment.</p>
          <div className={styles.priceCard}><div><span>{primaryListing?.propertyName?.toUpperCase() || 'CURRENT LISTINGS'}</span><strong>{primaryListing ? formatKes(primaryListing.rate) : 'Browse below'}<small>{primaryListing ? (primaryListing.bookingMode === 'short_stay' ? ' / night' : ' / month') : ''}</small></strong></div><span className={styles.priceIcon}><BedDouble size={20} /></span></div>
          <p className={styles.priceNote}>No rate is inferred from another room type. Short-stay listings appear only after staff configure furnishing and a nightly price.</p>
          <div className={styles.heroActions}><Link href="/os/apartments-tenant" className={styles.primaryButton}>Existing tenant portal <ArrowRight size={17} /></Link><Link href={IDENTITY_NEXT} className={styles.secondaryButton}>Kedu Identity sign in / create account</Link></div>
          <div className={styles.loginHint}><CircleUserRound size={15} /><span>Customer accounts do not grant tenant access. Your Kedu Identity login can be used for this application and customer requests.</span></div>
        </div>
      </div>

      <div className={styles.gallery} aria-label="Illustrative room gallery">
        {PHOTOS.map((photo, index) => <button key={photo.src} type="button" className={`${styles.thumb} ${activePhoto === index ? styles.thumbActive : ''}`} onClick={() => setActivePhoto(index)} aria-label={`Show ${photo.label}`} aria-pressed={activePhoto === index}>
          <span className={styles.thumbImage}><Image src={photo.src} alt="" fill sizes="140px" /></span><span>{photo.label}</span>
        </button>)}
        <p>Artwork is illustrative and does not depict a confirmed Kedu property or room.</p>
      </div>

      <section className={styles.listings} aria-labelledby="property-listings-title">
        <div className={styles.listingsIntro}><p className={styles.eyebrow}>CURRENT KEDU REGISTER</p><h2 id="property-listings-title">Choose the kind of stay you need.</h2><p>Grouped listings are not a specific unit reservation. Staff confirm the exact unit and availability before payment is requested.</p></div>
        {shortStayListings.length > 0 && <><p className={styles.eyebrow}>FURNISHED · SHORT STAY</p><div className={styles.listingGrid}>{shortStayListings.map((listing) => <ListingCard key={listing.id} listing={listing} onBook={openBooking} />)}</div></>}
        {monthlyListings.length > 0 && <><p className={styles.eyebrow} style={{ marginTop: 24 }}>UNFURNISHED · MONTHLY RENTAL</p><div className={styles.listingGrid}>{monthlyListings.map((listing) => <ListingCard key={listing.id} listing={listing} onBook={openBooking} />)}</div></>}
        {propertyListings.length > 0 && <div className={styles.amenityNote}><strong>Property amenities</strong><div>{propertyAmenities.map((amenity) => <span key={amenity}>{amenity}</span>)}</div></div>}
        {!propertyListings.length && <p className={styles.listingDetail}>{listingsError ? 'The live property register could not be reached. No listing facts are being shown; contact Kedu to confirm current details.' : databaseListingsLoaded ? 'There are no customer-bookable listings configured right now. Contact Kedu for confirmed information.' : 'Loading current listings from Kedu’s property register…'}</p>}
      </section>

      <div className={styles.detailsGrid}>
        <div className={styles.aboutCard}><p className={styles.eyebrow}>HOW CUSTOMER ACCESS WORKS</p><h2>Identity first. Tenant access later.</h2><p>Create or sign in to Kedu Identity, complete email confirmation and the authenticator check, then submit a separate customer application. Kedu reviews that application. Approval lets you request a room; it does not create a lease or tenant portal assignment.</p>
          <div className={styles.quickFacts}><span><MapPin size={16} /><b>{primaryListing?.propertyName || 'Kedu Apartments'}</b><small>{primaryListing?.location || 'Taita Taveta'}</small></span><span><Home size={16} /><b>Choose your stay</b><small>Furnished short stay or monthly rental</small></span><span><Clock3 size={16} /><b>Admin reviewed</b><small>Availability and price confirmed before payment</small></span></div>
          <div className={styles.actionRow}><Link href={IDENTITY_NEXT} className={styles.linkButton}><CircleUserRound size={16} /> Create account or sign in</Link></div>
        </div>

        <div className={styles.bookingCard}>
          <div className={styles.cardHeading}><div><p className={styles.eyebrow}>CUSTOMER JOURNEY</p><h2>Request, review, then pay</h2></div><CalendarDays size={21} /></div>
          <div className={styles.totalPreview}><div><span>Before approval</span><strong>No payment due</strong></div><small>Request a room after your customer application is approved. Kedu staff check dates, capacity and the selected item’s configured price. Payment opens only after staff approve your request.</small></div>
          <Link href={IDENTITY_NEXT} className={styles.primaryButton}>Start with Kedu Identity <ArrowRight size={16} /></Link>
          <p className={styles.cardFootnote}>No instant reservation, online charge, invoice, or receipt is created by submitting a request.</p>
        </div>
      </div>

      <section className={styles.journey} aria-labelledby="journey-title"><div><p className={styles.eyebrow}>WHAT HAPPENS NEXT</p><h2 id="journey-title">A real review before money changes hands.</h2><p>Customer application approval and booking-request approval are separate. A booking does not create tenant access by itself.</p></div><ol>
        <li><span>01</span><div><strong>Create or use Kedu Identity</strong><small>Confirm your email and complete the authenticator check.</small></div></li>
        <li><span>02</span><div><strong>Apply as a customer</strong><small>Kedu staff review your basic customer application.</small></div></li>
        <li><span>03</span><div><strong>Request a listed room</strong><small>Staff review the selected dates, current availability and item rate.</small></div></li>
        <li><span>04</span><div><strong>Pay only after approval</strong><small>Use the displayed Till instructions and submit evidence for Finance reconciliation. Receipt details appear only after verification.</small></div></li>
      </ol></section>

      <div className={styles.contactStrip}><div><strong>Need help before applying?</strong><span>Ask Kedu to confirm current property details and the terms for an item.</span></div><a href={`https://wa.me/${CONTACT_NUMBER}?text=${encodeURIComponent('Hello Kedu, please help me with Kedu Apartments listings and customer booking steps.')}`} target="_blank" rel="noreferrer">Message Kedu <ArrowRight size={15} /></a></div>
      {notice && <p className={styles.notice} role="status"><CheckCircle2 size={16} />{notice}</p>}
      {error && !modal && <p className={styles.error} role="alert">{error}</p>}
    </div>

    {modal === 'booking' && selectedListing && <Modal title={`Request ${selectedListing.title}`} eyebrow={selectedListing.bookingMode === 'short_stay' ? 'FURNISHED · SHORT STAY' : 'UNFURNISHED · MONTHLY RENTAL'} icon={CalendarDays} onClose={() => { setModal(null); setError(''); }}>
      <p className={styles.modalIntro}>This submits a request, not a reservation. Kedu staff will review availability, dates and the rate for this item. Payment is unavailable until approval.</p>
      <div className={styles.summary}><strong>{selectedListing.title}</strong><span><MapPin size={14} />{selectedListing.location}</span><span>{selectedListing.bookingMode === 'short_stay' ? `${formatKes(selectedListing.rate)} per night` : `${formatKes(selectedListing.rate)} per month`}</span></div>
      {customerState === 'loading' && <p className={styles.modalIntro}>Checking your Kedu Identity session…</p>}
      {customerState === 'unauthenticated' && <><p className={styles.warning}><ShieldCheck size={15} /> Sign in or create a Kedu Identity account first. Email confirmation and MFA are required before submitting customer details.</p><Link href={IDENTITY_NEXT} className={styles.primaryButton}>Continue to Kedu Identity <ArrowRight size={16} /></Link></>}
      {['verification_required', 'mfa_required'].includes(customerState) && <><p className={styles.warning}><ShieldCheck size={15} />{customerState === 'mfa_required' ? 'Complete your Kedu Identity authenticator check, then return to request this item.' : 'Confirm your email address, then return to request this item.'}</p><Link href={IDENTITY_NEXT} className={styles.primaryButton}>Continue to Kedu Identity <ArrowRight size={16} /></Link></>}
      {customerState === 'unavailable' && <p className={styles.error} role="alert">{error || 'Customer service is unavailable. Please retry later.'}</p>}
      {customerState === 'not_applied' && <form className={styles.form} onSubmit={submitApplicant}>
        <p className={styles.modalIntro}>Submit your customer details for review. This creates no tenant membership, lease, booking or payment record.</p>
        <label className={styles.field}><span>Full name</span><input required maxLength={160} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} /></label>
        <label className={styles.field}><span>Phone number</span><input required type="tel" maxLength={30} autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="e.g. 07… or +254…" /></label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primaryButton} type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit customer application'} <ArrowRight size={16} /></button>
      </form>}
      {customerState === 'pending_review' && <div className={styles.statusBox}><span className={styles.statusDot} /><div><strong>Customer application under review</strong><small>Kedu staff must approve your application before you can request a room. You do not have tenant portal access yet.</small></div></div>}
      {customerState === 'declined' && <div className={styles.statusBox}><span className={styles.statusDot} /><div><strong>Application needs follow-up</strong><small>Please contact Kedu for next steps. A declined application cannot submit booking requests.</small></div></div>}
      {customerState === 'approved' && <>
        <p className={styles.successBanner}><CheckCircle2 size={15} /> Customer application approved. You may submit a room request below.</p>
        <form className={styles.form} onSubmit={submitBooking}>
          {selectedListing.bookingMode === 'short_stay' ? <div className={styles.dateGrid}>
            <label className={styles.field}><span>Check-in</span><input required type="date" min={dateOffset(0)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
            <label className={styles.field}><span>Check-out</span><input required type="date" min={checkIn || dateOffset(0)} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} /></label>
          </div> : <div className={styles.dateGrid}>
            <label className={styles.field}><span>Move-in date</span><input required type="date" min={dateOffset(0)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
            <label className={styles.field}><span>Requested term</span><select value={rentalMonths} onChange={(event) => setRentalMonths(event.target.value)}><option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></label>
          </div>}
          <div className={styles.totalPreview}><div><span>{selectedListing.bookingMode === 'short_stay' ? `${nights} night${nights === 1 ? '' : 's'} · item rate` : `${rentalMonths} month${Number(rentalMonths) === 1 ? '' : 's'} · item rate`}</span><strong>{amountPreview ? formatKes(amountPreview) : '—'}</strong></div><small>Planning amount from this item’s configured rate only. It is not payable unless Kedu approves the request and confirms the amount.</small></div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primaryButton} type="submit" disabled={busy || (selectedListing.bookingMode === 'short_stay' && nights < 1)}>{busy ? 'Sending request…' : 'Send booking request for review'} <ArrowRight size={16} /></button>
        </form>
        <div className={styles.history}>
          <div><p className={styles.eyebrow}>YOUR CUSTOMER REQUESTS</p><h2>Requests &amp; payment status</h2></div>
          <div>{requests.length ? requests.map((request) => <RequestCard key={request.id} request={request} paymentInputs={paymentInputs} setPaymentInputs={setPaymentInputs} busy={busy} onPayment={(event) => submitPayment(event, request)} />) : <p className={styles.modalIntro}>No customer booking requests yet.</p>}</div>
        </div>
      </>}
      {error && customerState !== 'not_applied' && customerState !== 'approved' && !['unauthenticated', 'verification_required', 'mfa_required', 'unavailable'].includes(customerState) && <p className={styles.error} role="alert">{error}</p>}
    </Modal>}
  </section>;
}

function ListingCard({ listing, onBook }) {
  return <article className={styles.listingCard}>
    <div className={styles.listingCardTop}><span>{listing.bookingMode === 'short_stay' ? 'Furnished · short stay' : 'Unfurnished · rental'}</span><small>{listing.availableUnits} available of {listing.totalUnits}</small></div>
    <h3>{listing.title}</h3><p className={styles.listingLocation}><MapPin size={15} />{listing.location}</p>
    <div className={styles.listingPrice}><strong>{formatKes(listing.rate)}</strong><span>/ {listing.bookingMode === 'short_stay' ? 'night' : 'month'}</span></div>
    <p className={styles.listingDetail}>{listing.detail}</p>
    <div className={styles.listingActions}><button type="button" className={styles.primaryButton} onClick={() => onBook(listing)} disabled={listing.availableUnits < 1}>Request this item <ArrowRight size={14} /></button></div>
  </article>;
}

function RequestCard({ request, paymentInputs, setPaymentInputs, busy, onPayment }) {
  const values = paymentInputs[request.id] || {};
  const monthly = request.stay_type === 'monthly';
  const statusLabel = request.request_status.replaceAll('_', ' ');
  return <article>
    <strong>{request.request_code} · {request.property_name} · {monthly ? 'monthly rental' : 'short stay'}</strong>
    <span>{request.start_date} to {request.end_date} · {statusLabel}</span>
    {request.request_status === 'pending_review' && <small>No payment due. Waiting for Kedu staff review.</small>}
    {request.request_status === 'declined' && <small>Kedu did not approve this request. Contact Kedu if you need more information.</small>}
    {['payment_due', 'payment_submitted', 'confirmed'].includes(request.request_status) && <>
      <span>Approved amount: <b>{formatKes(request.quoted_amount_ksh)}</b> · {monthly ? `${formatKes(request.rate_ksh)}/month` : `${formatKes(request.rate_ksh)}/night`}</span>
      {request.request_status === 'payment_due' && <div className={styles.paymentBox}>
        <span className={styles.paymentBadge}>PAYMENT AFTER APPROVAL</span>
        <p>Pay the approved amount to Kedu Till <strong>155684</strong>, then submit your M-PESA reference or payment details below. Sending evidence does not mark the payment as paid.</p>
        <form className={styles.form} onSubmit={onPayment}>
          <label className={styles.field}><span>Payment evidence</span><textarea required maxLength={2000} value={values.proof || ''} onChange={(event) => setPaymentInputs((current) => ({ ...current, [request.id]: { ...values, proof: event.target.value } }))} placeholder="Describe the payment message or transaction evidence" /></label>
          <label className={styles.field}><span>M-PESA reference (unverified)</span><input maxLength={200} value={values.reference || ''} onChange={(event) => setPaymentInputs((current) => ({ ...current, [request.id]: { ...values, reference: event.target.value } }))} placeholder="Optional customer-supplied reference" /></label>
          <button className={styles.primaryButton} type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Send payment evidence for verification'}</button>
        </form>
      </div>}
      {request.request_status === 'payment_submitted' && <div className={styles.statusBox}><span className={styles.statusDot} /><div><strong>Payment evidence unverified</strong><small>Kedu Finance must reconcile it against the Till statement. No receipt is available yet.</small></div></div>}
      {request.request_status === 'confirmed' && request.payment?.payment_status === 'verified' && <div className={styles.successBanner}><CheckCircle2 size={15} /> Payment verified. Receipt reference: {request.payment.receipt_code}. Tenant portal/lease access is still handled separately by Kedu.</div>}
    </>}
  </article>;
}
