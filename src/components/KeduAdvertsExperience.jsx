'use client';

import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Megaphone,
  Radio,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import styles from './KeduAdvertsExperience.module.css';

const whatsappUrl = 'https://wa.me/254115036535';

const tiers = [
  {
    id: 'launch',
    tier: '01 · LAUNCH',
    name: 'Local Visibility',
    price: 'KES 8,000–15,000',
    fit: 'For a local offer, opening or product announcement.',
    scope: 'One campaign brief, up to three static creative concepts, a one-channel rollout outline and one review round.',
    excludes: 'Media spend, printing, permits and production.',
  },
  {
    id: 'growth',
    tier: '02 · GROW',
    name: 'Growth Campaign',
    price: 'KES 25,000–45,000',
    fit: 'For a coordinated campaign across a few channels.',
    scope: 'Campaign message and calendar, up to six creative variations, channel coordination and a close-out summary outline.',
    excludes: 'Paid media budget, production, talent and placement fees.',
  },
  {
    id: 'integrated',
    tier: '03 · INTEGRATE',
    name: 'Integrated Campaign',
    price: 'From KES 60,000',
    fit: 'For a broader campaign with digital and offline touchpoints.',
    scope: 'Cross-channel concept, campaign calendar, outdoor/digital placement coordination plan and reporting framework.',
    excludes: 'Media spend, fabrication, installation, permits and third-party fees.',
  },
];

const campaignConcepts = [
  {
    id: 'digital',
    category: 'DIGITAL · SAMPLE CONCEPT',
    title: 'Local launch creative',
    description: 'A simple announcement system adapted for a social-first local launch.',
  },
  {
    id: 'outdoor',
    category: 'OUTDOOR · SAMPLE CONCEPT',
    title: 'Outdoor awareness concept',
    description: 'A high-contrast message direction designed to be understood at a glance.',
  },
  {
    id: 'activation',
    category: 'COMMUNITY · SAMPLE CONCEPT',
    title: 'Community activation concept',
    description: 'A friendly pop-up experience that brings a campaign into a public space.',
  },
];

const serviceOptions = [
  'Local Visibility',
  'Growth Campaign',
  'Integrated Campaign',
  'Digital and social advertising',
  'Outdoor or media placement',
  'Community activation',
  'Help me choose',
];

const requestLabels = {
  quote: 'Advertising quote request',
  order: 'Advertising order brief',
  consultation: 'Consultation booking request',
};

function CampaignArtwork({ id }) {
  return (
    <div className={`${styles.artwork} ${styles[`${id}Artwork`]}`} aria-hidden="true">
      <span className={styles.artBadge}>DEMO CONCEPT</span>
      {id === 'digital' && (
        <div className={styles.digitalPoster}>
          <span className={styles.posterKicker}>LOCAL LAUNCH · SOCIAL</span>
          <strong>Make local<br />stand out.</strong>
          <span className={styles.posterRule} />
          <span className={styles.posterCaption}>A campaign idea in a few words.</span>
          <i className={styles.posterOrb} />
        </div>
      )}
      {id === 'outdoor' && (
        <div className={styles.billboardScene}>
          <div className={styles.billboard}>
            <span>OUTDOOR IDEA</span>
            <strong>Seen.<br />Remembered.</strong>
            <i />
          </div>
          <div className={styles.billboardPost} />
          <div className={styles.landscapeLine} />
        </div>
      )}
      {id === 'activation' && (
        <div className={styles.activationScene}>
          <div className={styles.activationCanopy}><span /></div>
          <div className={styles.activationCounter}><i /><i /><i /></div>
          <div className={styles.activationPeople}><i /><i /><i /></div>
          <span className={styles.activationCaption}>MEET · TRY · REMEMBER</span>
        </div>
      )}
      <span className={styles.artIndex}>0{id === 'digital' ? '1' : id === 'outdoor' ? '2' : '3'}</span>
    </div>
  );
}

