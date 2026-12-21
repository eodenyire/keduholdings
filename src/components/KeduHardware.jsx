'use client';

import Image from 'next/image';
import KeduStorefront from './KeduStorefront';
import styles from './KeduHardware.module.css';

const narrationTranscript = 'Welcome to the Kedu Hardware storefront demo. All products, specifications, pack sizes, prices, stock counts and bulk rates are fictional examples. Browse cement, reinforcing bars, roofing sheets and other sample building materials. Sign in with the demo customer account to use the cart, see a sample delivery charge or choose collection, and generate a simulated bulk quotation. Checkout and quotes are browser-only previews. No real order, quote request, stock reservation or payment is created.';

const materials = [
  { src: '/images/hardware-demo-cement.webp', alt: 'Generated illustrative blank cement sacks stacked in a warehouse', caption: 'Cement · sample 50 kg bag' },
  { src: '/images/hardware-demo-rebar.webp', alt: 'Generated illustrative bundles of ribbed steel reinforcing bars', caption: 'Reinforcing bars · sample lengths' },
  { src: '/images/hardware-demo-roofing.webp', alt: 'Generated illustrative stack of corrugated roofing sheets', caption: 'Roofing · sample sheet sizes' },
  { src: '/images/hardware-demo-blocks.webp', alt: 'Generated illustrative hollow blocks and binding wire', caption: 'Masonry · blocks & binding wire' },
];

export default function KeduHardware() {
  return <>
    <section className={styles.mediaSection} aria-labelledby="hardware-demo-media-title">
      <div className={styles.wrap}>
        <div className={styles.mediaHeading}>
          <div>
            <p className={styles.eyebrow}>BUILDING MATERIALS · FICTIONAL DEMO</p>
            <h2 id="hardware-demo-media-title">A sample building-supplies journey.</h2>
            <p className={styles.intro}>Generated, unbranded illustrative visuals show the kinds of construction materials used in this prototype—not verified Kedu products or an actual branch.</p>
          </div>
          <div className={styles.audioCard}>
            <div>
              <p className={styles.audioLabel}>A SHORT AUDIO GUIDE</p>
              <p className={styles.audioText}>Hear how the fictional catalogue, quantity-based bulk rates and local-only quote preview work.</p>
            </div>
            <audio controls preload="none" aria-label="Audio guide to the fictional Kedu Hardware demo">
              <source src="/audio/kedu-hardware-demo-guide.wav" type="audio/wav" />
              Your browser does not support this audio format.
            </audio>
            <details className={styles.transcript}>
              <summary>Read the transcript</summary>
              <p>{narrationTranscript}</p>
            </details>
          </div>
        </div>
        <div className={styles.visualGrid} aria-label="Generated illustrative construction materials">
          <figure className={styles.yardFigure}>
            <Image src="/images/hardware-demo-yard.webp" alt="Generated illustrative building-materials yard with blank cement sacks, steel reinforcing bars, roofing sheets and concrete blocks" fill priority sizes="(max-width: 760px) 100vw, 60vw" />
            <figcaption>GENERATED BUILDING-MATERIALS YARD · FICTIONAL · NO TRADEMARKS</figcaption>
          </figure>
          <div className={styles.materialGrid}>
            {materials.map((item) => <figure className={styles.materialCard} key={item.src}>
              <div><Image src={item.src} alt={item.alt} fill sizes="(max-width: 760px) 50vw, 25vw" /></div>
              <figcaption>{item.caption}<small>Illustrative sample · not a live listing</small></figcaption>
            </figure>)}
          </div>
        </div>
        <figure className={styles.videoFigure}>
          <video controls muted playsInline preload="metadata" poster="/images/hardware-demo-yard.webp" aria-label="Generated five-second walkthrough of a fictional building-materials yard">
            <source src="/videos/kedu-hardware-demo-walkthrough.mp4" type="video/mp4" />
            Your browser does not support this video format.
          </video>
          <figcaption>AI-GENERATED ILLUSTRATIVE DEMO VIDEO · FICTIONAL MATERIALS YARD · MUTED BY DEFAULT</figcaption>
        </figure>
      </div>
    </section>
    <KeduStorefront businessSlug="kedu-hardware" businessName="Kedu Hardware" />
  </>;
}
