'use client';

import { useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, FileText, Hotel,
  MapPin, MessageCircle, Plane, ShieldCheck, Sparkles, Stethoscope,
} from 'lucide-react';
import styles from './KeduSafarisExperience.module.css';

const whatsappNumber = '254115036535';

const serviceOptions = [
  { id: 'planning', label: 'Plan a trip or itinerary', icon: MapPin },
  { id: 'flights', label: 'Flights and air tickets', icon: Plane },
  { id: 'hotel', label: 'Hotels and stays', icon: Hotel },
  { id: 'safari', label: 'Safari planning', icon: Sparkles },
  { id: 'passport', label: 'Passport application guidance', icon: FileText },
  { id: 'visa', label: 'Visa or eVisa guidance', icon: ShieldCheck },
  { id: 'travelInfo', label: 'Travel requirements or health information', icon: Stethoscope },
];

const tripServices = ['planning', 'flights', 'hotel', 'safari', 'visa', 'travelInfo'];
const bookingServices = ['flights', 'hotel', 'safari'];
const documentServices = ['passport', 'visa', 'travelInfo'];
const interestOptions = ['Wildlife', 'Landscape', 'Culture', 'Family-friendly', 'Photography', 'Rest and relaxation'];

function hasAny(selected, ids) {
  return ids.some((id) => selected.includes(id));
}

