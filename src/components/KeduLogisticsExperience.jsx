'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, CircleHelp, ClipboardList, CreditCard, LoaderCircle, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import styles from './KeduLogisticsExperience.module.css';

const whatsappNumber = '254115036535';
const whatsappLink = `https://wa.me/${whatsappNumber}`;

const vehicles = [
  {
    id: 'tractor-trailer',
    name: 'Tractor with trailer',
    category: 'Heavy transport',
    description: 'For enquiries involving bulky or long-haul loads. Route, load dimensions and road access need to be checked for every request.',
    image: '/images/logistics/tractor-trailer.webp',
    imageAlt: 'Representative Pexels stock photo of a red semi-trailer truck on a road; not a Kedu vehicle',
    quoteBasis: 'Route, distance, load and access',
  },
  {
    id: 'isuzu-frr',
    name: 'Isuzu FRR',
    category: 'Medium goods vehicle',
    description: 'Request a quote for goods movement or distribution. The representative photo shows Isuzu delivery trucks generally; it does not verify an FRR model or a Kedu vehicle.',
    image: '/images/logistics/isuzu-frr.webp',
    imageAlt: 'Representative stock photo of parked Isuzu delivery trucks in Hong Kong; not Kedu vehicles and not confirmation of an FRR model',
    quoteBasis: 'Route, goods, handling and schedule',
  },
  {
    id: 'tuk-tuk',
    name: 'Tuk-tuk',
    category: 'Local delivery enquiry',
    description: 'For enquiries about smaller local deliveries. Parcel size, pickup and drop-off locations, and delivery window must be confirmed.',
    image: '/images/logistics/tuk-tuk.webp',
    imageAlt: 'Representative Pexels stock photo of a tuk-tuk in Lagos, Nigeria; not a Kedu vehicle or location',
    quoteBasis: 'Route, parcel size and delivery window',
  },
  {
    id: 'double-cab',
    name: 'Double cabin',
    category: 'Pickup / light transport',
    description: 'Enquire about a double-cabin pickup for a suitable transport request. Intended use, route, cargo and hire period require confirmation.',
    image: '/images/logistics/double-cab.webp',
    imageAlt: 'Representative Pexels stock photo of a Ford crew-cab pickup; not a Kedu vehicle',
    quoteBasis: 'Route, intended use and hire period',
  },
];

const initialForm = {
  requestType: 'Transport / delivery order request',
  vehicle: '',
  name: '',
  phone: '',
  pickup: '',
  destination: '',
  preferredDate: '',
  preferredTime: '',
  loadDetails: '',
  notes: '',
  acknowledgement: false,
};

const paymentSteps = [
  {
    number: '01',
    icon: ClipboardList,
    title: 'Save your enquiry',
    text: 'Submit the form to save an enquiry in Kedu’s customer request register. Then choose whether to send the separate WhatsApp draft. The website does not send it for you.',
  },
  {
    number: '02',
    icon: MessageCircle,
    title: 'Receive a written quote',
    text: 'Kedu must confirm the vehicle, availability, route, rate, inclusions and timing directly with you. A request is not a confirmed booking.',
  },
  {
    number: '03',
    icon: CreditCard,
    title: 'Accept the quote first',
    text: 'After you accept Kedu’s written quote, request verified payment instructions directly from Kedu. No M-PESA prompt or bank-transfer details are configured on this page yet.',
  },
  {
    number: '04',
    icon: ShieldCheck,
    title: 'Verify before paying',
    text: 'Check the recipient name and amount with Kedu, then wait for Kedu to confirm the booking. Never share an M-PESA PIN, OTP or banking password.',
  },
];

