'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight, BedDouble, CalendarDays, CheckCircle2, CircleUserRound,
  Clock3, Home, MapPin, MessageCircle, Phone, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import styles from './KeduApartmentsExperience.module.css';

const CUSTOMER_ACCOUNT = { id: 'customer', email: 'customer@kedu.demo', passcode: 'Kedu-Customer-Demo-2026' };
const HISTORY_KEY = 'kedu-apartments-chala-demo-bookings-v2';
const CONTACT_NUMBER = '254115036535';
const ROOM_RATE = 1200;
const PHOTOS = [
  { src: '/images/apartments/chala-exterior.webp', alt: 'Illustrative exterior of a modest low-rise apartment building in a small Kenyan town', label: 'The building' },
  { src: '/images/apartments/chala-room-daylight.webp', alt: 'Illustrative tidy single room with a bed and daylight from a window', label: 'Room in daylight' },
  { src: '/images/apartments/chala-room-evening.webp', alt: 'Illustrative view of a modest single room with a bed and small writing table', label: 'Room details' },
];

function formatKes(amount) {
  return `KSh ${Number(amount || 0).toLocaleString('en-KE')}`;
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function nightsBetween(start, end) {
  if (!start || !end) return 0;
  return Math.max(0, Math.round((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000));
}

function makeReference(prefix) {
  return `${prefix}-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

function Modal({ title, eyebrow, icon: Icon, onClose, children }) {
  return <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <button type="button" className={styles.closeButton} aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
      {Icon && <span className={styles.dialogIcon}><Icon size={21} /></span>}
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 id="dialog-title">{title}</h2>
      {children}
    </section>
  </div>;
}

export default function KeduApartmentsExperience() {
  const [customer, setCustomer] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [bookingStep, setBookingStep] = useState('review');
  const [booking, setBooking] = useState(null);
  const [history, setHistory] = useState([]);
  const [stayType, setStayType] = useState('monthly');
  const [checkIn, setCheckIn] = useState(() => dateOffset(1));
  const [checkOut, setCheckOut] = useState(() => dateOffset(2));
  const [moveIn, setMoveIn] = useState(() => dateOffset(7));
  const [rentalMonths, setRentalMonths] = useState('1');
  const [activePhoto, setActivePhoto] = useState(0);
  const [inquiryType, setInquiryType] = useState('interest');
  const [inquiry, setInquiry] = useState({ name: '', phone: '', preferredTime: '', consent: false });

  useEffect(() => {
    let active = true;
    const historyTimer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(HISTORY_KEY) || '[]');
        if (active && Array.isArray(saved)) setHistory(saved.slice(0, 3));
      } catch { /* The demo history is best-effort and browser-local. */ }
    }, 0);
    fetch('/api/os/demo-session', { cache: 'no-store' })
      .then((response) => response.json())
      .then((result) => { if (active && result.authenticated && result.account?.role === 'customer') setCustomer(result.account); })
      .catch(() => {})
      .finally(() => { if (active) setAuthChecked(true); });
    return () => { active = false; window.clearTimeout(historyTimer); };
  }, []);

  const nights = nightsBetween(checkIn, checkOut);
  const quantity = stayType === 'nightly' ? nights : Math.max(1, Number(rentalMonths) || 1);
  const unit = stayType === 'nightly' ? 'night' : 'month';
  const total = ROOM_RATE * quantity;
  const rateDisclosure = stayType === 'nightly'
    ? 'The KSh 1,200 figure is the room rate shared by Kedu; confirm the final nightly rate and dates with Kedu before paying.'
    : 'KSh 1,200 per month is the rent shared by Kedu. Availability and tenancy terms are confirmed directly by Kedu.';
  const period = useMemo(() => stayType === 'nightly'
    ? `${checkIn} to ${checkOut} · ${nights} night${nights === 1 ? '' : 's'}`
    : `Move-in ${moveIn} · ${quantity} month${quantity === 1 ? '' : 's'}`,
  [stayType, checkIn, checkOut, nights, moveIn, quantity]);

  function openBooking() {
    setError('');
    setModal('booking');
    setBookingStep(customer ? 'review' : 'signin');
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
      if (!response.ok || result.portal !== 'customer') throw new Error(result.error || 'Demo sign-in failed. Please try again.');
      const sessionResponse = await fetch('/api/os/demo-session', { cache: 'no-store' });
      const session = await sessionResponse.json();
      if (!session.authenticated || session.account?.role !== 'customer') throw new Error('The demo account could not be verified.');
      setCustomer(session.account);
      setBookingStep('review');
    } catch (loginError) {
      setError(loginError.message || 'Demo sign-in failed.');
    } finally {
      setBusy(false);
      setAuthChecked(true);
    }
  }

  async function signOut() {
    await fetch('/api/os/demo-logout', { method: 'POST' }).catch(() => {});
    setCustomer(null);
    setNotice('You are signed out. You can still browse, register interest or request a callback.');
  }

  function startBookingRequest() {
    if (stayType === 'nightly' && nights < 1) {
      setError('Choose a check-out date at least one night after check-in.');
      return;
    }
    if (!customer) {
      setBookingStep('signin');
      return;
    }
    const item = {
      reference: makeReference('KA'),
      title: 'Single room · Chala Town',
      location: 'Chala Town, Taveta, Taita Taveta County',
      stayType,
      period,
      quantity,
      unit,
      rate: ROOM_RATE,
      amount: total,
      customer: customer.email,
      status: 'Awaiting Kedu confirmation',
      createdAt: new Date().toLocaleString('en-KE'),
    };
    setBooking(item);
    const updatedHistory = [item, ...history.filter((entry) => entry.reference !== item.reference)].slice(0, 3);
    setHistory(updatedHistory);
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory)); } catch { /* Demo history remains in memory. */ }
    setBookingStep('pending');
    setError('');
  }

  function updateBooking(changes) {
    if (!booking) return;
    const next = { ...booking, ...changes };
    const updated = [next, ...history.filter((entry) => entry.reference !== next.reference)].slice(0, 3);
    setBooking(next);
    setHistory(updated);
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated)); } catch { /* Demo history remains in memory. */ }
  }

  function simulateConfirmation() {
    updateBooking({ status: 'Demo confirmed · payment due', confirmedAt: new Date().toLocaleString('en-KE') });
    setBookingStep('confirmed');
  }

  function simulatePayment() {
    if (!booking) return;
    setBusy(true);
    setError('');
    window.setTimeout(() => {
      updateBooking({
        status: 'Demo payment complete · not a real reservation',
        paymentStatus: 'Simulated M-PESA payment · no charge',
        mpesaReference: makeReference('MPESA-DEMO'),
        invoiceReference: makeReference('INV-DEMO'),
        paidAt: new Date().toLocaleString('en-KE'),
      });
      setBookingStep('complete');
      setBusy(false);
    }, 450);
  }

  function openInquiry(type) {
    setInquiryType(type);
    setInquiry({ name: '', phone: '', preferredTime: '', consent: false });
    setError('');
    setModal('inquiry');
  }

  function sendInquiry(event) {
    event.preventDefault();
    if (!inquiry.consent) {
      setError('Please agree to open WhatsApp with your message to Kedu.');
      return;
    }
    const purpose = inquiryType === 'callback' ? 'Please call me back about a Chala Town single room.' : 'I am interested in a Chala Town single room.';
    const message = [
      `Hello Kedu, ${purpose}`,
      `Name: ${inquiry.name.trim()}`,
      `Phone: ${inquiry.phone.trim()}`,
      inquiry.preferredTime ? `Preferred callback time: ${inquiry.preferredTime}` : '',
      `Room: single room in Chala Town · KSh ${ROOM_RATE.toLocaleString('en-KE')} stated rate`,
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/${CONTACT_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setModal(null);
    setNotice('WhatsApp opened with your message. Send it there to deliver your interest or callback request to Kedu.');
  }

  const whatsappGeneral = encodeURIComponent('Hello Kedu, please confirm the current availability and stay terms for the single rooms in Chala Town.');

  return <section className={styles.section} id="kedu-apartments" aria-labelledby="apartments-title">
    <div className={styles.wrap}>
      <div className={styles.topNote}><ShieldCheck size={17} /><span><strong>Viewing is open to everyone.</strong> Booking requires sign-in. Illustrative images; live availability and final booking confirmation are handled by Kedu.</span></div>

      <div className={styles.hero}>
        <div className={styles.heroImage}>
          <Image src={PHOTOS[activePhoto].src} alt={PHOTOS[activePhoto].alt} fill priority sizes="(max-width: 760px) 100vw, 58vw" />
          <span className={styles.imageLabel}><Sparkles size={13} /> ILLUSTRATIVE IMAGE · {PHOTOS[activePhoto].label.toUpperCase()}</span>
          <span className={styles.photoCount}>{activePhoto + 1} / {PHOTOS.length}</span>
        </div>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>KEDU APARTMENTS · CHALA TOWN</p>
          <h1 id="apartments-title">A simple room.<br /><em>A good place to land.</em></h1>
          <p className={styles.heroIntro}>Explore single rooms in Chala Town, Taveta. Look around first, then choose a short stay or a monthly rental when you’re ready.</p>
          <div className={styles.priceCard}><div><span>ROOM RATE SHARED BY KEDU</span><strong>{formatKes(ROOM_RATE)}<small> / selected period</small></strong></div><span className={styles.priceIcon}><BedDouble size={20} /></span></div>
          <p className={styles.priceNote}>The rate period depends on your stay choice. Confirm nightly terms, availability and any deposit with Kedu before paying.</p>
          <div className={styles.heroActions}><button type="button" className={styles.primaryButton} onClick={openBooking} disabled={!authChecked && !customer}>Book a room <ArrowRight size={17} /></button><button type="button" className={styles.secondaryButton} onClick={() => openInquiry('interest')}>Register interest</button></div>
          <div className={styles.loginHint}><CircleUserRound size={15} /><span>{customer ? `Signed in as ${customer.email}` : 'You’ll be asked to sign in only when you start a booking.'}</span>{customer && <button type="button" onClick={signOut}>Sign out</button>}</div>
        </div>
      </div>

      <div className={styles.gallery} aria-label="Illustrative room gallery">
        {PHOTOS.map((photo, index) => <button key={photo.src} type="button" className={`${styles.thumb} ${activePhoto === index ? styles.thumbActive : ''}`} onClick={() => setActivePhoto(index)} aria-label={`Show ${photo.label}`} aria-pressed={activePhoto === index}>
          <span className={styles.thumbImage}><Image src={photo.src} alt="" fill sizes="140px" /></span><span>{photo.label}</span>
        </button>)}
        <p>Artwork is illustrative and does not depict a confirmed Kedu property or room.</p>
      </div>

      <div className={styles.detailsGrid}>
        <div className={styles.aboutCard}><p className={styles.eyebrow}>THE ROOM</p><h2>Stay your way.</h2><p>Choose a day-by-day stay or rent by the month. Kedu will confirm the exact room, dates, final terms and payment instructions with you before the booking becomes real.</p>
          <div className={styles.quickFacts}><span><MapPin size={16} /><b>Chala Town</b><small>Taveta, Taita Taveta</small></span><span><Home size={16} /><b>Single room</b><small>One guest per room</small></span><span><Clock3 size={16} /><b>Flexible stay</b><small>Nightly or monthly</small></span></div>
          <div className={styles.actionRow}><button type="button" className={styles.linkButton} onClick={() => openInquiry('interest')}><MessageCircle size={16} /> Register interest</button><button type="button" className={styles.linkButton} onClick={() => openInquiry('callback')}><Phone size={16} /> Request a callback</button></div>
        </div>

        <div className={styles.bookingCard}>
          <div className={styles.cardHeading}><div><p className={styles.eyebrow}>PLAN YOUR STAY</p><h2>Choose your dates</h2></div><CalendarDays size={21} /></div>
          <div className={styles.stayTabs} role="group" aria-label="Choose stay type">
            <button type="button" className={stayType === 'nightly' ? styles.tabActive : ''} onClick={() => setStayType('nightly')} aria-pressed={stayType === 'nightly'}><span>Short stay</span><small>Book by the night</small></button>
            <button type="button" className={stayType === 'monthly' ? styles.tabActive : ''} onClick={() => setStayType('monthly')} aria-pressed={stayType === 'monthly'}><span>Rental</span><small>Book by the month</small></button>
          </div>
          {stayType === 'nightly' ? <div className={styles.dateGrid}>
            <label className={styles.field}><span>Check in</span><input type="date" min={dateOffset(0)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
            <label className={styles.field}><span>Check out</span><input type="date" min={checkIn || dateOffset(0)} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} /></label>
          </div> : <div className={styles.dateGrid}>
            <label className={styles.field}><span>Move-in date</span><input type="date" min={dateOffset(0)} value={moveIn} onChange={(event) => setMoveIn(event.target.value)} /></label>
            <label className={styles.field}><span>Rental term</span><select value={rentalMonths} onChange={(event) => setRentalMonths(event.target.value)}><option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></label>
          </div>}
          <div className={styles.totalPreview}><div><span>Estimate · {quantity} {unit}{quantity === 1 ? '' : 's'}</span><strong>{formatKes(total)}</strong></div><small>{rateDisclosure}</small></div>
          <button type="button" className={styles.primaryButton} onClick={openBooking}>Continue to booking <ArrowRight size={16} /></button>
          <p className={styles.cardFootnote}>No charge at this step. Kedu confirms availability before payment.</p>
        </div>
      </div>

      <section className={styles.journey} aria-labelledby="journey-title"><div><p className={styles.eyebrow}>YOUR BOOKING JOURNEY</p><h2 id="journey-title">Clear steps, from request to receipt.</h2><p>Try the complete sample flow. Nothing is reserved or charged in this demo.</p></div><ol>
        <li><span>01</span><div><strong>Choose your stay</strong><small>Browse freely and select dates or rental months.</small></div></li>
        <li><span>02</span><div><strong>Sign in & request</strong><small>Booking starts after customer sign-in.</small></div></li>
        <li><span>03</span><div><strong>Kedu confirms</strong><small>Review the booking slip and agreed terms.</small></div></li>
        <li><span>04</span><div><strong>Pay & get documents</strong><small>Preview an invoice and receipt after payment.</small></div></li>
      </ol></section>

      <div className={styles.contactStrip}><div><strong>Want to check a room before you book?</strong><span>Ask Kedu to confirm availability, nightly rate, rental terms and location details.</span></div><a href={`https://wa.me/${CONTACT_NUMBER}?text=${whatsappGeneral}`} target="_blank" rel="noreferrer">Message Kedu <ArrowRight size={15} /></a></div>

      {notice && <p className={styles.notice} role="status"><CheckCircle2 size={16} />{notice}</p>}
      {error && !modal && <p className={styles.error} role="alert">{error}</p>}

      {history.length > 0 && <section className={styles.history} aria-labelledby="history-title"><div><p className={styles.eyebrow}>THIS BROWSER ONLY</p><h2 id="history-title">Recent demo booking</h2></div><div>{history.map((item) => <article key={item.reference}><strong>{item.title}</strong><span>{item.period}</span><small>{item.reference} · {item.status}</small></article>)}</div></section>}
    </div>

    {modal === 'inquiry' && <Modal title={inquiryType === 'callback' ? 'Ask Kedu to call you' : 'Tell Kedu you’re interested'} eyebrow="CHALA TOWN · SINGLE ROOMS" icon={inquiryType === 'callback' ? Phone : MessageCircle} onClose={() => setModal(null)}>
      <p className={styles.modalIntro}>We’ll open WhatsApp with your message. Review it and press Send in WhatsApp to deliver it to Kedu. This page does not save your contact details.</p>
      <form className={styles.form} onSubmit={sendInquiry}>
        <label className={styles.field}><span>Your name</span><input required maxLength={100} autoComplete="name" value={inquiry.name} onChange={(event) => setInquiry((current) => ({ ...current, name: event.target.value }))} placeholder="Name" /></label>
        <label className={styles.field}><span>Phone number</span><input required type="tel" maxLength={30} autoComplete="tel" value={inquiry.phone} onChange={(event) => setInquiry((current) => ({ ...current, phone: event.target.value }))} placeholder="e.g. 07… or +254…" /></label>
        {inquiryType === 'callback' && <label className={styles.field}><span>Best time to call (optional)</span><select value={inquiry.preferredTime} onChange={(event) => setInquiry((current) => ({ ...current, preferredTime: event.target.value }))}><option value="">Any time</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label>}
        <label className={styles.consent}><input type="checkbox" checked={inquiry.consent} onChange={(event) => setInquiry((current) => ({ ...current, consent: event.target.checked }))} /><span>I agree to open WhatsApp with these details so I can send my request to Kedu.</span></label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primaryButton} type="submit">Open WhatsApp message <ArrowRight size={16} /></button>
      </form>
    </Modal>}

    {modal === 'booking' && <Modal title={bookingStep === 'signin' ? 'Sign in to book' : bookingStep === 'review' ? 'Review your room request' : bookingStep === 'pending' ? 'Request received' : bookingStep === 'confirmed' ? 'Your booking slip' : bookingStep === 'payment' ? 'Pay for your stay' : 'Invoice & receipt'} eyebrow="KEDU APARTMENTS · DEMO FLOW" icon={bookingStep === 'complete' ? CheckCircle2 : CalendarDays} onClose={() => setModal(null)}>
      {bookingStep === 'signin' && <>
        <p className={styles.modalIntro}>Viewing and enquiries don’t need an account. To preview a booking, sign in to the shared sample customer account.</p>
        <div className={styles.demoAccount}><small>DEMO CUSTOMER</small><strong>{CUSTOMER_ACCOUNT.email}</strong></div>
        <div className={styles.warning}><ShieldCheck size={16} /><span>Sample sign-in only. No real account is created and no personal payment details should be entered.</span></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="button" className={styles.primaryButton} onClick={signInDemoCustomer} disabled={busy}>{busy ? 'Signing in…' : 'Continue with demo account'} <ArrowRight size={16} /></button>
      </>}

      {bookingStep === 'review' && <>
        <div className={styles.summary}><strong>Single room · Chala Town</strong><span><MapPin size={14} /> Chala Town, Taveta</span><small>{stayType === 'nightly' ? 'Short stay' : 'Monthly rental'} · {period}</small><small>{formatKes(ROOM_RATE)} / {unit} × {quantity}</small><b>{formatKes(total)}</b></div>
        <div className={styles.warning}><ShieldCheck size={16} /><span>Availability and final terms still require Kedu’s confirmation. This action creates a browser-only demo request.</span></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="button" className={styles.primaryButton} onClick={startBookingRequest}>Request booking confirmation <ArrowRight size={16} /></button>
      </>}

      {bookingStep === 'pending' && booking && <>
        <div className={styles.statusBox}><span className={styles.statusDot} /><div><strong>Awaiting Kedu confirmation</strong><small>Request {booking.reference} · saved in this browser only</small></div></div>
        <div className={styles.summary}><strong>{booking.title}</strong><small>{booking.period}</small><b>{formatKes(booking.amount)} estimated</b></div>
        <p className={styles.modalIntro}>In a live service, Kedu would check room availability and confirm the exact terms with you. For this demo, advance the sample request to preview the booking slip and payment step.</p>
        <button type="button" className={styles.primaryButton} onClick={simulateConfirmation}>Simulate Kedu confirmation <ArrowRight size={16} /></button>
      </>}

      {bookingStep === 'confirmed' && booking && <>
        <div className={styles.document}><div className={styles.documentHead}><span>KEDU APARTMENTS</span><b>BOOKING SLIP · DEMO</b></div><h3>Room booking</h3><div className={styles.docRow}><span>Reference</span><strong>{booking.reference}</strong></div><div className={styles.docRow}><span>Guest</span><strong>{booking.customer}</strong></div><div className={styles.docRow}><span>Stay</span><strong>{booking.period}</strong></div><div className={styles.docRow}><span>Location</span><strong>Chala Town</strong></div><div className={styles.docTotal}><span>Amount due · estimate</span><strong>{formatKes(booking.amount)}</strong></div><small className={styles.documentFoot}>Illustrative slip only · room and terms must be confirmed by Kedu.</small></div>
        <div className={styles.warning}><ShieldCheck size={16} /><span>This is a simulated confirmation, not a real reservation. Pay only through payment instructions verified directly with Kedu.</span></div>
        <button type="button" className={styles.printButton} onClick={() => window.print()}>Print booking slip</button>
        <button type="button" className={styles.primaryButton} onClick={() => setBookingStep('payment')}>Continue to payment step <ArrowRight size={16} /></button>
      </>}

      {bookingStep === 'payment' && booking && <>
        <div className={styles.paymentBox}><span className={styles.paymentBadge}>M-PESA · SIMULATION ONLY</span><p>No phone number or PIN is requested. No STK push is sent and no money is charged. A live M-PESA checkout has not been connected.</p></div>
        <div className={styles.docTotal}><span>Demo amount · no charge</span><strong>{formatKes(booking.amount)}</strong></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="button" className={styles.primaryButton} onClick={simulatePayment} disabled={busy}>{busy ? 'Simulating payment…' : 'Simulate successful payment'} <ArrowRight size={16} /></button>
      </>}

      {bookingStep === 'complete' && booking && <>
        <div className={styles.successBanner}><CheckCircle2 size={18} /><span>Demo payment complete. No payment was taken.</span></div>
        <div className={styles.document}><div className={styles.documentHead}><span>KEDU APARTMENTS</span><b>INVOICE & RECEIPT · DEMO</b></div><h3>Payment record</h3><div className={styles.docRow}><span>Invoice</span><strong>{booking.invoiceReference}</strong></div><div className={styles.docRow}><span>Booking</span><strong>{booking.reference}</strong></div><div className={styles.docRow}><span>Stay</span><strong>{booking.period}</strong></div><div className={styles.docRow}><span>Payment ref.</span><strong>{booking.mpesaReference}</strong></div><div className={styles.docRow}><span>Payment status</span><strong>Simulated · no charge</strong></div><div className={styles.docTotal}><span>Total shown</span><strong>{formatKes(booking.amount)}</strong></div><small className={styles.documentFoot}>Browser-only sample document · not a tax invoice, M-PESA receipt or proof of a real payment.</small></div>
        <p className={styles.modalIntro}>In the live journey, an invoice and payment receipt should be issued only after the provider verifies the payment and Kedu confirms the booking.</p>
        <button type="button" className={styles.printButton} onClick={() => window.print()}>Print invoice & receipt</button>
        <button type="button" className={styles.secondaryButton} onClick={() => setModal(null)}>Done</button>
      </>}
    </Modal>}
  </section>;
}