export default function KeduSafarisExperience() {
  const [form, setForm] = useState({
    services: [],
    destination: '',
    destinationFlexible: false,
    departureFrom: '',
    dates: '',
    datesFlexible: false,
    tripType: 'Safari',
    travelers: '1',
    flightType: 'Return',
    cabin: 'No preference',
    airlinePreference: '',
    hotelArea: '',
    roomCount: '1',
    stayType: 'No preference',
    safariLength: '',
    interests: [],
    budget: '',
    nationality: '',
    applicationCountry: 'Kenya',
    passportRequest: '',
    applicationStatus: '',
    transitCountries: '',
    visaPurpose: 'Tourism or holiday',
    informationType: 'Entry or transit requirements',
    name: '',
    email: '',
    question: '',
    consent: false,
  });
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState('');
  const [whatsappHref, setWhatsappHref] = useState('');
  const [requestReference, setRequestReference] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const stages = useMemo(() => {
    const selected = form.services;
    const next = [{ id: 'services', title: 'Choose your request' }];
    if (hasAny(selected, tripServices)) next.push({ id: 'trip', title: 'Trip details' });
    if (hasAny(selected, bookingServices)) next.push({ id: 'options', title: 'Flight, stay, or safari preferences' });
    if (hasAny(selected, documentServices)) next.push({ id: 'documents', title: 'Travel documents and information' });
    next.push({ id: 'contact', title: 'Review and contact' });
    return next;
  }, [form.services]);

  const currentIndex = Math.min(stepIndex, stages.length - 1);
  const currentStage = stages[currentIndex];
  const setField = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setError('');
    setWhatsappHref('');
    setRequestReference('');
  };

  const toggleService = (id) => {
    setForm((previous) => ({
      ...previous,
      services: previous.services.includes(id)
        ? previous.services.filter((service) => service !== id)
        : [...previous.services, id],
    }));
    setError('');
    setWhatsappHref('');
    setRequestReference('');
  };

  const toggleInterest = (interest) => {
    setForm((previous) => ({
      ...previous,
      interests: previous.interests.includes(interest)
        ? previous.interests.filter((item) => item !== interest)
        : [...previous.interests, interest],
    }));
  };

  const validateStage = (stageId) => {
    if (stageId === 'services' && form.services.length === 0) return 'Choose at least one type of help to continue.';
    if (stageId === 'trip') {
      if (!form.destination.trim() && !form.destinationFlexible) return 'Enter a destination or choose “I’m still deciding.”';
      if (form.services.includes('visa') && !form.destination.trim()) return 'Enter the visa destination so we can identify the relevant official guidance.';
    }
    if (stageId === 'documents') {
      if (form.services.includes('passport') && !form.passportRequest) return 'Choose the passport application type you need help with.';
      if (form.services.includes('visa') && !form.nationality) return 'Choose the traveler’s nationality or passport-issuing country.';
      if (form.services.includes('visa') && !form.destination.trim()) return 'Enter the intended visa destination.';
    }
    if (stageId === 'contact') {
      if (!form.name.trim()) return 'Enter your name so Kedu can address the enquiry.';
      if (!form.consent) return 'Confirm that Kedu may use these details to respond to your enquiry.';
    }
    return '';
  };

  const goNext = () => {
    const issue = validateStage(currentStage.id);
    if (issue) {
      setError(issue);
      return;
    }
    setError('');
    setWhatsappHref('');
    setStepIndex((previous) => Math.min(previous + 1, stages.length - 1));
  };

  const goBack = () => {
    setError('');
    setWhatsappHref('');
    setStepIndex((previous) => Math.max(0, previous - 1));
  };

  const prepareWhatsApp = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    const issue = validateStage('contact');
    if (issue) {
      setError(issue);
      return;
    }
    const selectedNames = serviceOptions
      .filter((option) => form.services.includes(option.id))
      .map((option) => option.label)
      .join(', ');
    const lines = [
      'Hello Kedu Safaris. I am making a travel enquiry only; this is not a booking.',
      `Name: ${form.name.trim()}`,
      `Help requested: ${selectedNames}`,
      form.destination.trim() ? `Destination: ${form.destination.trim()}` : form.destinationFlexible ? 'Destination: I would like suggestions.' : '',
      form.departureFrom.trim() ? `Departing from: ${form.departureFrom.trim()}` : '',
      form.dates.trim() ? `Travel dates: ${form.dates.trim()}` : form.datesFlexible ? 'Travel dates: flexible.' : '',
      hasAny(form.services, tripServices) ? `Trip type: ${form.tripType}; travellers: ${form.travelers}` : '',
      form.services.includes('flights') ? `Flight: ${form.flightType}, ${form.cabin}${form.airlinePreference ? `; preferred airline: ${form.airlinePreference}` : ''}` : '',
      form.services.includes('hotel') ? `Stay: ${form.hotelArea || 'area to discuss'}; rooms: ${form.roomCount}; type: ${form.stayType}` : '',
      form.services.includes('safari') ? `Safari length: ${form.safariLength || 'to discuss'}${form.interests.length ? `; interests: ${form.interests.join(', ')}` : ''}` : '',
      form.budget.trim() ? `Approximate budget: ${form.budget.trim()}` : '',
      form.services.includes('passport') ? `Passport guidance: ${form.passportRequest}; application country: ${form.applicationCountry}${form.applicationStatus ? `; status: ${form.applicationStatus}` : ''}` : '',
      form.services.includes('visa') ? `Visa guidance: nationality/passport country ${form.nationality}; purpose ${form.visaPurpose}${form.transitCountries.trim() ? `; transit countries: ${form.transitCountries.trim()}` : ''}` : '',
      form.services.includes('travelInfo') ? `Travel information requested: ${form.informationType}` : '',
      form.email.trim() ? `Email: ${form.email.trim()}` : '',
      form.question.trim() ? `Additional note: ${form.question.trim()}` : '',
      'Please share suitable options, current provider terms, and any relevant official information. I understand prices and availability require confirmation, and government and health authorities make their own decisions.',
    ].filter(Boolean);
    const details = { ...form };
    delete details.name;
    delete details.email;
    delete details.question;
    delete details.consent;
    delete details.services;
    setIsSaving(true);
    setError('');
    setWhatsappHref('');
    setRequestReference('');
    try {
      const response = await fetch('/api/safaris/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.name.trim(),
          customerEmail: form.email.trim(),
          services: form.services,
          details,
          consent: form.consent,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.requestReference) {
        throw new Error(result.error || 'We could not save your enquiry. Please try again.');
      }
      setRequestReference(result.requestReference);
      setWhatsappHref(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`${lines.join('\n')}\nKedu enquiry reference: ${result.requestReference}`)}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'We could not save your enquiry. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderTripFields = () => (
    <div className={styles.fieldGrid}>
      <label className={styles.fieldWide}>Where would you like to go?
        <input value={form.destination} onChange={(event) => setField('destination', event.target.value)} placeholder="Country, town, or destination" autoComplete="off" />
      </label>
      <label className={styles.checkLine}><input type="checkbox" checked={form.destinationFlexible} onChange={(event) => setField('destinationFlexible', event.target.checked)} /> I’m still deciding and would like ideas</label>
      <label>Departing from
        <input value={form.departureFrom} onChange={(event) => setField('departureFrom', event.target.value)} placeholder="Town or airport" autoComplete="off" />
      </label>
      <label>Travel dates or date range
        <input value={form.dates} onChange={(event) => setField('dates', event.target.value)} placeholder="e.g. 12–19 August" autoComplete="off" />
      </label>
      <label className={styles.checkLine}><input type="checkbox" checked={form.datesFlexible} onChange={(event) => setField('datesFlexible', event.target.checked)} /> My dates are flexible</label>
      <label>What kind of trip?
        <select value={form.tripType} onChange={(event) => setField('tripType', event.target.value)}>
          <option>Safari</option><option>Holiday</option><option>Family visit</option><option>Business</option><option>Other</option>
        </select>
      </label>
      <label>Number of travellers
        <input type="number" min="1" max="30" value={form.travelers} onChange={(event) => setField('travelers', event.target.value)} />
      </label>
      <label className={styles.fieldWide}>Approximate budget and currency <span className={styles.optional}>(optional)</span>
        <input value={form.budget} onChange={(event) => setField('budget', event.target.value)} placeholder="e.g. KES 80,000 per person" />
      </label>
    </div>
  );

  return (
    <div className={styles.safarisPage}>
      <section className={styles.introSection} id="safaris-services" aria-labelledby="safaris-intro-title">
        <div className="wrap">
          <div className={styles.introGrid}>
            <div>
              <span className={styles.eyebrow}><i /> Travel planning · Taveta, Kenya</span>
              <h2 id="safaris-intro-title">Your journey,<br /><em>thoughtfully arranged.</em></h2>
            </div>
            <div className={styles.introCopy}>
              <p className={styles.lead}>From the first idea to the final itinerary, Kedu Safaris helps bring your travel details together.</p>
              <p>Tell us where you want to go, when you plan to travel, and what matters to you. We can gather flight and hotel options, coordinate bookings after you approve the terms, and help organize a clear itinerary for your trip.</p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.serviceSection} aria-labelledby="safaris-services-title">
        <div className="wrap">
          <div className={styles.sectionHeading}>
            <div><span className={styles.eyebrow}><i /> What we can help arrange</span><h2 id="safaris-services-title">Travel details,<br />in one clear plan.</h2></div>
            <p>Choose the support you need. We’ll share options and terms for you to review before a provider booking is requested.</p>
          </div>
          <div className={styles.serviceGrid}>
            <article className={styles.serviceCard}><span><Plane size={20} /></span><small>01 · AIR TRAVEL</small><h3>Flights and air tickets</h3><p>Compare routes, airline schedules, and fare options for your dates. Fares and seats can change until a provider confirms the booking and issues the ticket.</p></article>
            <article className={styles.serviceCard}><span><Hotel size={20} /></span><small>02 · PLACES TO STAY</small><h3>Hotels and accommodation</h3><p>Review stays by location, dates, budget, and preferences. We’ll share provider terms and cancellation conditions before you choose.</p></article>
            <article className={styles.serviceCard}><span><MapPin size={20} /></span><small>03 · TRIP PLANNING</small><h3>Itineraries and safaris</h3><p>Organize your dates, stops, stays, and planned activities into an itinerary. Activities and transport depend on confirmed providers and availability.</p></article>
            <article className={styles.serviceCard}><span><FileText size={20} /></span><small>04 · APPLICATION GUIDANCE</small><h3>Passport and visa support</h3><p>Get help understanding application steps and document checklists. Government authorities decide passport, visa, and eVisa applications.</p></article>
            <article className={styles.serviceCard}><span><ShieldCheck size={20} /></span><small>05 · TRAVEL READINESS</small><h3>Entry rules and travel notices</h3><p>We can help find official entry, transit, and travel-advisory information for your route. Rules can change; check again before departure.</p></article>
            <article className={styles.serviceCard}><span><Stethoscope size={20} /></span><small>06 · HEALTH INFORMATION</small><h3>Travel-health preparation</h3><p>We can point you to official health guidance and authorized providers for vaccination or certificate requirements, including yellow fever where applicable.</p></article>
          </div>
        </div>
      </section>

      <section className={styles.stepsSection} aria-labelledby="safaris-steps-title">
        <div className="wrap">
          <div className={styles.sectionHeading}>
            <div><span className={styles.eyebrow}><i /> How trip planning works</span><h2 id="safaris-steps-title">A clear process,<br />before you travel.</h2></div>
            <p>Options are checked for your brief. You stay in control of the choices and approval to proceed.</p>
          </div>
          <div className={styles.stepsGrid}>
            <article><span>01</span><h3>Share your plans</h3><p>Tell us your destination, dates, travellers, preferences, and the support you need.</p></article>
            <article><span>02</span><h3>Review options</h3><p>We gather suitable options and show the quoted terms, inclusions, and availability status.</p></article>
            <article><span>03</span><h3>Approve the details</h3><p>You choose what works. We seek your approval before asking a provider to proceed.</p></article>
            <article><span>04</span><h3>Receive confirmations</h3><p>We organize confirmed booking references and your itinerary after providers confirm the services.</p></article>
          </div>
        </div>
      </section>

      <section className={styles.localSection} id="safaris-taveta-logistics" aria-labelledby="safaris-local-title">
        <div className="wrap">
          <div className={styles.sectionHeading}>
            <div><span className={styles.eyebrow}><i /> Chala Town · Taveta coordination base</span><h2 id="safaris-local-title">Plan the last leg<br />of your journey.</h2></div>
            <p>Use these verified route and access references to plan questions. Kedu can help coordinate a transfer or stay after checking the dates, provider, route and current terms.</p>
          </div>
          <div className={styles.localGrid}>
            <article className={styles.localCard}><span><MapPin size={18} /></span><h3>Road access</h3><p>The Voi–Taveta A23 is a regional road corridor. Request a written transfer quote that states the provider, pickup point, destination, vehicle and luggage capacity, one-way/return basis, waiting time and total inclusions. No transfer or travel time is guaranteed until the provider confirms it.</p><a href="https://nema.go.ke/wp-content/uploads/2025/03/SESA-081-Final-Report-Teita-Estate-Master-Plan_compressed.pdf" target="_blank" rel="noreferrer">NEMA-hosted regional planning report <ArrowUpRight size={13} /></a></article>
            <article className={styles.localCard}><span><ArrowRight size={18} /></span><h3>Rail to Voi, then road</h3><p>Kenya Railways’ published Madaraka Express schedule lists Voi; Taveta is not listed as a passenger stop. Arrange a separate road transfer from Voi and reconfirm the current rail timetable, arrival station and pickup with each provider.</p><a href="https://www.krc.co.ke/wp-content/uploads/2026/01/Madaraka-Express-Passenger-Service-Train-Schedule.pdf" target="_blank" rel="noreferrer">Kenya Railways passenger schedule <ArrowUpRight size={13} /></a></article>
            <article className={styles.localCard}><span><ShieldCheck size={18} /></span><h3>Taveta–Holili border</h3><p>Taveta is listed as an active Kenyan land port of entry, and KRA identifies Taveta/Holili as a One-Stop Border Post. Published hours do not guarantee every transport or border service will be uninterrupted. For Tanzania travel, verify both countries’ entry rules for every traveller.</p><a href="https://immigration.go.ke/gazetted-ports-of-entry-and-exit-poes-and-location/" target="_blank" rel="noreferrer">Kenya Immigration port list <ArrowUpRight size={13} /></a><a href="https://www.kra.go.ke/news-center/blog/1677-the-role-of-kra-at-the-border" target="_blank" rel="noreferrer">KRA on Taveta/Holili OSBP <ArrowUpRight size={13} /></a></article>
            <article className={styles.localCard}><span><Sparkles size={18} /></span><h3>Tsavo West access</h3><p>KWS lists the Ziwani, Maktau and Lake Jipe gates among Tsavo West access points. Confirm current gate access, park fees, opening hours and vehicle requirements directly with KWS before setting the itinerary.</p><a href="https://kws.go.ke/park/tsavo-west-national-park/" target="_blank" rel="noreferrer">KWS Tsavo West guidance <ArrowUpRight size={13} /></a></article>
          </div>
          <div className={styles.stayLeads}>
            <div><span className={styles.eyebrow}><i /> Stay leads · not Kedu partners</span><h3>Accommodation to check directly</h3><p>These publicly listed options are leads only, not endorsements or confirmed arrangements. Check that each property is currently operating; confirm exact location, dates, room availability, total price, cancellation rules and transfer access directly before relying on it.</p></div>
            <ul>
              <li><a href="https://www.booking.com/hotel/ke/eko-holiday-homes-lake-chala-taveta.html" target="_blank" rel="noreferrer">EKO Holiday Homes, Lake Chala <ArrowUpRight size={13} /></a><span>Third-party listing; verify dates and access with the provider.</span></li>
              <li><a href="https://www.heritage-eastafrica.com/tented-camps" target="_blank" rel="noreferrer">Voyager Ziwani Tented Camp <ArrowUpRight size={13} /></a><span>Named in the Heritage Hotels camp collection; confirm current operation and terms.</span></li>
              <li><a href="https://www.booking.com/hotel/ke/lake-jipe-safari-camp.html" target="_blank" rel="noreferrer">Lake Jipe Eco Lodge <ArrowUpRight size={13} /></a><span>Third-party listing; reconfirm availability, location and transport arrangements.</span></li>
              <li><a href="https://kws.go.ke/park/tsavo-west-national-park/" target="_blank" rel="noreferrer">KWS Tsavo West accommodation and campsites <ArrowUpRight size={13} /></a><span>Check current booking process, fees, access and park rules with KWS.</span></li>
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.paymentSection} aria-labelledby="safaris-payment-title">
        <div className="wrap">
          <div className={styles.paymentPanel}>
            <div><span className={styles.eyebrow}><i /> Quote first · no online checkout</span><h2 id="safaris-payment-title">Clear terms before<br />any deposit.</h2><p>Safari packages are quote-only. After you approve a written quote, the requested deposit is 50% of the approved package total; the quote will show what is included, the balance due date, the verified payment recipient and item-specific supplier terms. M-Pesa Daraja is the intended payment gateway, but no payment is collected on this page and no live Safaris checkout is enabled.</p></div>
            <div className={styles.paymentDetails}>
              <article><strong>50%</strong><span>Deposit after written quote approval only</span></article>
              <article><strong>Quote-only</strong><span>Rates, availability and balance due date are confirmed in writing</span></article>
              <article><strong>Cancellation</strong><span>Send a cancellation request to Kedu in writing as soon as possible. The approved quote will state each provider’s deadline and refund/change rules before you pay. Any non-recoverable supplier cost must be itemized and disclosed; no Kedu cancellation fee is charged unless it is separately shown and accepted in the quote. A change is subject to provider availability and charges and needs your approval. Refunds depend on the supplier terms and amounts actually recovered; Kedu will not promise an unconfirmed refund.</span></article>
              <p className={styles.paymentNote}>Do not send an M-Pesa PIN, password or one-time code to Kedu. A saved enquiry or WhatsApp draft is not a booking, quote, payment request or booking confirmation.</p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.enquirySection} id="safaris-enquiry" aria-labelledby="safaris-enquiry-title">
        <div className="wrap">
          <div className={styles.enquiryIntro}>
            <div><span className={styles.eyebrow}><i /> Start with a few details</span><h2 id="safaris-enquiry-title">Where would you<br />like to go?</h2></div>
            <p>Answer only the questions that match your request. We first save the enquiry securely and show a reference; you can then open an unsent WhatsApp draft. This form does not book or pay for anything.</p>
          </div>
          <form className={styles.formCard} onSubmit={prepareWhatsApp}>
            <div className={styles.formTop}>
              <div><span className={styles.formKicker}>KEDU SAFARIS · TRAVEL ENQUIRY</span><h3>{currentStage.title}</h3></div>
              <span className={styles.stepCount}>STEP {currentIndex + 1} / {stages.length}</span>
            </div>
            <div className={styles.progressTrack} role="progressbar" aria-label="Enquiry form progress" aria-valuemin="1" aria-valuemax={stages.length} aria-valuenow={currentIndex + 1}><span style={{ width: `${((currentIndex + 1) / stages.length) * 100}%` }} /></div>

            {currentStage.id === 'services' && <fieldset className={styles.serviceChoices}>
              <legend>Select all that apply</legend>
              {serviceOptions.map((option) => {
                const Icon = option.icon;
                const checked = form.services.includes(option.id);
                return <label className={`${styles.choiceCard} ${checked ? styles.choiceSelected : ''}`} key={option.id}>
                  <input type="checkbox" checked={checked} onChange={() => toggleService(option.id)} />
                  <span className={styles.choiceIcon}><Icon size={19} /></span><span>{option.label}</span>{checked && <Check className={styles.choiceCheck} size={16} />}
                </label>;
              })}
            </fieldset>}

            {currentStage.id === 'trip' && <div className={styles.stageContent}>
              <p className={styles.stageHelp}>A few trip basics help us find relevant options. “I’m still deciding” is fine if you have not chosen a destination.</p>
              {renderTripFields()}
            </div>}

            {currentStage.id === 'options' && <div className={styles.stageContent}>
              <p className={styles.stageHelp}>These preferences are optional unless marked. Final prices and availability depend on the provider’s current offer.</p>
              {form.services.includes('flights') && <section className={styles.conditionalBlock} aria-labelledby="flight-preferences-title">
                <h4 id="flight-preferences-title"><Plane size={17} /> Flight preferences</h4>
                <div className={styles.fieldGrid}>
                  <label>Journey type<select value={form.flightType} onChange={(event) => setField('flightType', event.target.value)}><option>Return</option><option>One-way</option><option>Multi-city</option></select></label>
                  <label>Cabin preference<select value={form.cabin} onChange={(event) => setField('cabin', event.target.value)}><option>No preference</option><option>Economy</option><option>Premium economy</option><option>Business</option><option>First</option></select></label>
                  <label className={styles.fieldWide}>Preferred airline <span className={styles.optional}>(optional)</span><input value={form.airlinePreference} onChange={(event) => setField('airlinePreference', event.target.value)} placeholder="Any airline or your preference" /></label>
                </div>
              </section>}
              {form.services.includes('hotel') && <section className={styles.conditionalBlock} aria-labelledby="stay-preferences-title">
                <h4 id="stay-preferences-title"><Hotel size={17} /> Accommodation preferences</h4>
                <div className={styles.fieldGrid}>
                  <label>Preferred area <span className={styles.optional}>(optional)</span><input value={form.hotelArea} onChange={(event) => setField('hotelArea', event.target.value)} placeholder="Town, neighbourhood, or near a landmark" /></label>
                  <label>Number of rooms<select value={form.roomCount} onChange={(event) => setField('roomCount', event.target.value)}><option>1</option><option>2</option><option>3</option><option>4 or more</option></select></label>
                  <label className={styles.fieldWide}>Type of stay<select value={form.stayType} onChange={(event) => setField('stayType', event.target.value)}><option>No preference</option><option>Hotel</option><option>Lodge or camp</option><option>Apartment or guesthouse</option><option>Other</option></select></label>
                </div>
              </section>}
              {form.services.includes('safari') && <section className={styles.conditionalBlock} aria-labelledby="safari-preferences-title">
                <h4 id="safari-preferences-title"><Sparkles size={17} /> Safari and itinerary preferences</h4>
                <div className={styles.fieldGrid}>
                  <label>Approximate trip length <span className={styles.optional}>(optional)</span><input value={form.safariLength} onChange={(event) => setField('safariLength', event.target.value)} placeholder="e.g. 3 days" /></label>
                  <label>Interests <span className={styles.optional}>(optional)</span><div className={styles.interestList}>{interestOptions.map((interest) => <label key={interest}><input type="checkbox" checked={form.interests.includes(interest)} onChange={() => toggleInterest(interest)} /> {interest}</label>)}</div></label>
                </div>
              </section>}
            </div>}

            {currentStage.id === 'documents' && <div className={styles.stageContent}>
              <p className={styles.stageHelp}>We use these answers only to identify the right official information. Do not enter document numbers, passwords, or one-time codes.</p>
              {form.services.includes('passport') && <section className={styles.conditionalBlock} aria-labelledby="passport-guidance-title">
                <h4 id="passport-guidance-title"><FileText size={17} /> Passport application guidance</h4>
                <div className={styles.fieldGrid}>
                  <label>Where will you apply?<select value={form.applicationCountry} onChange={(event) => setField('applicationCountry', event.target.value)}><option>Kenya</option><option>Another country</option><option>Not sure</option></select></label>
                  <label>What kind of application?<select value={form.passportRequest} onChange={(event) => setField('passportRequest', event.target.value)}><option value="">Choose one</option><option>First application</option><option>Renewal</option><option>Lost or damaged passport</option><option>Child application</option><option>Not sure</option></select></label>
                  <label className={styles.fieldWide}>Application status <span className={styles.optional}>(optional)</span><select value={form.applicationStatus} onChange={(event) => setField('applicationStatus', event.target.value)}><option value="">Choose if known</option><option>Not started</option><option>In progress</option><option>Need help finding the official process</option></select></label>
                </div>
              </section>}
              {form.services.includes('visa') && <section className={styles.conditionalBlock} aria-labelledby="visa-guidance-title">
                <h4 id="visa-guidance-title"><ShieldCheck size={17} /> Visa or eVisa guidance</h4>
                <div className={styles.fieldGrid}>
                  <label>Traveler nationality or passport country<select value={form.nationality} onChange={(event) => setField('nationality', event.target.value)}><option value="">Choose a country</option><option>Kenya</option><option>Tanzania</option><option>Uganda</option><option>Rwanda</option><option>Ethiopia</option><option>United Kingdom</option><option>United States</option><option>Other / ask me</option></select></label>
                  <label>Purpose of travel<select value={form.visaPurpose} onChange={(event) => setField('visaPurpose', event.target.value)}><option>Tourism or holiday</option><option>Family visit</option><option>Business</option><option>Study</option><option>Other</option></select></label>
                  <label className={styles.fieldWide}>Transit countries, if any <span className={styles.optional}>(optional)</span><input value={form.transitCountries} onChange={(event) => setField('transitCountries', event.target.value)} placeholder="List transit countries or leave blank" /></label>
                </div>
              </section>}
              {form.services.includes('travelInfo') && <section className={styles.conditionalBlock} aria-labelledby="travel-info-title">
                <h4 id="travel-info-title"><Stethoscope size={17} /> Travel requirements or health information</h4>
                <label className={styles.singleField}>What would you like to check?<select value={form.informationType} onChange={(event) => setField('informationType', event.target.value)}><option>Entry or transit requirements</option><option>Travel advisory or restriction</option><option>Health notice or outbreak information</option><option>Yellow-fever requirement or certificate provider</option><option>Other travel-health information</option></select></label>
              </section>}
            </div>}

            {currentStage.id === 'contact' && <div className={styles.stageContent}>
              <p className={styles.stageHelp}>Review your request summary. After you consent, the website saves the trip details and gives you a reference. The optional note below is included in the WhatsApp draft only and is not stored in the enquiry database.</p>
              <div className={styles.reviewSummary}>
                <div><span>Help requested</span><strong>{serviceOptions.filter((option) => form.services.includes(option.id)).map((option) => option.label).join(' · ') || 'Select a service'}</strong></div>
                {form.destination && <div><span>Destination</span><strong>{form.destination}</strong></div>}
                {form.dates && <div><span>Travel dates</span><strong>{form.dates}</strong></div>}
                <button className={styles.editButton} type="button" onClick={() => { setStepIndex(0); setWhatsappHref(''); }}>Edit request details <ArrowUpRight size={14} /></button>
              </div>
              <div className={styles.fieldGrid}>
                <label>Your name<input value={form.name} onChange={(event) => setField('name', event.target.value)} autoComplete="name" placeholder="Name" /></label>
                <label>Email <span className={styles.optional}>(optional)</span><input type="email" value={form.email} onChange={(event) => setField('email', event.target.value)} autoComplete="email" placeholder="name@example.com" /></label>
                <label className={styles.fieldWide}>A short question or note <span className={styles.optional}>(optional)</span><textarea value={form.question} onChange={(event) => setField('question', event.target.value)} rows="3" maxLength="500" placeholder="Please do not include passport numbers, document scans, passwords, health records, or payment details." /></label>
              </div>
              <label className={styles.consentLine}><input type="checkbox" checked={form.consent} onChange={(event) => setField('consent', event.target.checked)} /> I agree that Kedu Safaris may store my selected travel details and email (if provided) to respond to this enquiry. The optional note is not stored; WhatsApp opens only an unsent draft for me to review and send.</label>
              <p className={styles.privacyNote}>The customer-enquiry database stores your name, email (if provided), selected services and structured trip preferences. The free-text note is not stored; it is included only in the WhatsApp draft you choose whether to send. Do not enter passport numbers, document scans, passwords, one-time codes, payment details or health records. For help with an enquiry, contact Kedu at 0115 036 535. No WhatsApp message or booking is created automatically.</p>
              {whatsappHref && <div className={styles.whatsAppReady} role="status"><Check size={18} /><div><strong>Enquiry saved · reference {requestReference}</strong><span>Your WhatsApp message is an unsent draft. Open, review and send it yourself; this website cannot tell whether it was sent. No booking has been made.</span></div><a href={whatsappHref} target="_blank" rel="noopener noreferrer">Open WhatsApp draft <ArrowUpRight size={15} /></a></div>}
            </div>}

            {error && <p className={styles.formError} role="alert">{error}</p>}
            <div className={styles.formControls}>
              <button className={styles.backButton} type="button" onClick={goBack} disabled={currentIndex === 0}><ArrowLeft size={16} /> Back</button>
              {currentStage.id === 'contact' ? (whatsappHref ? <a className={styles.nextButton} href={whatsappHref} target="_blank" rel="noopener noreferrer">Open WhatsApp draft <ArrowUpRight size={16} /></a> : <button className={styles.nextButton} type="submit" disabled={isSaving}>{isSaving ? 'Saving enquiry…' : 'Save & prepare WhatsApp draft'} {isSaving ? null : <MessageCircle size={16} />}</button>) : <button className={styles.nextButton} type="button" onClick={goNext}>Continue <ArrowRight size={16} /></button>}
            </div>
          </form>
        </div>
      </section>

      <section className={styles.disclaimerSection} aria-labelledby="safaris-disclaimer-title">
        <div className="wrap">
          <div className={styles.disclaimerPanel}>
            <ShieldCheck size={23} />
            <div><h2 id="safaris-disclaimer-title">Important travel information</h2>
              <p>Travel advisories and entry information are general guidance based on official sources checked at the time. Requirements can change; travelers should confirm current rules with the relevant authorities and carriers. Government authorities decide passport, visa, and eVisa applications. Kedu Safaris cannot guarantee approval, processing time, or admission. Vaccination, medical advice, and yellow-fever or other health certificates must come from authorized health professionals or providers.</p>
              <p>Flight, hotel, safari, and other supplier services remain subject to provider terms, price, and availability. A booking is confirmed only when the relevant provider confirms the service and issues its reference or ticket.</p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.faqSection} aria-labelledby="safaris-faq-title">
        <div className="wrap">
          <div className={styles.sectionHeading}>
            <div><span className={styles.eyebrow}><i /> Common questions</span><h2 id="safaris-faq-title">Plan with clear<br />expectations.</h2></div>
            <p>Travel requirements and supplier terms vary by route and date. Ask us to explain what is confirmed before you approve a booking.</p>
          </div>
          <div className={styles.faqList}>
            <details><summary>Does sending the form book a flight or hotel?</summary><p>No. The form prepares a WhatsApp enquiry. A service is confirmed only after you approve the provider terms and the provider confirms the booking.</p></details>
            <details><summary>How do the 50% deposit and cancellations work?</summary><p>There is no online checkout. After you approve a written quote, Kedu may request a 50% deposit using verified payment instructions; the quote will state the balance due date and each supplier’s cancellation and refund rules. Send cancellation or change requests to Kedu in writing. Supplier deadlines and charges apply as disclosed before payment, and refunds depend on amounts actually recovered from the provider.</p></details>
            <details><summary>Can Kedu Safaris guarantee a visa or eVisa?</summary><p>No. The relevant government authority decides each application. Kedu can help with application guidance, but cannot promise approval or a processing time.</p></details>
            <details><summary>Can you help with yellow-fever certificates?</summary><p>We can help identify official requirements and point you to an authorized health provider. Vaccinations and certificates are handled by that provider.</p></details>
            <details><summary>Are travel advisories and entry rules fixed?</summary><p>No. Requirements can change. We can point you to official sources, and you should confirm current rules with the relevant authorities and carriers before departure.</p></details>
          </div>
        </div>
      </section>
    </div>
  );
}
