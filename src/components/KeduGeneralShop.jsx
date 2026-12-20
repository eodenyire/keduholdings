'use client';

import Image from 'next/image';
import KeduStorefront from './KeduStorefront';
import styles from './KeduAgrovet.module.css';

const narrationTranscript = 'Welcome to the Kedu General Shop storefront demo. Every product, pack size, price, stock count, image and offer you see is fictional sample content. Browse the grocery and household catalogue, then use the shared demo customer sign-in to test the cart, choose sample delivery or collection, and complete the no-charge checkout simulation. No order is created, no stock is reserved, and no payment is requested or collected.';

export default function KeduGeneralShop() {
  return <>
    <section className={styles.mediaSection} aria-labelledby="general-shop-demo-media-title">
      <div className={styles.wrap}>
        <div className={styles.mediaHeading}>
          <div>
            <p className={styles.eyebrow}>AUDIO GUIDE &amp; VISUALS · DEMO</p>
            <h2 id="general-shop-demo-media-title">A sample neighbourhood shop journey.</h2>
            <p className={styles.intro}>Generated illustrative media supports this fictional storefront prototype. It does not show an actual Kedu outlet or product.</p>
          </div>
          <div className={styles.audioCard}>
            <div>
              <p className={styles.audioLabel}>A SHORT AUDIO GUIDE</p>
              <p className={styles.audioText}>Listen to what is fictional and how the demo cart works.</p>
            </div>
            <audio controls preload="none" aria-label="Audio guide to the fictional Kedu General Shop demo">
              <source src="/audio/kedu-general-shop-demo-guide.wav" type="audio/wav" />
              Your browser does not support this audio format.
            </audio>
            <details className={styles.transcript}>
              <summary>Read the transcript</summary>
              <p>{narrationTranscript}</p>
            </details>
          </div>
        </div>
        <figure className={styles.videoFigure}>
          <Image src="/images/general-shop-demo-store.webp" alt="Generated illustrative interior of a fictional neighbourhood shop with unbranded shelves and fresh produce" width={1600} height={900} sizes="(max-width: 760px) 100vw, 1220px" style={{ display: 'block', width: '100%', height: 'auto' }} />
          <figcaption>AI-GENERATED ILLUSTRATIVE STILL · NOT AN ACTUAL KEDU PREMISES</figcaption>
        </figure>
      </div>
    </section>
    <KeduStorefront businessSlug="kedu-general-shop" businessName="Kedu General Shop" />
  </>;
}
