'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, CheckCircle2, FileText,
  Package, Printer, ShieldCheck, Shirt, Sparkles, Truck,
} from 'lucide-react';
import styles from './KeduBrands.module.css';

const whatsappUrl = 'https://wa.me/254115036535';

const services = [
  { kind: 'apparel', icon: Shirt, label: 'Wearables', title: 'Uniforms & apparel', text: 'T-shirts, polos, workwear, caps and team apparel with suitable print or embroidery options.' },
  { kind: 'merch', icon: Package, label: 'Promotional items', title: 'Merchandise & gifts', text: 'Mugs, bottles, notebooks, bags, lanyards and practical client or event gift sets.' },
  { kind: 'signage', icon: Sparkles, label: 'Visibility', title: 'Signage & large format', text: 'Banners, roll-up displays, window graphics, shop signs and event backdrops.' },
  { kind: 'print', icon: FileText, label: 'Business print', title: 'Cards, flyers & stationery', text: 'Business cards, flyers, branded forms, folders and other business print pieces.' },
  { kind: 'vehicle', icon: Truck, label: 'On the move', title: 'Vehicle & fleet graphics', text: 'Vehicle decals and wrap concepts, quoted after dimensions and a surface/site check.' },
];

const priceGuide = [
  { item: 'Branded T-shirt', unit: 'per piece', price: 'KES 700–1,200', ref: 'Public 2026 guide range', kind: 'apparel' },
  { item: 'Branded mug', unit: 'per piece', price: 'KES 600–900', ref: 'Public 2026 guide range', kind: 'merch' },
  { item: 'Business cards', unit: 'per card', price: 'KES 15–65', ref: 'Public 2026 guide range', kind: 'print' },
  { item: 'A5 flyers', unit: 'per flyer', price: 'KES 10–25', ref: 'Public 2026 guide range', kind: 'print' },
  { item: 'Roll-up banner with stand', unit: 'per set', price: 'KES 6,000–9,000', ref: 'Public 2026 guide range', kind: 'signage' },
  { item: 'PVC banner printing', unit: 'per m²', price: 'From KES 1,200', ref: 'External listing starting price', kind: 'signage' },
  { item: 'Shop signs, vehicle wraps & installation', unit: 'by brief', price: 'Request a quote', ref: 'Size/site-specific', kind: 'vehicle' },
];

const portfolio = [
  { kind: 'apparel', type: 'TEAM IDENTITY', title: 'Staff apparel concept', text: 'Uniform and event-wear direction for a coordinated team.' },
  { kind: 'merch', type: 'CLIENT & EVENT GIFTS', title: 'Promotional merchandise concept', text: 'A matching set of practical branded gifts for a campaign or event.' },
  { kind: 'signage', type: 'PLACE & WAYFINDING', title: 'Shopfront visibility concept', text: 'A sign and window-graphic direction for a customer-facing space.' },
  { kind: 'vehicle', type: 'MOBILE BRANDING', title: 'Fleet graphics concept', text: 'A simple vehicle-graphics direction for mobile visibility.' },
];

function ProductVisual({ kind }) {
  return <div className={`${styles.visual} ${styles[kind]}`} aria-hidden="true">
    {kind === 'apparel' && <Image src="/images/fashion.webp" alt="" fill sizes="(max-width: 760px) 90vw, 34vw" />}
    <div className={styles.visualWash} />
    <span className={styles.visualTag}>ILLUSTRATIVE SAMPLE</span>
    <div className={styles.productScene}>
      {kind === 'apparel' && <><span className={`${styles.shirt} ${styles.shirtOne}`} /><span className={`${styles.shirt} ${styles.shirtTwo}`} /><span className={styles.brandPatch} /></>}
      {kind === 'merch' && <><span className={styles.mug}><i /></span><span className={styles.tote}><i /></span><span className={styles.notebook} /></>}
      {kind === 'signage' && <><span className={styles.signPanel}><i /><i /><i /></span><span className={styles.shopWindows}><i /><i /><i /></span></>}
      {kind === 'print' && <><span className={styles.cardStack}><i /><i /><i /></span><span className={styles.flyer}><i /><i /><i /></span><span className={styles.pen} /></>}
      {kind === 'vehicle' && <><span className={styles.van}><i /><b /><b /></span></>}
    </div>
  </div>;
}

