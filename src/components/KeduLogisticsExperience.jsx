'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, CircleHelp, ClipboardList, CreditCard, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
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
    title: 'Send a request',
    text: 'Choose a vehicle and share the route, load and preferred timing. Review the pre-filled WhatsApp message and send it yourself. No request is sent to an ERP or stored by this website.',
  },
  {
    number: '02',
    icon: MessageCircle,
    title: 'Receive a written quote',
    text: 'Kedu must confirm the vehicle, availability, route, rate, inclusions and timing directly with you. A request or indicative category is not a confirmed booking.',
  },
  {
    number: '03',
    icon: CreditCard,
    title: 'Pay only after confirmation',
    text: 'If payment is required, ask Kedu to provide verified payment instructions after you accept the written quote. This page has no checkout, payment account or M-PESA integration.',
  },
  {
    number: '04',
    icon: ShieldCheck,
    title: 'Kedu confirms next steps',
    text: 'Kedu should confirm receipt and the booking or delivery arrangement directly. Never share an M-PESA PIN, OTP or banking password in a message.',
  },
];

export default function KeduLogisticsExperience() {
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    setSubmitted(false);
    setError('');
  };

  const submitRequest = (event) => {
    event.preventDefault();
    const selectedVehicle = vehicles.find((vehicle) => vehicle.id === form.vehicle);
    if (!selectedVehicle) {
      setError('Choose a vehicle category before continuing.');
      return;
    }

    const message = [
      'Hello Kedu Logistics, I would like to make a transport enquiry.',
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
      'Please confirm current availability and send a written KES quote. I understand this enquiry is not a confirmed booking and no payment is made through the website.',
    ].join('\n');

    window.open(`${whatsappLink}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setSubmitted(true);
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
            <p>This is a customer-facing request workflow, not an online booking engine or live payment integration.</p>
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
              <p>Complete the details, then review and send the message in WhatsApp. Kedu must reply with availability and a written quote before any booking is agreed.</p>
              <div className={styles.requestNotice}><MessageCircle size={18} /><p><strong>What happens when you continue?</strong><br />WhatsApp opens with your message pre-filled. You decide whether to send it. This site does not store the form or send it to Kedu automatically.</p></div>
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
              <label className={styles.acknowledgement}><input type="checkbox" name="acknowledgement" checked={form.acknowledgement} onChange={update} required /><span>I understand that this is only an enquiry. No rate, availability, booking or payment is confirmed by submitting this form.</span></label>
              {error && <p className={styles.errorMessage} role="alert">{error}</p>}
              <button className={styles.submitButton} type="submit">Continue to WhatsApp <ArrowUpRight size={16} /></button>
              {submitted && <p className={styles.successMessage} role="status"><Check size={16} /> WhatsApp should open with your draft. Review it and press Send there to contact Kedu.</p>}
              <p className={styles.formFinePrint}>Do not include an M-PESA PIN, OTP, password or payment-card details. No payment is collected on this page.</p>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
