'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, BedDouble, CalendarDays, CheckCircle2, CircleUserRound,
  Clock3, Home, MapPin, MessageCircle, Phone, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import styles from './KeduApartmentsExperience.module.css';

const LEGACY_DEMO_HISTORY_KEY = 'kedu-apartments-chala-demo-bookings-v2';
const CONTACT_NUMBER = '254115036535';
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
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [stayType, setStayType] = useState('monthly');
  const [checkIn, setCheckIn] = useState(() => dateOffset(1));
  const [checkOut, setCheckOut] = useState(() => dateOffset(2));
  const [moveIn, setMoveIn] = useState(() => dateOffset(7));
  const [rentalMonths, setRentalMonths] = useState('1');
  const [activePhoto, setActivePhoto] = useState(0);
  const [inquiryType, setInquiryType] = useState('interest');
  const [includeStayPreference, setIncludeStayPreference] = useState(false);
  const [propertyListings, setPropertyListings] = useState([]);
  const [propertyAmenities, setPropertyAmenities] = useState([]);
  const [databaseListingsLoaded, setDatabaseListingsLoaded] = useState(false);
  const [listingsError, setListingsError] = useState(false);
  const [inquiryProperty, setInquiryProperty] = useState(null);
  const [inquiry, setInquiry] = useState({ name: '', phone: '', preferredTime: '', consent: false });

  useEffect(() => {
    try { window.localStorage.removeItem(LEGACY_DEMO_HISTORY_KEY); } catch { /* Old demo-only browser data is not needed by the live portal. */ }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/kedu-apartments/listings', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Current listings are unavailable.');
        const listings = (result.properties || []).flatMap((property) => (property.inventory || []).map((group) => {
          const type = group.unitType === 'single_room' ? 'Single room' : 'Bedsitter';
          const plural = group.unitType === 'single_room' ? 'rooms' : 'bedsitters';
          return {
            id: group.id,
            propertyName: property.name,
            title: `${type}${Number(group.totalUnits) === 1 ? '' : 's'} · ${property.name}`,
            location: property.directions,
            rate: Number(group.monthlyRentKsh),
            type,
            count: `${group.totalUnits} ${plural} · ${group.availableUnits} available`,
            detail: `Monthly rent · ${group.availableUnits} available of ${group.totalUnits}. Confirm current availability and terms with Kedu.`,
            amenities: property.amenities || [],
          };
        }));
        if (active) {
          setPropertyListings(listings);
          setPropertyAmenities([...new Set(listings.flatMap((listing) => listing.amenities))]);
          setInquiryProperty(listings[0] || null);
          setDatabaseListingsLoaded(true);
        }
      })
      .catch(() => { if (active) { setListingsError(true); setDatabaseListingsLoaded(true); } });
    return () => { active = false; };
  }, []);

  const nights = nightsBetween(checkIn, checkOut);
  const primaryListing = propertyListings[0] || null;
  const roomRate = Number(primaryListing?.rate || 0);
  const months = Math.max(1, Number(rentalMonths) || 1);
  const estimate = stayType === 'nightly' || !primaryListing ? null : roomRate * months;
  const rateDisclosure = stayType === 'nightly'
    ? 'Nightly prices are not listed. Ask Kedu to confirm a short-stay rate and availability; monthly rent is not a nightly price.'
    : primaryListing ? `${formatKes(roomRate)} per month is the listed rent for ${primaryListing.propertyName}. The amount shown is an estimate only; confirm availability and tenancy terms with Kedu.` : 'There are no active monthly listings at the moment. Contact Kedu to ask about upcoming rooms.';

  function openInquiry(type, propertyId = null, includePreference = false) {
    const selected = propertyListings.find((listing) => listing.id === propertyId)
      || propertyListings[0]
      || null;
    if (!selected) {
      setNotice('There are no active listings at the moment. Contact Kedu directly for information.');
      return;
    }
    if (includePreference && stayType === 'nightly' && nights < 1) {
      setNotice('Choose a check-out date at least one night after check-in before opening your inquiry.');
      return;
    }
    setInquiryProperty(selected);
    setInquiryType(type);
    setIncludeStayPreference(includePreference);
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
    const purpose = inquiryType === 'callback' ? `Please call me back about ${inquiryProperty.title}.` : `I am interested in ${inquiryProperty.title}.`;
    const message = [
      `Hello Kedu, ${purpose}`,
      `Name: ${inquiry.name.trim()}`,
      `Phone: ${inquiry.phone.trim()}`,
      inquiry.preferredTime ? `Preferred callback time: ${inquiry.preferredTime}` : '',
      includeStayPreference && stayType === 'nightly' ? `Preferred short-stay dates: ${checkIn} to ${checkOut} (${nights} nights)` : '',
      includeStayPreference && stayType === 'monthly' ? `Preferred move-in: ${moveIn}; desired term: ${months} month(s)` : '',
      `Property: ${inquiryProperty.title}`,
      `Location: ${inquiryProperty.location}`,
      `Monthly rent shown: KSh ${inquiryProperty.rate.toLocaleString('en-KE')}`,
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/${CONTACT_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setModal(null);
    setNotice('WhatsApp opened with your message. Send it there to deliver your inquiry or callback request to Kedu.');
  }

  const whatsappGeneral = encodeURIComponent('Hello Kedu, please confirm current Kedu Apartments listings, availability, monthly rent and tenancy terms.');

  return <section className={styles.section} id="kedu-apartments" aria-labelledby="apartments-title">
    <div className={styles.wrap}>
      <div className={styles.topNote}><ShieldCheck size={17} /><span><strong>Kedu Apartments · Taita Taveta</strong> Existing tenants use Kedu Identity to open their assigned tenant portal. This public page supports inquiries only; it does not create bookings, accept payments, or issue invoices or receipts.</span></div>

      <div className={styles.hero}>
        <div className={styles.heroImage}>
          <Image src={PHOTOS[activePhoto].src} alt={PHOTOS[activePhoto].alt} fill priority sizes="(max-width: 760px) 100vw, 58vw" />
          <span className={styles.imageLabel}><Sparkles size={13} /> ILLUSTRATIVE IMAGE · {PHOTOS[activePhoto].label.toUpperCase()}</span>
          <span className={styles.photoCount}>{activePhoto + 1} / {PHOTOS.length}</span>
        </div>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>KEDU APARTMENTS · {primaryListing?.propertyName?.toUpperCase() || 'ROOMS & BEDSITTERS'}</p>
          <h1 id="apartments-title">A simple room.<br /><em>A good place to land.</em></h1>
          <p className={styles.heroIntro}>Browse current room and bedsitter listings, monthly rents, availability, directions and amenities from Kedu’s property register.</p>
          <div className={styles.priceCard}><div><span>{primaryListing?.propertyName?.toUpperCase() || 'MONTHLY RENT'}</span><strong>{primaryListing ? formatKes(roomRate) : 'Ask Kedu'}<small>{primaryListing ? ' / month' : ''}</small></strong></div><span className={styles.priceIcon}><BedDouble size={20} /></span></div>
          <p className={styles.priceNote}>Monthly prices and room counts are managed in Kedu’s property register. Short-stay rates are not listed.</p>
          <div className={styles.heroActions}><Link href="/os/apartments-tenant" className={styles.primaryButton}>Tenant portal · Kedu Identity <ArrowRight size={17} /></Link><button type="button" className={styles.secondaryButton} onClick={() => openInquiry('interest')} disabled={!propertyListings.length}>Register interest</button></div>
          <div className={styles.loginHint}><CircleUserRound size={15} /><span>Existing tenants sign in with their Kedu Identity credentials to access their assigned tenant portal.</span></div>
        </div>
      </div>

      <div className={styles.gallery} aria-label="Illustrative room gallery">
        {PHOTOS.map((photo, index) => <button key={photo.src} type="button" className={`${styles.thumb} ${activePhoto === index ? styles.thumbActive : ''}`} onClick={() => setActivePhoto(index)} aria-label={`Show ${photo.label}`} aria-pressed={activePhoto === index}>
          <span className={styles.thumbImage}><Image src={photo.src} alt="" fill sizes="140px" /></span><span>{photo.label}</span>
        </button>)}
        <p>Artwork is illustrative and does not depict a confirmed Kedu property or room.</p>
      </div>

      <section className={styles.listings} aria-labelledby="property-listings-title">
        <div className={styles.listingsIntro}><p className={styles.eyebrow}>ROOMS &amp; BEDSITTERS</p><h2 id="property-listings-title">Find your place in Taveta.</h2><p>Monthly rents and availability shown here come from Kedu’s active property register.</p></div>
        <div className={styles.listingGrid}>{propertyListings.map((listing) => <article className={styles.listingCard} key={listing.id}>
          <div className={styles.listingCardTop}><span>{listing.type}</span>{listing.count && <small>{listing.count}</small>}</div>
          <h3>{listing.title}</h3><p className={styles.listingLocation}><MapPin size={15} />{listing.location}</p>
          <div className={styles.listingPrice}><strong>{formatKes(listing.rate)}</strong><span>/ month</span></div>
          <p className={styles.listingDetail}>{listing.detail}</p>
          <div className={styles.listingActions}><button type="button" className={styles.linkButton} onClick={() => openInquiry('interest', listing.id)}>Register interest</button><button type="button" className={styles.linkButton} onClick={() => openInquiry('callback', listing.id)}>Request a callback</button></div>
        </article>)}</div>
        {propertyListings.length ? <div className={styles.amenityNote}><strong>Property amenities</strong><div>{propertyAmenities.map((amenity) => <span key={amenity}>{amenity}</span>)}</div></div> : <p className={styles.listingDetail}>{listingsError ? 'The live property register could not be reached. No listing facts are being shown; contact Kedu to confirm current details.' : databaseListingsLoaded ? 'No active property listings are currently recorded. Contact Kedu for confirmed information.' : 'Loading current listings from Kedu’s property register…'}</p>}
      </section>

      <div className={styles.detailsGrid}>
        <div className={styles.aboutCard}><p className={styles.eyebrow}>THE ROOM</p><h2>Stay your way.</h2><p>Choose preferred dates or a rental term for your inquiry. Kedu confirms the exact room, availability, tenancy terms and payment instructions directly. This page does not reserve a room or create a booking.</p>
          <div className={styles.quickFacts}><span><MapPin size={16} /><b>{primaryListing?.propertyName || 'Kedu Apartments'}</b><small>{primaryListing?.location || 'Taita Taveta'}</small></span><span><Home size={16} /><b>{primaryListing?.type || 'Room'}</b><small>Monthly rental</small></span><span><Clock3 size={16} /><b>Monthly rent</b><small>{primaryListing ? `${formatKes(roomRate)}/month` : 'Contact Kedu'}</small></span></div>
          <div className={styles.actionRow}><button type="button" className={styles.linkButton} onClick={() => openInquiry('interest')} disabled={!propertyListings.length}><MessageCircle size={16} /> Register interest</button><button type="button" className={styles.linkButton} onClick={() => openInquiry('callback')} disabled={!propertyListings.length}><Phone size={16} /> Request a callback</button></div>
        </div>

        <div className={styles.bookingCard}>
          <div className={styles.cardHeading}><div><p className={styles.eyebrow}>PLAN AN INQUIRY</p><h2>Choose your dates</h2></div><CalendarDays size={21} /></div>
          <div className={styles.stayTabs} role="group" aria-label="Choose inquiry type">
            <button type="button" className={stayType === 'nightly' ? styles.tabActive : ''} onClick={() => setStayType('nightly')} aria-pressed={stayType === 'nightly'}><span>Short stay</span><small>Ask about nightly availability</small></button>
            <button type="button" className={stayType === 'monthly' ? styles.tabActive : ''} onClick={() => setStayType('monthly')} aria-pressed={stayType === 'monthly'}><span>Rental</span><small>Ask about monthly tenancy</small></button>
          </div>
          {stayType === 'nightly' ? <div className={styles.dateGrid}>
            <label className={styles.field}><span>Preferred check-in</span><input type="date" min={dateOffset(0)} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
            <label className={styles.field}><span>Preferred check-out</span><input type="date" min={checkIn || dateOffset(0)} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} /></label>
          </div> : <div className={styles.dateGrid}>
            <label className={styles.field}><span>Preferred move-in</span><input type="date" min={dateOffset(0)} value={moveIn} onChange={(event) => setMoveIn(event.target.value)} /></label>
            <label className={styles.field}><span>Desired term</span><select value={rentalMonths} onChange={(event) => setRentalMonths(event.target.value)}><option value="1">1 month</option><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></label>
          </div>}
          <div className={styles.totalPreview}><div><span>{stayType === 'nightly' ? `Preferred dates · ${nights} night${nights === 1 ? '' : 's'}` : `Rent estimate · ${months} month${months === 1 ? '' : 's'}`}</span><strong>{estimate === null ? 'Ask Kedu' : formatKes(estimate)}</strong></div><small>{rateDisclosure} This is not a quote, invoice, booking, or payment request.</small></div>
          <button type="button" className={styles.primaryButton} onClick={() => openInquiry('interest', null, true)}>Ask Kedu about availability <ArrowRight size={16} /></button>
          <p className={styles.cardFootnote}>This page only opens an inquiry draft. No room is reserved and no payment is collected.</p>
        </div>
      </div>

      <section className={styles.journey} aria-labelledby="journey-title"><div><p className={styles.eyebrow}>WHAT HAPPENS NEXT</p><h2 id="journey-title">A clear path, without false booking steps.</h2><p>This public page supports property inquiries. Existing tenants use Kedu Identity for their assigned tenant records.</p></div><ol>
        <li><span>01</span><div><strong>Review the register</strong><small>Browse the active property listings and published monthly rents.</small></div></li>
        <li><span>02</span><div><strong>Ask Kedu</strong><small>Send an inquiry draft through WhatsApp; press Send there to deliver it.</small></div></li>
        <li><span>03</span><div><strong>Confirm directly</strong><small>Kedu confirms room availability, move-in terms and payment instructions.</small></div></li>
        <li><span>04</span><div><strong>Use tenant access</strong><small>Current tenants sign in with Kedu Identity to view records allowed for their assignment.</small></div></li>
      </ol></section>

      <div className={styles.contactStrip}><div><strong>Need to check a room?</strong><span>Ask Kedu to confirm availability, rent, tenancy terms and location details.</span></div><a href={`https://wa.me/${CONTACT_NUMBER}?text=${whatsappGeneral}`} target="_blank" rel="noreferrer">Message Kedu <ArrowRight size={15} /></a></div>

      {notice && <p className={styles.notice} role="status"><CheckCircle2 size={16} />{notice}</p>}
      {error && !modal && <p className={styles.error} role="alert">{error}</p>}
    </div>

    {modal === 'inquiry' && inquiryProperty && <Modal title={inquiryType === 'callback' ? 'Ask Kedu to call you' : 'Tell Kedu you’re interested'} eyebrow={inquiryProperty.title.toUpperCase()} icon={inquiryType === 'callback' ? Phone : MessageCircle} onClose={() => setModal(null)}>
      <p className={styles.modalIntro}>We’ll open WhatsApp with your message. Review it and press Send in WhatsApp to deliver it to Kedu. This page does not save your contact details or create a booking.</p>
      <form className={styles.form} onSubmit={sendInquiry}>
        <label className={styles.field}><span>Your name</span><input required maxLength={100} autoComplete="name" value={inquiry.name} onChange={(event) => setInquiry((current) => ({ ...current, name: event.target.value }))} placeholder="Name" /></label>
        <label className={styles.field}><span>Phone number</span><input required type="tel" maxLength={30} autoComplete="tel" value={inquiry.phone} onChange={(event) => setInquiry((current) => ({ ...current, phone: event.target.value }))} placeholder="e.g. 07… or +254…" /></label>
        {inquiryType === 'callback' && <label className={styles.field}><span>Best time to call (optional)</span><select value={inquiry.preferredTime} onChange={(event) => setInquiry((current) => ({ ...current, preferredTime: event.target.value }))}><option value="">Any time</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label>}
        <label className={styles.consent}><input type="checkbox" checked={inquiry.consent} onChange={(event) => setInquiry((current) => ({ ...current, consent: event.target.checked }))} /><span>I agree to open WhatsApp with these details so I can send my request to Kedu.</span></label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primaryButton} type="submit">Open WhatsApp message <ArrowRight size={16} /></button>
      </form>
    </Modal>}
  </section>;
}