export default function KeduBrands() {
  const [form, setForm] = useState({ service: 'Uniforms & apparel', quantity: '', town: '', brief: '' });
  const [ready, setReady] = useState(false);

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setReady(false);
  }

  function prepareQuote(event) {
    event.preventDefault();
    const message = [
      'Hello Kedu Brands, I would like a branding quote.',
      `Service: ${form.service}`,
      `Approximate quantity: ${form.quantity || 'To be discussed'}`,
      `Town/area: ${form.town || 'To be confirmed'}`,
      `Brief: ${form.brief || 'Please advise on options and pricing.'}`,
    ].join('\n');
    window.open(`${whatsappUrl}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setReady(true);
  }

  return <>
    <section className={styles.intro} aria-labelledby="brands-intro-title">
      <div className={styles.wrap}>
        <div className={styles.introGrid}>
          <div className={styles.introCopy}>
            <p className={styles.eyebrow}>KEDU BRANDS · PRINT, MERCHANDISE & VISIBILITY</p>
            <h2 id="brands-intro-title">Put your name<br /><em>to work.</em></h2>
            <p className={styles.lead}>From team uniforms to storefronts and event merchandise, Kedu Brands helps businesses turn a brief into a coherent, visible brand experience.</p>
            <p>Branding equipment and shop capacity are ready, as shared by Kedu. Tell us what you need, where it will be used and how many pieces you want; the team can confirm the production method, material, schedule and final price before work begins.</p>
            <div className={styles.actions}>
              <a className={styles.primaryButton} href="#brands-price-list">See the price guide <ArrowRight size={16} /></a>
              <a className={styles.textButton} href="#brands-quote">Request a quote <ArrowUpRight size={15} /></a>
            </div>
            <div className={styles.trustRow}><span><Printer size={15} /> Print & finish options</span><span><BriefcaseBusiness size={15} /> Business-ready branding</span></div>
          </div>
          <div className={styles.featureCard}>
            <ProductVisual kind="merch" />
            <div className={styles.featureCaption}><span>FROM FIRST IDEA TO FINISHED BRANDING</span><strong>One brief. A joined-up look.</strong><small>Visual concept only · not a Kedu client project</small></div>
          </div>
        </div>
        <div className={styles.disclosure} role="note"><ShieldCheck size={19} aria-hidden="true" /><div><strong>Price and portfolio transparency</strong><span>The prices below are public Kenyan market examples, not Kedu’s approved price list or a live offer. Visuals are illustrative concepts, not verified photographs of Kedu equipment, premises or past client projects. Request and approve a written Kedu quote before ordering.</span></div></div>
      </div>
    </section>

    <section className={styles.servicesSection} id="brands-services" aria-labelledby="brands-services-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>WHAT WE CAN BRAND</p><h2 id="brands-services-title">Make every touchpoint<br /><em>feel like you.</em></h2></div><p>Choose one item or build a full set for your business, team, launch or event. Artwork, quantities, materials and finishing determine the final production plan.</p></div>
        <div className={styles.serviceGrid}>{services.map((service) => { const Icon = service.icon; return <article className={styles.serviceCard} key={service.kind}>
          <ProductVisual kind={service.kind} />
          <div className={styles.serviceCopy}><span className={styles.cardLabel}><Icon size={14} /> {service.label}</span><h3>{service.title}</h3><p>{service.text}</p><a href={`#brands-quote`} onClick={() => setForm((current) => ({ ...current, service: service.title }))}>Ask about this service <ArrowRight size={14} /></a></div>
        </article>; })}</div>
      </div>
    </section>

    <section className={styles.pricingSection} id="brands-price-list" aria-labelledby="brands-price-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>PRICE GUIDE · KENYA MARKET REFERENCES</p><h2 id="brands-price-title">Start with a guide.<br /><em>Finish with a clear quote.</em></h2></div><p>These ranges help customers plan a brief. They are not Kedu-approved rates; confirm item specification, quantities, artwork, delivery and installation in a Kedu quote.</p></div>
        <div className={styles.priceTable} role="table" aria-label="Illustrative Kenyan branding market price references">
          <div className={`${styles.priceRow} ${styles.priceHead}`} role="row"><span role="columnheader">Product or service</span><span role="columnheader">Guide price</span><span role="columnheader">Basis</span><span role="columnheader">Kedu next step</span></div>
          {priceGuide.map((item) => <div className={styles.priceRow} role="row" key={item.item}>
            <span className={styles.priceProduct} role="cell"><i className={styles.priceIcon}>{item.kind === 'apparel' ? <Shirt size={16} /> : item.kind === 'merch' ? <Package size={16} /> : item.kind === 'signage' ? <Sparkles size={16} /> : item.kind === 'vehicle' ? <Truck size={16} /> : <FileText size={16} />}</i><strong>{item.item}</strong><small>{item.unit}</small></span>
            <strong className={styles.priceValue} role="cell">{item.price}</strong>
            <span className={styles.priceRef} role="cell">{item.ref}</span>
            <a className={styles.priceAction} role="cell" href="#brands-quote">Ask Kedu <ArrowUpRight size={14} /></a>
          </div>)}
        </div>
        <div className={styles.sourceNote}><span>External references consulted:</span> <a href="https://kipawadigital.com/printing-prices-in-kenya/" target="_blank" rel="noreferrer">Kipawa Digital · 2026 printing guide</a> and <a href="https://printhub.co.ke/products/banner-printing" target="_blank" rel="noreferrer">PrintHub · banner printing listing</a>. These are third-party market references and are not affiliated with Kedu.</div>
      </div>
    </section>

    <section className={styles.portfolioSection} id="brands-portfolio" aria-labelledby="brands-portfolio-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>A VISUAL STARTING POINT</p><h2 id="brands-portfolio-title">Work that makes<br /><em>brands memorable.</em></h2></div><p>Explore the kinds of branding projects customers can discuss with Kedu. The cards below are sample concepts only—not completed Kedu client work.</p></div>
        <div className={styles.portfolioGrid}>{portfolio.map((item) => <article className={styles.portfolioCard} key={item.kind}>
          <ProductVisual kind={item.kind} />
          <div><span className={styles.portfolioType}>{item.type} · SAMPLE CONCEPT</span><h3>{item.title}</h3><p>{item.text}</p></div>
        </article>)}</div>
        <p className={styles.portfolioNote}><ShieldCheck size={16} /> To publish genuine previous client work, Kedu can replace these concepts with approved project photos, client names (where permission is given), scope and production details.</p>
      </div>
    </section>

    <section className={styles.processSection} aria-labelledby="brands-process-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>A SIMPLE ORDER FLOW</p><h2 id="brands-process-title">Brief. Proof. Produce.</h2></div><p>No online payment is taken on this page. Agree the specifications, written price and delivery or collection arrangements with Kedu first.</p></div>
        <div className={styles.steps}><article><span>01</span><h3>Share the brief</h3><p>Tell us the item, quantity, town and deadline. Include your artwork if ready.</p></article><article><span>02</span><h3>Review the quote</h3><p>Confirm the material, branding method, proof, final amount and production timing.</p></article><article><span>03</span><h3>Approve production</h3><p>Work starts after the final proof and quote are approved directly with Kedu.</p></article></div>
      </div>
    </section>

    <section className={styles.quoteSection} id="brands-quote" aria-labelledby="brands-quote-title">
      <div className={styles.wrap}>
        <div className={styles.quoteGrid}>
          <div className={styles.quoteCopy}><p className={styles.eyebrow}>START A BRANDING BRIEF</p><h2 id="brands-quote-title">Tell us what<br /><em>you have in mind.</em></h2><p>Prepare a WhatsApp message for the Kedu team. Your entries stay in this page until you continue to WhatsApp; this form does not save or submit an order.</p><a href="tel:+254115036535" className={styles.callLink}>Call Kedu · 0115 036 535 <ArrowUpRight size={14} /></a></div>
          <form className={styles.quoteForm} onSubmit={prepareQuote}>
            <label>What do you need branded?<select name="service" value={form.service} onChange={updateForm}>{services.map((service) => <option key={service.kind} value={service.title}>{service.title}</option>)}</select></label>
            <div className={styles.formPair}><label>Approximate quantity<input name="quantity" inputMode="numeric" value={form.quantity} onChange={updateForm} placeholder="e.g. 50 pieces" /></label><label>Town or area<input name="town" value={form.town} onChange={updateForm} placeholder="e.g. Taveta" /></label></div>
            <label>Brief or specifications<textarea name="brief" rows={4} value={form.brief} onChange={updateForm} placeholder="Sizes, colours, material, artwork or deadline" /></label>
            <button type="submit" className={styles.submitButton}>Prepare WhatsApp quote request <ArrowUpRight size={15} /></button>
            <p className={styles.formNote}>WhatsApp opens with a draft for you to review. Nothing is sent until you press Send there.</p>
            {ready && <p className={styles.success} role="status"><CheckCircle2 size={15} /> Quote brief prepared. Review and send it in WhatsApp.</p>}
          </form>
        </div>
      </div>
    </section>
  </>;
}
