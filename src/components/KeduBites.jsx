'use client';

import Link from 'next/link';
import { ArrowRight, Boxes, MapPin, PackageCheck, ShieldCheck, School, Truck, Utensils } from 'lucide-react';
import KeduStorefront from './KeduStorefront';
import styles from './KeduBites.module.css';

const planningAreas = ['Chala & Taveta', 'Voi', 'Mwatate', 'Wundanyi'];

export default function KeduBites() {
  return <>
    <section className={styles.introSection} aria-labelledby="bites-intro-title">
      <div className={styles.wrap}>
        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>KEDU BITES · SNACKS & SUPPLIES</p>
            <h2 id="bites-intro-title">Good bites.<br /><em>Made for sharing.</em></h2>
            <p className={styles.lead}>A snack-first concept for joints, schools, hospitals, workplaces, towns and homes—with supplies and local delivery at the heart of the idea.</p>
            <div className={styles.actions}>
              <a className={styles.primaryButton} href="#bites-menu">Explore the sample bites <ArrowRight size={16} /></a>
              <a className={styles.secondaryButton} href="#bites-model">See the supply model</a>
            </div>
            <div className={styles.trustRow}><span><Utensils size={15} /> Snacks only</span><span><Boxes size={15} /> Sample group supplies</span><span><Truck size={15} /> Kedu Logistics · simulated</span></div>
          </div>
          <figure className={styles.heroVisual}>
            <div className={styles.snackPlatter} role="img" aria-label="Stylised CSS illustration of doughnut, samosa, chips, groundnuts and skewered snacks; fictional concept art">
              <span className={styles.platterRing} />
              <span className={`${styles.snack} ${styles.snackDonut}`} />
              <span className={`${styles.snack} ${styles.snackSamosa}`} />
              <span className={`${styles.snack} ${styles.snackFries}`} />
              <span className={`${styles.snack} ${styles.snackNuts}`} />
              <span className={`${styles.snack} ${styles.snackSkewer}`} />
              <span className={`${styles.snack} ${styles.snackSmokie}`} />
              <span className={`${styles.snack} ${styles.snackDip}`} />
              <span className={styles.platterLabel}>A LITTLE OF EVERYTHING</span>
            </div>
            <figcaption>STYLISED CSS SNACK ART · FICTIONAL CONCEPT</figcaption>
          </figure>
        </div>
        <div className={styles.disclosure} role="note"><ShieldCheck size={18} /><div><strong>Concept storefront · sample content only</strong><span>No Kedu Bites joint, menu, product, price, stock, supply agreement or delivery area is confirmed as live here. Artwork, sample listings, bulk tiers, delivery fee and tracking are demonstrations only; no snack order, supply request, courier dispatch or charge is created.</span></div></div>
      </div>
    </section>

    <section className={styles.modelSection} id="bites-model" aria-labelledby="bites-model-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>A SNACK-LED SUPPLY MODEL</p><h2 id="bites-model-title">Made at local joints.<br />Packed for the next stop.</h2></div><p>Kedu Bites is designed around focused snack preparation and planned batch supplies—not full meals or a full-service restaurant. Sample orders demonstrate small household portions and larger group quantities.</p></div>
        <div className={styles.modelGrid}>
          <article className={styles.modelCard}><span className={styles.cardIcon}><Utensils size={21} /></span><span className={styles.step}>01 · PREPARE</span><h3>Snack-preparation joints</h3><p>Proposed local joints would prepare groundnuts, doughnuts, chips, choma, kebabs, smokies and samosas in manageable batches. This page does not confirm an open premises.</p><div className={styles.snackTags}><span>Groundnuts</span><span>Doughnuts</span><span>Chips</span><span>Choma & kebabs</span><span>Smokies & samosas</span></div></article>
          <article className={styles.modelCard}><span className={styles.cardIcon}><School size={21} /></span><span className={styles.step}>02 · SUPPLY GROUPS</span><h3>Schools, hospitals & workplaces</h3><p>The intended idea includes convenient snack supplies for institutions, town customers, work teams, family gatherings and homes. Any batch prices here are invented examples.</p><div className={styles.supplyCallout}><strong>Small pack to group batch</strong><span>Try illustrative quantities in the demo cart; no supply request is sent.</span></div></article>
          <article className={styles.modelCard}><span className={styles.cardIcon}><PackageCheck size={21} /></span><span className={styles.step}>03 · DELIVER</span><h3>Handoff to Kedu Logistics</h3><p>A future delivery journey could hand prepared snacks from a Kedu Bites joint to Kedu Logistics for local fulfilment. The order and tracking experience below are browser-only simulations.</p><div className={styles.flow}><span>Prepare & pack</span><ArrowRight size={14} /><span>Logistics handoff</span><ArrowRight size={14} /><span>Customer</span></div></article>
        </div>
      </div>
    </section>

    <section className={styles.areaSection} aria-labelledby="bites-area-title">
      <div className={styles.wrap}>
        <div className={styles.areaPanel}>
          <div><p className={styles.eyebrow}>T A I T A&nbsp; T A V E T A</p><h2 id="bites-area-title">Close to the community.<br />Planned for local routes.</h2><p>These are planning examples for a future operating footprint, not current branch locations, delivery coverage or an availability promise.</p></div>
          <div className={styles.areaList} aria-label="Illustrative Kedu Bites planning areas">{planningAreas.map((area) => <span key={area}><MapPin size={15} />{area}<small>planning example</small></span>)}</div>
        </div>
      </div>
    </section>

    <section className={styles.foodsSection} aria-labelledby="bites-foods-title">
      <div className={styles.wrap}>
        <div className={styles.foodsCard}><div><p className={styles.eyebrow}>TWO COMPLEMENTARY FOOD LINES</p><h2 id="bites-foods-title">Kedu Bites is for snacks.<br />Kedu Foods is for full meals.</h2><p>Groundnuts, doughnuts, chips, meat choma, kebabs, smokies and samosas belong to Kedu Bites. For full prepared meal plates and a meal-preparation hub concept, explore Kedu Foods.</p></div><Link href="/businesses/kedu-foods" className={styles.secondaryButton}>Explore Kedu Foods <ArrowRight size={15} /></Link></div>
      </div>
    </section>

    <div id="bites-menu"><KeduStorefront businessSlug="kedu-bites" businessName="Kedu Bites" /></div>
  </>;
}