export default function KeduAdvertsExperience() {
  const [form, setForm] = useState({
    requestType: 'quote',
    name: '',
    organisation: '',
    phone: '',
    service: 'Local Visibility',
    area: '',
    budget: '',
    preferredDate: '',
    preferredTime: 'No preference',
    brief: '',
  });
  const [draftUrl, setDraftUrl] = useState('');
  const [validationError, setValidationError] = useState('');

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setDraftUrl('');
    setValidationError('');
  }

  function selectTier(tierName) {
    setForm((current) => ({ ...current, requestType: 'quote', service: tierName }));
    setDraftUrl('');
    setValidationError('');
  }

  function selectConcept(serviceName) {
    setForm((current) => ({ ...current, service: serviceName }));
    setDraftUrl('');
    setValidationError('');
  }

  function prepareRequest(event) {
    event.preventDefault();

    const trimmedName = form.name.trim();
    const trimmedBrief = form.brief.trim();
    if (trimmedName.length < 2) {
      setValidationError('Enter your name using at least two non-space characters.');
      setDraftUrl('');
      return;
    }
    if (trimmedBrief.length < 12) {
      setValidationError('Enter a campaign brief using at least 12 non-space characters.');
      setDraftUrl('');
      return;
    }

    if (form.requestType === 'consultation' && form.preferredDate) {
      const now = new Date();
      const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      if (form.preferredDate < localToday) {
        setValidationError('Choose today or a future date for your consultation request.');
        setDraftUrl('');
        return;
      }
    }

    const message = [
      `Hello Kedu Adverts, I would like to make an ${requestLabels[form.requestType].toLowerCase()}.`,
      `Name: ${trimmedName}`,
      `Business/organisation: ${form.organisation.trim() || 'Not provided'}`,
      `Phone: ${form.phone.trim()}`,
      `Request type: ${requestLabels[form.requestType]}`,
      `Service/package: ${form.service}`,
      `Target area: ${form.area || 'To be discussed'}`,
      `Indicative budget: ${form.budget || 'To be discussed'}`,
      `Preferred date: ${form.preferredDate || 'To be agreed'}`,
      `Preferred time: ${form.preferredTime || 'No preference'}`,
      `Brief: ${trimmedBrief}`,
      'I understand this is a request only; price, availability and any booking are subject to confirmation by Kedu.',
    ].join('\n');

    setDraftUrl(`${whatsappUrl}?text=${encodeURIComponent(message)}`);
    setValidationError('');
  }

  const requestButton = form.requestType === 'consultation'
    ? 'Prepare booking request'
    : form.requestType === 'order'
      ? 'Prepare order request'
      : 'Prepare quote request';

  return (
    <div className={styles.adverts}>
      <section className={styles.intro} aria-labelledby="adverts-intro-title">
        <div className={styles.wrap}>
          <div className={styles.introGrid}>
            <div className={styles.introCopy}>
              <p className={styles.eyebrow}>KEDU ADVERTS · CAMPAIGNS & MEDIA</p>
              <h2 id="adverts-intro-title">Make the message<br /><em>travel further.</em></h2>
              <p className={styles.lead}>A clear campaign starts with the audience, the message and a plan for where it should show up.</p>
              <p>Explore the sample package tiers and concept showcase, then prepare a quote request, an order brief or a consultation request for the Kedu team.</p>
              <div className={styles.introActions}>
                <a className={styles.primaryButton} href="#adverts-price-list">View package tiers <ArrowRight size={16} /></a>
                <a className={styles.textButton} href="#adverts-inquiry">Start a campaign brief <ArrowUpRight size={15} /></a>
              </div>
              <div className={styles.channelList} aria-label="Illustrative service categories">
                <span><Target size={15} /> Campaign strategy</span>
                <span><Radio size={15} /> Media coordination</span>
                <span><Megaphone size={15} /> Creative direction</span>
              </div>
            </div>
            <div className={styles.featureVisual}>
              <CampaignArtwork id="digital" />
              <div className={styles.featureCaption}>
                <span>A STARTING POINT FOR YOUR BRIEF</span>
                <strong>One idea. A joined-up campaign.</strong>
                <small>Concept artwork only · not a verified client campaign</small>
              </div>
            </div>
          </div>
          <div className={styles.disclosure} role="note">
            <ShieldCheck size={19} aria-hidden="true" />
            <div>
              <strong>Prototype pricing and portfolio disclosure</strong>
              <span>All price tiers and scope examples on this page are illustrative placeholders, not approved Kedu rates or a live offer. The portfolio visuals are concept mock-ups, not verified past client campaigns. Final rates, placements, media spend, production and availability must be confirmed in writing by Kedu.</span>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.pricing} id="adverts-price-list" aria-labelledby="adverts-price-title">
        <div className={styles.wrap}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>SAMPLE RATE CARD · PLACEHOLDER FIGURES</p><h2 id="adverts-price-title">Choose a campaign<br /><em>starting point.</em></h2></div>
            <p>These three tiers demonstrate how a Kedu Adverts price list could be organised. They are planning examples only; a written quote is required before any work, placement or booking.</p>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.priceTable} aria-label="Illustrative Kedu Adverts campaign tier guide">
              <thead>
                <tr><th scope="col">Tier</th><th scope="col">Sample guide price</th><th scope="col">Illustrative scope</th><th scope="col">Quoted separately</th></tr>
              </thead>
              <tbody>
                {tiers.map((tier) => (
                  <tr key={tier.id}>
                    <td data-label="Tier">
                      <span className={styles.tierNumber}>{tier.tier}</span>
                      <strong className={styles.tierName}>{tier.name}</strong>
                      <span className={styles.tierFit}>{tier.fit}</span>
                      <a className={styles.tierLink} href="#adverts-inquiry" onClick={() => selectTier(tier.name)}>Use this tier <ArrowUpRight size={14} /></a>
                    </td>
                    <td data-label="Sample guide price"><strong className={styles.price}>{tier.price}</strong><span className={styles.priceBasis}>per campaign brief · demo only</span></td>
                    <td data-label="Illustrative scope">{tier.scope}</td>
                    <td data-label="Quoted separately">{tier.excludes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.priceFootnote}><Sparkles size={15} /> Media budgets, printing/fabrication, permits, site fees, talent, travel and third-party placements are excluded from these placeholder tiers.</p>
        </div>
      </section>

      <section className={styles.portfolio} id="adverts-portfolio" aria-labelledby="adverts-portfolio-title">
        <div className={styles.wrap}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>CAMPAIGN SHOWCASE · CONCEPTS</p><h2 id="adverts-portfolio-title">Ideas made<br /><em>easy to picture.</em></h2></div>
            <p>This showcase component is ready for approved client case studies. Until real projects are supplied and cleared to publish, the examples below stay clearly marked as concept work.</p>
          </div>
          <div className={styles.portfolioGrid}>
            {campaignConcepts.map((campaign) => (
              <article className={styles.portfolioCard} key={campaign.id}>
                <CampaignArtwork id={campaign.id} />
                <div className={styles.portfolioCopy}>
                  <span className={styles.portfolioCategory}>{campaign.category}</span>
                  <h3>{campaign.title}</h3>
                  <p>{campaign.description}</p>
                  <a href="#adverts-inquiry" onClick={() => selectConcept(campaign.title)}>Discuss a similar idea <ArrowRight size={14} /></a>
                </div>
              </article>
            ))}
          </div>
          <p className={styles.portfolioNote}><ShieldCheck size={16} /> No client name, campaign result, placement, date or managed-work claim is invented here. Approved case studies can replace these concepts when Kedu supplies the project details and publication permission.</p>
        </div>
      </section>

      <section className={styles.process} aria-labelledby="adverts-process-title">
        <div className={styles.wrap}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>HOW A REQUEST MOVES FORWARD</p><h2 id="adverts-process-title">Brief. Confirm. Launch.</h2></div>
            <p>The form prepares a request for Kedu to review. It does not reserve media, confirm a consultation or take payment.</p>
          </div>
          <div className={styles.steps}>
            <article><span>01</span><h3>Share the objective</h3><p>Tell us who you want to reach, where and what response you hope for.</p></article>
            <article><span>02</span><h3>Agree the scope</h3><p>Confirm channels, deliverables, dates, availability and a written price with Kedu.</p></article>
            <article><span>03</span><h3>Approve the plan</h3><p>Campaign production or placement begins only after the details and terms are agreed.</p></article>
          </div>
        </div>
      </section>

      <section className={styles.inquiry} id="adverts-inquiry" aria-labelledby="adverts-inquiry-title">
        <div className={styles.wrap}>
          <div className={styles.inquiryGrid}>
            <div className={styles.inquiryCopy}>
              <p className={styles.eyebrow}>QUOTE · ORDER BRIEF · CONSULTATION</p>
              <h2 id="adverts-inquiry-title">Put a brief<br /><em>in motion.</em></h2>
              <p>Share enough detail for the team to understand the request. You can ask for a quote, start an order brief or request a consultation date.</p>
              <a className={styles.callLink} href="tel:+254115036535">Call Kedu · 0115 036 535 <ArrowUpRight size={14} /></a>
              <div className={styles.bookingNote}><CalendarDays size={17} /><span>A preferred date is a request only. The Kedu team must confirm any meeting or campaign schedule.</span></div>
            </div>
            <form className={styles.form} onSubmit={prepareRequest}>
              <div className={styles.formHeading}><h3>Prepare a campaign request</h3><p>Required fields are marked. No account or payment is needed.</p></div>
              <label>Request type
                <select name="requestType" value={form.requestType} onChange={updateForm} required>
                  <option value="quote">Request a quote</option>
                  <option value="order">Start an order brief</option>
                  <option value="consultation">Request a consultation booking</option>
                </select>
              </label>
              <div className={styles.formPair}>
                <label>Your name
                  <input name="name" value={form.name} onChange={updateForm} autoComplete="name" required minLength={2} maxLength={80} placeholder="Your full name" />
                </label>
                <label>Phone number
                  <input name="phone" type="tel" inputMode="tel" value={form.phone} onChange={updateForm} autoComplete="tel" required pattern="^(?:\+?254|0)?[17]\d{8}$" title="Enter a Kenyan 07… or 01… number, or the same number with the +254 country code." placeholder="0712345678" />
                </label>
              </div>
              <label>Business or organisation <span className={styles.optional}>(optional)</span>
                <input name="organisation" value={form.organisation} onChange={updateForm} maxLength={100} placeholder="Business, organisation or brand" />
              </label>
              <div className={styles.formPair}>
                <label>Service or package
                  <select name="service" value={form.service} onChange={updateForm} required>
                    {serviceOptions.map((service) => <option key={service} value={service}>{service}</option>)}
                    {!serviceOptions.includes(form.service) && <option value={form.service}>{form.service}</option>}
                  </select>
                </label>
                <label>Target area <span className={styles.optional}>(discussion only)</span>
                  <select name="area" value={form.area} onChange={updateForm}>
                    <option value="">Choose or discuss later</option>
                    <option>Taveta / Chala</option>
                    <option>Voi</option>
                    <option>Mwatate</option>
                    <option>Wundanyi</option>
                    <option>Nairobi / Utawala</option>
                    <option>Mombasa</option>
                    <option>Other / online</option>
                  </select>
                </label>
              </div>
              <div className={styles.formPair}>
                <label>Indicative budget <span className={styles.optional}>(optional)</span>
                  <select name="budget" value={form.budget} onChange={updateForm}>
                    <option value="">To be discussed</option>
                    <option>Under KES 15,000</option>
                    <option>KES 15,000–40,000</option>
                    <option>KES 40,000–100,000</option>
                    <option>Over KES 100,000</option>
                  </select>
                </label>
                <label>Preferred date {form.requestType === 'consultation' ? <span className={styles.required}>(required)</span> : <span className={styles.optional}>(optional)</span>}
                  <input name="preferredDate" type="date" value={form.preferredDate} onChange={updateForm} required={form.requestType === 'consultation'} />
                </label>
              </div>
              {form.requestType === 'consultation' && (
                <label>Preferred time
                  <select name="preferredTime" value={form.preferredTime} onChange={updateForm}>
                    <option>No preference</option>
                    <option>Morning</option>
                    <option>Afternoon</option>
                  </select>
                </label>
              )}
              <label>Campaign brief
                <textarea name="brief" rows={4} value={form.brief} onChange={updateForm} required minLength={12} maxLength={800} placeholder="What are you promoting, who should see it, and what should happen next?" />
              </label>
              <button type="submit" className={styles.submitButton}>{requestButton} <ArrowUpRight size={15} /></button>
              <p className={styles.formNote}>Your details stay in this page until you continue. Nothing is saved or sent here; WhatsApp opens a draft for you to review and send.</p>
              {validationError && <p className={styles.error} role="alert">{validationError}</p>}
              {draftUrl && (
                <div className={styles.success} role="status">
                  <CheckCircle2 size={17} />
                  <div><strong>Request prepared.</strong><span>Review the message and press Send in WhatsApp. This does not confirm an order, payment or booking.</span><a href={draftUrl} target="_blank" rel="noreferrer">Review and send in WhatsApp <ArrowUpRight size={14} /></a></div>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
