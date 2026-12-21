'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight, CalendarDays, CheckCircle2, Droplets, Factory, Filter,
  PackageCheck, ShieldCheck, Truck, Wheat,
} from 'lucide-react';
import KeduStorefront from './KeduStorefront';
import styles from './KeduMillers.module.css';

const COLLECTION_MIN_DATE = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

const millingStages = [
  ['01', 'Receive & inspect', 'Check incoming grain identity, condition and lot details before accepting it.'],
  ['02', 'Clean & prepare', 'Separate foreign material and prepare grain for the selected process.'],
  ['03', 'Mill & sieve', 'Set a suitable milling and sieving specification for the intended flour use.'],
  ['04', 'Pack & hand over', 'Agree a pack format, label information and collection or delivery plan.'],
];

const oilStages = [
  ['01', 'Prepare seed or nuts', 'Clean and condition sunflower seed or groundnuts for the chosen extraction method.'],
  ['02', 'Press / extract', 'Use suitable oilseed equipment to extract oil; this is separate from grain grinding.'],
  ['03', 'Settle & filter', 'Clarify the extracted oil and verify the process and quality controls.'],
  ['04', 'Bottle & store', 'Package in suitable food-grade containers and confirm safe storage and handling.'],
];

export default function KeduMillers() {
  const [brief, setBrief] = useState({
    grain: 'Maize',
    intendedUse: 'Ugali flour',
    batchSize: '25 kg',
    packFormat: '2 kg bags',
    collectionDate: '',
    notes: '',
  });
  const [preview, setPreview] = useState(null);

  function updateBrief(event) {
    const { name, value } = event.target;
    setBrief((current) => ({ ...current, [name]: value }));
  }

  function createBriefPreview(event) {
    event.preventDefault();
    setPreview({
      ...brief,
      reference: `KDM-DEMO-${Date.now().toString(36).slice(-6).toUpperCase()}`,
    });
  }

  return <>
    <section className={styles.introSection} aria-labelledby="millers-intro-title">
      <div className={styles.wrap}>
        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>KEDU MILLERS · GRAIN & OILSEED CONCEPT</p>
            <h2 id="millers-intro-title">Grain into flour.<br /><em>Oilseeds into oil.</em></h2>
            <p className={styles.lead}>A customer-facing milling concept for maize and other grains, packaged flour ideas, and a separate oilseed-processing line for sunflower and groundnuts.</p>
            <div className={styles.actions}>
              <a className={styles.primaryButton} href="#millers-catalogue">Browse sample products <ArrowRight size={16} /></a>
              <a className={styles.secondaryButton} href="#millers-service-preview">Preview a milling brief</a>
            </div>
            <div className={styles.trustRow}>
              <span><Wheat size={16} /> Grain milling</span>
              <span><PackageCheck size={16} /> Packaged flour concepts</span>
              <span><Droplets size={16} /> Oilseed pressing</span>
            </div>
          </div>
          <figure className={styles.heroVisual}>
            <div className={styles.heroImage}>
              <Image src="/images/general-shop-demo-pantry.webp" alt="Existing generated unbranded pantry-package visual; not a photograph of a Kedu Millers product" fill priority sizes="(max-width: 760px) 100vw, 46vw" />
            </div>
            <figcaption><span>ILLUSTRATIVE PACKAGING VISUAL</span><strong>No verified Kedu product or mill is shown.</strong></figcaption>
          </figure>
        </div>

        <div className={styles.disclosure} role="note">
          <ShieldCheck size={19} aria-hidden="true" />
          <div><strong>Concept catalogue · no live plant or product is confirmed</strong><span>Every sample product, pack format, price, delivery charge, image and workflow on this page is illustrative. The plant location, machinery, recipes, production capacity, food approvals, stock and fulfilment schedule have not been verified. Demo checkout creates no order or charge.</span></div>
        </div>
      </div>
    </section>

    <section className={styles.processSection} id="millers-process" aria-labelledby="millers-process-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>TWO DISTINCT PROCESSING LINES</p><h2 id="millers-process-title">One Millers business.<br />Different processes.</h2></div>
          <p>Maize and other grains are cleaned, milled, sieved and packed. Groundnuts and sunflower seeds belong under Kedu Millers too—but as oilseed processing, using pressing or extraction followed by filtering and packaging.</p>
        </div>

        <div className={styles.processGrid}>
          <article className={styles.processCard}>
            <div className={styles.processCardTop}><span className={styles.processIcon}><Wheat size={21} /></span><span className={styles.lineLabel}>GRAIN MILLING</span></div>
            <h3>From grain to household flour.</h3>
            <p>Concept range: maize flour for ugali and other household uses, flour concepts for chapati and porridge, plus customer-specified milling jobs.</p>
            <ol className={styles.stageList}>{millingStages.map(([number, title, description]) => <li key={number}><span>{number}</span><div><strong>{title}</strong><small>{description}</small></div></li>)}</ol>
          </article>
          <article className={`${styles.processCard} ${styles.oilCard}`}>
            <div className={styles.processCardTop}><span className={styles.processIcon}><Droplets size={21} /></span><span className={styles.lineLabel}>OILSEED PROCESSING</span></div>
            <h3>From seed or nut to cooking oil.</h3>
            <p>Groundnut oil and sunflower oil fit within Kedu Millers as a related processing line. The technical distinction is important: seeds are pressed or otherwise extracted, then the oil is settled or filtered and packaged—not milled into flour.</p>
            <ol className={styles.stageList}>{oilStages.map(([number, title, description]) => <li key={number}><span>{number}</span><div><strong>{title}</strong><small>{description}</small></div></li>)}</ol>
          </article>
        </div>

        <div className={styles.farmsLink}>
          <span className={styles.farmsIcon}><Factory size={20} /></span>
          <div><strong>A possible Kedu Farms → Kedu Millers connection</strong><p>Maize from Kedu Farms could supply the milling line when the crop, grade, moisture, quantity and timing are confirmed. It is not assumed to be the only source or a guaranteed supply; external sourcing may be needed.</p></div>
          <span className={styles.planningTag}>SUPPLY SUBJECT TO VERIFICATION</span>
        </div>
      </div>
    </section>

    <section className={styles.blendSection} aria-labelledby="millers-blend-title">
      <div className={styles.wrap}>
        <div className={styles.blendPanel}>
          <div className={styles.blendIcon}><Filter size={23} /></div>
          <div><p className={styles.eyebrow}>PORRIDGE BLEND CONCEPTS</p><h2 id="millers-blend-title">A useful idea needs a verified recipe.</h2><p>Multi-grain porridge blends can be explored as product concepts. No blend recipe, nutrient profile, allergen status, food-safety validation or suitability for children or people with illness is confirmed here. Before any such claim or sale, the formulation, labelling and applicable food-safety requirements need qualified review. This page makes no medical or nutrition claim.</p></div>
          <span className={styles.blendBadge}><ShieldCheck size={15} /> REVIEW BEFORE SALE</span>
        </div>
      </div>
    </section>

    <section className={styles.serviceSection} id="millers-service-preview" aria-labelledby="millers-service-title">
      <div className={styles.wrap}>
        <div className={styles.serviceLayout}>
          <div className={styles.serviceIntro}>
            <p className={styles.eyebrow}>CUSTOMER-SPECIFIED MILLING</p>
            <h2 id="millers-service-title">Preview a production brief.</h2>
            <p>Try choosing grain, intended use, batch size, packaging and a preferred collection date. This demonstrates how a future milling request could be captured; it does not book production or reserve a collection slot.</p>
            <div className={styles.serviceFacts}><span><CalendarDays size={15} /> Collection date is a preference only</span><span><Truck size={15} /> Collection and delivery still need confirmation</span></div>
          </div>
          <div className={styles.serviceFormCard}>
            <div className={styles.formNote}><ShieldCheck size={16} /><span>Browser-only demo · do not enter private or sensitive information.</span></div>
            <form onSubmit={createBriefPreview}>
              <div className={styles.formGrid}>
                <label>Grain type<select name="grain" value={brief.grain} onChange={updateBrief}><option>Maize</option><option>Sorghum</option><option>Millet</option><option>Customer-specified blend</option></select></label>
                <label>Intended use<select name="intendedUse" value={brief.intendedUse} onChange={updateBrief}><option>Ugali flour</option><option>Chapati flour concept</option><option>Porridge flour concept</option><option>Other / to discuss</option></select></label>
                <label>Sample batch size<select name="batchSize" value={brief.batchSize} onChange={updateBrief}><option>10 kg</option><option>25 kg</option><option>50 kg</option><option>100 kg</option></select></label>
                <label>Pack format<select name="packFormat" value={brief.packFormat} onChange={updateBrief}><option>Bulk / customer container</option><option>1 kg bags</option><option>2 kg bags</option><option>5 kg bags</option></select></label>
                <label className={styles.fullField}>Preferred collection date<input name="collectionDate" type="date" min={COLLECTION_MIN_DATE} value={brief.collectionDate} onChange={updateBrief} /></label>
                <label className={styles.fullField}>Product or milling notes <textarea name="notes" rows="3" maxLength="220" value={brief.notes} onChange={updateBrief} placeholder="Optional sample notes: texture, sifting or packaging preference" /></label>
              </div>
              <button className={styles.primaryButton} type="submit">Create sample brief preview <ArrowRight size={16} /></button>
            </form>
            {preview && <div className={styles.previewReceipt} role="status" aria-live="polite">
              <div className={styles.previewHeader}><CheckCircle2 size={19} /><div><strong>Demo brief preview created</strong><small>{preview.reference} · stored only in this page session</small></div></div>
              <dl><div><dt>Grain & use</dt><dd>{preview.grain} · {preview.intendedUse}</dd></div><div><dt>Batch & packaging</dt><dd>{preview.batchSize} · {preview.packFormat}</dd></div>{preview.collectionDate && <div><dt>Preferred collection</dt><dd>{preview.collectionDate} · not reserved</dd></div>}{preview.notes && <div><dt>Notes</dt><dd>{preview.notes}</dd></div>}</dl>
              <p>This is not a production order or confirmed appointment. Nothing was submitted, scheduled, saved to Kedu systems or charged.</p>
            </div>}
          </div>
        </div>
      </div>
    </section>

    <div id="millers-catalogue"><KeduStorefront businessSlug="kedu-millers" businessName="Kedu Millers" /></div>
  </>;
}