export default function KeduLogisticsExperience() {
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [requestReference, setRequestReference] = useState('');
  const [whatsappDraft, setWhatsappDraft] = useState('');
  const [error, setError] = useState('');

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    setSubmitted(false);
    setError('');
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    const selectedVehicle = vehicles.find((vehicle) => vehicle.id === form.vehicle);
    if (!selectedVehicle) {
      setError('Choose a vehicle category before continuing.');
      return;
    }

    setSubmitting(true);
    setSubmitted(false);
    setError('');
    try {
      const response = await fetch('/api/logistics/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: form.requestType,
          vehicleCategory: form.vehicle,
          name: form.name,
          phone: form.phone,
          pickup: form.pickup,
          destination: form.destination,
          preferredDate: form.preferredDate,
          preferredTime: form.preferredTime,
          loadDetails: form.loadDetails,
          notes: form.notes,
          consent: form.acknowledgement,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'We could not save your request. Please try again.');

      const message = [
        'Hello Kedu Logistics, I have submitted a transport enquiry on the Kedu website.',
        `Website request reference: ${result.requestReference}`,
        '',
        `Request type: ${form.requestType}`,
        `Vehicle: ${selectedVehicle.name}`,
        `Name: ${form.name}`,
        `Phone: ${form.phone}`,
        `Pickup: ${form.pickup}`,
        `Destination: ${form.destination}`,
        `Preferred date: ${form.preferredDate || 'Flexible / to discuss'}`,
        `Preferred time: ${form.preferredTime || 'To discuss'}`,
        `Load / use details: ${form.loadDetails || 'To discuss'}`,
        `Additional notes: ${form.notes || 'None'}`,
        '',
        'Please confirm availability and send a written KES quote. This enquiry is not a confirmed booking and no payment has been made.',
      ].join('\n');

      setRequestReference(result.requestReference);
      setWhatsappDraft(`${whatsappLink}?text=${encodeURIComponent(message)}`);
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError.message || 'We could not save your request. Please try again or contact Kedu directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.logisticsPage}>
      <section className={styles.intro} aria-labelledby="logistics-intro-title">
        <div className="wrap">
          <div className={styles.introKicker}><span /> KEDU LOGISTICS · VEHICLE ENQUIRIES</div>
          <div className={styles.introGrid}>
            <div>
              <h2 id="logistics-intro-title">The right vehicle starts with a clear quote.</h2>
              <p>Explore the four vehicle categories and tell Kedu what you need moved. Prices and availability are confirmed individually; no fleet, route, rate or vehicle status has been verified for this page.</p>
            </div>
            <a className={styles.phoneLink} href="tel:+254115036535">Call Kedu <span>0115 036 535</span></a>
          </div>
          <p className={styles.imageNote}><CircleHelp size={15} /> Vehicle photos are representative stock images—not photographs of Kedu’s fleet, drivers or operating locations.</p>
        </div>
      </section>

      <section className={styles.fleetSection} aria-labelledby="logistics-fleet-title">
        <div className="wrap">
          <div className={styles.sectionHeading}>
            <div><span className={styles.sectionEyebrow}>CHOOSE A VEHICLE CATEGORY</span><h2 id="logistics-fleet-title">A starting point for your request.</h2></div>
            <p>Every request is subject to direct confirmation by Kedu. Vehicle categories and descriptions are enquiry guides only.</p>
          </div>
          <div className={styles.vehicleGrid}>
            {vehicles.map((vehicle) => (
              <article className={styles.vehicleCard} key={vehicle.id}>
                <div className={styles.vehiclePhoto}>
                  <Image src={vehicle.image} alt={vehicle.imageAlt} fill sizes="(max-width: 650px) 100vw, (max-width: 980px) 50vw, 25vw" />
                  <span>Representative image</span>
                </div>
                <div className={styles.vehicleBody}>
                  <span className={styles.vehicleCategory}>{vehicle.category}</span>
                  <h3>{vehicle.name}</h3>
                  <p>{vehicle.description}</p>
                  <a href="#logistics-request" onClick={() => setForm((previous) => ({ ...previous, vehicle: vehicle.id }))} className={styles.vehicleLink}>
                    Request this vehicle <ArrowRight size={15} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.rateSection} id="logistics-rate-list" aria-labelledby="logistics-rate-title">
        <div className="wrap">
          <div className={styles.sectionHeading}>
            <div><span className={styles.sectionEyebrow}>VEHICLE PRICE LIST</span><h2 id="logistics-rate-title">Current KES rates: request a quote.</h2></div>
            <p>Kedu has not supplied approved rates or payment details. We will not guess or publish made-up prices.</p>
          </div>
          <div className={styles.tableFrame} role="region" aria-label="Kedu Logistics vehicle quote list" tabIndex="0">
            <table className={styles.rateTable}>
              <thead><tr><th scope="col">Vehicle</th><th scope="col">Quote basis to confirm</th><th scope="col">Current price (KES)</th><th scope="col"><span className={styles.srOnly}>Request</span></th></tr></thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <th scope="row"><span className={styles.tableVehicle}>{vehicle.name}</span><span className={styles.tableCategory}>{vehicle.category}</span></th>
                    <td>{vehicle.quoteBasis}</td>
                    <td><strong className={styles.quoteRequired}>Quote required</strong><span className={styles.tableSubtext}>No approved rate supplied</span></td>
                    <td><a href="#logistics-request" onClick={() => setForm((previous) => ({ ...previous, vehicle: vehicle.id }))} className={styles.tableLink}>Request quote <ArrowUpRight size={14} /></a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.rateFootnote}><MapPin size={15} /> Final rates may depend on route, distance, load, timing, access, hire period and agreed inclusions. Kedu must confirm all terms in writing before a booking or payment.</p>
        </div>
      </section>

      <section className={styles.workflowSection} aria-labelledby="logistics-workflow-title">
        <div className="wrap">
          <div className={styles.sectionHeading}>
            <div><span className={styles.sectionEyebrow}>HOW A REQUEST MOVES FORWARD</span><h2 id="logistics-workflow-title">Quote first. Confirm before you pay.</h2></div>
            <p>This is a customer-facing enquiry flow, separate from Kedu’s ERP and staff systems. No online payment is active.</p>
          </div>
          <div className={styles.workflowGrid}>
            {paymentSteps.map((step) => {
              const StepIcon = step.icon;
              return <article className={styles.workflowCard} key={step.number}>
                <div className={styles.workflowTop}><span>{step.number}</span><StepIcon size={19} /></div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>;
            })}
          </div>
        </div>
      </section>

      <section className={styles.requestSection} id="logistics-request" aria-labelledby="logistics-request-title">
        <div className="wrap">
          <div className={styles.requestGrid}>
            <div className={styles.requestIntro}>
              <span className={styles.sectionEyebrow}>REQUEST A KEDU QUOTE</span>
              <h2 id="logistics-request-title">Tell us about the trip.</h2>
              <p>Submit the details to save your enquiry and receive a reference. You can then choose to open a separate WhatsApp draft and send it yourself.</p>
              <div className={styles.requestNotice}><MessageCircle size={18} /><p><strong>What happens when you submit?</strong><br />The customer website stores these form details so Kedu can respond. It does not send a WhatsApp message, create a booking, or connect to Kedu’s ERP, Slack, staff communications or timekeeping.</p></div>
              <a className={styles.directWhatsApp} href={whatsappLink} target="_blank" rel="noreferrer">Open WhatsApp without the form <ArrowUpRight size={15} /></a>
            </div>

            <form className={styles.requestForm} onSubmit={submitRequest}>
              <div className={styles.formHeading}><span><CalendarDays size={18} /></span><div><h3>Transport request</h3><p>Required fields are marked with *</p></div></div>
              <label>Request type *
                <select name="requestType" value={form.requestType} onChange={update} required>
                  <option>Transport / delivery order request</option>
                  <option>Vehicle hire request</option>
                  <option>Price and availability enquiry</option>
                </select>
              </label>
              <label>Vehicle category *
                <select name="vehicle" value={form.vehicle} onChange={update} required>
                  <option value="">Select a vehicle</option>
                  {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>)}
                </select>
              </label>
              <div className={styles.formTwo}>
                <label>Your name *<input name="name" value={form.name} onChange={update} required autoComplete="name" placeholder="Full name" /></label>
                <label>Phone number *<input name="phone" value={form.phone} onChange={update} required type="tel" autoComplete="tel" placeholder="e.g. 07xx xxx xxx" /></label>
              </div>
              <div className={styles.formTwo}>
                <label>Pickup location *<input name="pickup" value={form.pickup} onChange={update} required autoComplete="street-address" placeholder="Town, landmark or address" /></label>
                <label>Destination *<input name="destination" value={form.destination} onChange={update} required placeholder="Town, landmark or address" /></label>
              </div>
              <div className={styles.formTwo}>
                <label>Preferred date<input name="preferredDate" type="date" value={form.preferredDate} onChange={update} /></label>
                <label>Preferred time<input name="preferredTime" type="time" value={form.preferredTime} onChange={update} /></label>
              </div>
              <label>Load or intended use<textarea name="loadDetails" rows="3" value={form.loadDetails} onChange={update} placeholder="Describe goods, approximate size/weight, delivery or hire needs" /></label>
              <label>Additional notes<textarea name="notes" rows="3" value={form.notes} onChange={update} placeholder="Access details, return journey or other requirements" /></label>
              <label className={styles.acknowledgement}><input type="checkbox" name="acknowledgement" checked={form.acknowledgement} onChange={update} required /><span>I agree that Kedu may store the details I submit to respond to this enquiry. I understand this is not a confirmed booking or payment.</span></label>
              {error && <p className={styles.errorMessage} role="alert">{error}</p>}
              <button className={styles.submitButton} type="submit" disabled={submitting}>{submitting ? <>Saving request… <LoaderCircle size={16} className={styles.spinner} /></> : <>Save request <ArrowRight size={16} /></>}</button>
              {submitted && <div className={styles.successMessage} role="status"><Check size={16} /><div><strong>Request saved · {requestReference}</strong><p>Your enquiry is logged on the customer website. To also contact Kedu, review the message and press Send in WhatsApp.</p><a href={whatsappDraft} target="_blank" rel="noreferrer">Open WhatsApp draft <ArrowUpRight size={14} /></a></div></div>}
              <p className={styles.formFinePrint}>No M-PESA prompt, bank details or payment is active here. After accepting a written quote, obtain verified payment instructions directly from Kedu. Never share an M-PESA PIN, OTP or password.</p>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
