'use client';

import KeduStorefront from './KeduStorefront';
import styles from './KeduAgrovet.module.css';

const narrationTranscript = 'Welcome to the Kedu Agrovet storefront demo. Every product name, pack size, price, image and stock count on this page is fictional sample content. Browse the catalogue, sign in with the shared demo customer account, and try the simulated cart and checkout. Nothing is ordered, no real stock is reserved, and no payment is requested or collected.';

export default function KeduAgrovet() {
  return <>
    <section className={styles.mediaSection} aria-labelledby="agrovet-demo-media-title">
      <div className={styles.wrap}>
        <div className={styles.mediaHeading}>
          <div>
            <p className={styles.eyebrow}>AUDIO &amp; VIDEO WALKTHROUGH · DEMO</p>
            <h2 id="agrovet-demo-media-title">A sample Agrovet customer journey.</h2>
            <p className={styles.intro}>Generated illustrative media helps shape the future module. It does not show an actual Kedu outlet or product.</p>
          </div>
          <div className={styles.audioCard}>
            <div>
              <p className={styles.audioLabel}>A SHORT AUDIO GUIDE</p>
              <p className={styles.audioText}>Listen to what is fictional and what this demo checkout does.</p>
            </div>
            <audio controls preload="none" aria-label="Audio guide to the fictional Kedu Agrovet demo">
              <source src="/audio/kedu-agrovet-demo-guide.wav" type="audio/wav" />
              Your browser does not support this audio format.
            </audio>
            <details className={styles.transcript}>
              <summary>Read the transcript</summary>
              <p>{narrationTranscript}</p>
            </details>
          </div>
        </div>
        <figure className={styles.videoFigure}>
          <video controls muted playsInline preload="metadata" poster="/images/agrovet-demo-store.webp" aria-label="Generated illustrative video of a fictional agricultural supply shop">
            <source src="/videos/kedu-agrovet-demo-walkthrough.mp4" type="video/mp4" />
            Your browser does not support this video format.
          </video>
          <figcaption>AI-GENERATED ILLUSTRATIVE DEMO VIDEO · NOT AN ACTUAL KEDU PREMISES · MUTED BY DEFAULT</figcaption>
        </figure>
      </div>
    </section>
    <KeduStorefront businessSlug="kedu-agrovet" businessName="Kedu Agrovet" />
  </>;
}
