'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, MapPin, PackageCheck, ShieldCheck, Store, Truck, Utensils } from 'lucide-react';
import KeduStorefront from './KeduStorefront';
import styles from './KeduFoods.module.css';

const serviceAreas = ['Chala & Taveta', 'Voi', 'Mwatate', 'Wundanyi'];

export default function KeduFoods() {
  return <>
    <section className={styles.introSection} aria-labelledby="foods-intro-title">
      <div className={styles.wrap}>
        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>KEDU FOODS · FULL MEALS</p>
            <h2 id="foods-intro-title">Prepared with care.<br /><em>Delivered across Taita Taveta.</em></h2>
            <p className={styles.lead}>A delivery-led, full-meal concept built around practical preparation kitchens, a small dine-in corner and delivery to homes, workplaces and institutions.</p>
            <div className={styles.actions}>
              <a className={styles.primaryButton} href="#foods-menu">Browse the sample menu <ArrowRight size={16} /></a>
              <a className={styles.secondaryButton} href="#foods-model">See how it works</a>
            </div>
            <div className={styles.trustRow}><span><Utensils size={15} /> Full Kenyan meals</span><span><Store size={15} /> About 10–15 seats per joint · concept</span><span><Truck size={15} /> Kedu Logistics · demo delivery</span></div>
          </div>
          <figure className={styles.heroImage}>
            <Image src="/images/kedu-foods-pilau.webp" alt="Illustrative stock photograph of a pilau-style rice and meat meal with salad; not a verified Kedu Foods menu item." fill priority sizes="(max-width: 760px) 100vw, 50vw" />
            <figcaption>UNSPLASH STOCK PHOTO · ILLUSTRATIVE ONLY · NOT A KEDU FOOD</figcaption>
          </figure>
        </div>

        <div className={styles.disclosure} role="note"><ShieldCheck size={18} /><div><strong>Concept storefront · sample content only</strong><span>No Kedu Foods kitchen, menu item, price, stock, service area or delivery route is confirmed as live here. The meal photography and all products and fulfilment steps are illustrative demonstrations; no order or payment is sent or created.</span></div></div>
      </div>
    </section>

    <section className={styles.modelSection} id="foods-model" aria-labelledby="foods-model-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>A MEAL-FIRST OPERATING MODEL</p><h2 id="foods-model-title">A kitchen for preparation.<br />A joint for a small table.</h2></div><p>The idea is closer to a compact food-preparation hub than a full-service hotel: prepare complete meals, pack them safely, serve a small number of dine-in customers and focus on planned local delivery.</p></div>
        <div className={styles.modelGrid}>
          <article className={styles.modelCard}>
            <div className={styles.kitchenImage}>
              <div className={styles.kitchenIllustration} role="img" aria-label="Stylised illustration of a compact food-preparation kitchen; concept only">
                <div className={styles.kitchenWindow}><span /></div>
                <div className={styles.kitchenShelf}><span /><span /><span /></div>
                <div className={styles.kitchenCounter} />
                <div className={styles.prepBoard} />
                <div className={styles.kitchenPot}><span /></div>
                <span className={styles.kitchenCaption}>STYLISED KITCHEN GRAPHIC · CONCEPT ONLY</span>
              </div>
            </div>
            <div className={styles.cardCopy}><span className={styles.step}>01 · PREPARE</span><h3>Meal-preparation hubs</h3><p>Central preparation points would cook, portion and pack full meals for nearby homes, offices, schools and hospitals. This is a CSS illustration, not a photograph of a Kedu premises.</p></div>
          </article>
          <article className={styles.modelCard}>
            <span className={styles.cardIcon}><Store size={21} /></span><span className={styles.step}>02 · SERVE LOCALLY</span><h3>Small dine-in corners</h3><p>Each proposed joint is designed for about 10–15 diners at a time, with dine-in service remaining intentionally small while delivery takes priority.</p><div className={styles.capacity}><strong>10–15</strong><span>illustrative seats per joint<br />not a confirmed premises count</span></div>
          </article>
          <article className={styles.modelCard}>
            <span className={styles.cardIcon}><PackageCheck size={21} /></span><span className={styles.step}>03 · DISPATCH</span><h3>Handoff to Kedu Logistics</h3><p>The proposed journey is: Kedu Foods prepares and packs the meal, then Kedu Logistics handles a simulated pickup and delivery timeline.</p><div className={styles.flow}><span>Cook & pack</span><ArrowRight size={14} /><span>Logistics handoff</span><ArrowRight size={14} /><span>Customer</span></div>
          </article>
        </div>
      </div>
    </section>

    <section className={styles.areaSection} aria-labelledby="foods-area-title">
      <div className={styles.wrap}>
        <div className={styles.areaPanel}>
          <div><p className={styles.eyebrow}>T A I T A&nbsp; T A V E T A</p><h2 id="foods-area-title">A county-wide ambition,<br />built from local delivery zones.</h2><p>These are planning examples for a future operating footprint—not current coverage or a promise that delivery is available in every location.</p></div>
          <div className={styles.areaList} aria-label="Illustrative delivery planning areas">{serviceAreas.map((area) => <span key={area}><MapPin size={15} />{area}<small>planning example</small></span>)}</div>
        </div>
      </div>
    </section>

    <section className={styles.bitesSection} aria-labelledby="foods-bites-title">
      <div className={styles.wrap}>
        <div className={styles.bitesCard}><div><p className={styles.eyebrow}>TWO COMPLEMENTARY FOOD LINES</p><h2 id="foods-bites-title">Kedu Foods is for full meals.<br />Kedu Bites is for snacks.</h2><p>Kedu Foods focuses on complete meal plates. Groundnuts, doughnuts, chips, meat choma, kebabs, smokies and samosas belong to the separate Kedu Bites snack concept, with its own joints and supply-and-delivery focus for places such as schools, hospitals, towns and homes.</p></div><Link href="/businesses/kedu-bites" className={styles.secondaryButton}>Explore Kedu Bites <ArrowRight size={15} /></Link></div>
      </div>
    </section>

    <div id="foods-menu"><KeduStorefront businessSlug="kedu-foods" businessName="Kedu Foods" /></div>
  </>;
}
