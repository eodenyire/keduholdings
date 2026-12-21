'use client';

import Image from 'next/image';
import KeduStorefront from './KeduStorefront';
import styles from './KeduElectronics.module.css';

const marketExamples = [
  { category: 'Smartphones', product: 'Jx Note 12 · 6.6″ · 4/64 GB', retailer: 'Jumia Kenya', price: 'KSh 18,240', url: 'https://www.jumia.co.ke/jx-share-this-product-note-12-smartphone-6.6-display-4gb-ram-64gb-storage-dual-sim-android-13-329127873.html' },
  { category: 'Laptops', product: 'HP OMEN 17 · i7 · RTX 4060', retailer: 'Computers Kenya', price: 'KSh 165,000 sale', url: 'https://computerskenya.com/product/hp-omen-17-gaming-laptop-core-i7/' },
  { category: 'Smart TVs', product: 'LG QNED70 4K · 55-inch option', retailer: 'NextBuy Kenya', price: 'KSh 73,500', url: 'https://nextbuy.co.ke/product/lg-qned-ai-qned70-4k-smart-tv/' },
  { category: 'Audio', product: 'Soundcore P25i wireless earbuds', retailer: 'Earpods Kenya', price: 'KSh 2,400', url: 'https://earpodskenya.co.ke/?p=11' },
  { category: 'Home appliances', product: 'Hisense 2-in-1 blender', retailer: 'Denfa Tech Electronics', price: 'KSh 3,495', url: 'https://denfatechelectronics.com/product/2in1-hisense-blender/' },
  { category: 'Power banks', product: 'Belkin 20K USB-C PD 30W', retailer: 'Almiria Techstore Kenya', price: 'KSh 11,800 · tax excluded', url: 'https://www.almiriatechstore.co.ke/belkin-20k-power-bank/' },
];

export default function KeduElectronics() {
  return <>
    <section className={styles.overview} aria-labelledby="electronics-overview-title">
      <div className={styles.wrap}>
        <div className={styles.overviewHeading}>
          <div>
            <p className={styles.eyebrow}>ELECTRONICS · FICTIONAL STORE DEMO</p>
            <h2 id="electronics-overview-title">Explore a sample electronics shop.</h2>
            <p>Browse illustrative phones, computing, home entertainment and accessories. These generated visuals and sample listings are not verified Kedu products or live stock.</p>
          </div>
          <a className={styles.skipLink} href="#electronics-catalogue">Browse sample products <span aria-hidden="true">↓</span></a>
        </div>

        <div className={styles.mediaGrid}>
          <figure className={styles.showroomFigure}>
            <Image src="/images/electronics-demo-showroom.webp" alt="Generated illustrative neighbourhood electronics showroom with an unbranded television, laptop and smartphone" fill priority sizes="(max-width: 760px) 100vw, 60vw" />
            <figcaption>GENERATED SHOWROOM VISUAL · NO REAL KEDU BRANCH IS SHOWN</figcaption>
          </figure>
          <div className={styles.videoCard}>
            <p className={styles.videoEyebrow}>A SHORT SHOP OVERVIEW</p>
            <h3>See the demo journey.</h3>
            <p>A brief illustrative overview of a fictional consumer-electronics shop. It does not depict a real Kedu location or products.</p>
            <video controls muted playsInline preload="metadata" poster="/images/electronics-demo-showroom.webp" aria-label="Eleven-second illustrative overview video showing a fictional electronics shop and sample device categories">
              <source src="/videos/kedu-electronics-demo-overview.mp4" type="video/mp4" />
              Your browser does not support this video format.
            </video>
            <small>ILLUSTRATIVE PRODUCT-SHOWCASE VIDEO · MUTED BY DEFAULT</small>
          </div>
        </div>

        <div className={styles.marketPanel}>
          <div className={styles.marketIntro}>
            <p className={styles.eyebrow}>KENYAN ONLINE RETAIL CONTEXT</p>
            <h3>What local electronics shops list</h3>
            <p>Independent Kenyan retailer listings can help shape a realistic demo assortment. They are market references only—not Kedu prices, stock, warranty promises or endorsements. Third-party offers may change.</p>
          </div>
          <div className={styles.marketList}>
            {marketExamples.map((item) => <a href={item.url} target="_blank" rel="noreferrer" className={styles.marketItem} key={item.category}>
              <span>{item.category}</span><strong>{item.product}</strong><small>{item.retailer} · listed {item.price}</small><span className={styles.marketLink}>View retailer page ↗</span>
            </a>)}
          </div>
          <p className={styles.marketNote}>Retail listings checked 21 Dec 2026; products, prices and stock may change, and some listings have caveats (the power-bank price excludes tax). These independent shops are not identified as Kedu suppliers. The demo catalogue below uses separately invented sample prices.</p>
        </div>
      </div>
    </section>
    <div id="electronics-catalogue">
      <KeduStorefront businessSlug="kedu-electronics" businessName="Kedu Electronics" />
    </div>
  </>;
}
