'use client';

import { ArrowRight, ArrowUpRight, MapPin, MessageCircle, Thermometer, Wheat } from 'lucide-react';
import styles from './KeduWarehousesExperience.module.css';

const grainTypes = ['Maize', 'Ndengu', 'Beans'];

export default function KeduWarehousesExperience({ enquiryHrefs }) {
  return (
    <div className={styles.warehousesPage}>
      <section className={styles.planSection} id="warehouse-plan" aria-labelledby="warehouse-plan-title">
        <div className="wrap">
          <div className={styles.sectionIntro}>
            <span className={styles.eyebrow}><i /> Warehouse development plan</span>
            <h2 id="warehouse-plan-title">Storage planned around<br />local supply and demand.</h2>
            <p>Kedu is establishing two distinct storage concepts: cold storage for tomatoes and other perishables in Chala Town, and a large dry-goods warehouse for selected staple crops.</p>
          </div>

          <div className={styles.facilityGrid}>
            <article className={styles.facilityCard}>
              <div className={`${styles.conceptVisual} ${styles.coldVisual}`} aria-label="Illustrative concept graphic for planned cold storage">
                <span className={styles.visualLabel}>Concept illustration · not a facility photo</span>
                <div className={styles.visualIcon}><Thermometer size={36} strokeWidth={1.4} /></div>
                <span className={styles.visualWord}>COLD<br />STORAGE</span>
              </div>
              <div className={styles.facilityCopy}>
                <div className={styles.facilityMeta}><span>01 / PERISHABLES</span><span className={styles.status}><i /> Planned</span></div>
                <h3>Cold storage in Chala Town</h3>
                <p>The plan is to establish cold-storage space for tomatoes and other goods that can spoil over time, supporting more careful holding between harvest and sale.</p>
                <div className={styles.location}><MapPin size={15} /> Chala Town · Taveta</div>
                <div className={styles.productTags}><span>Tomatoes</span><span>Other perishables</span></div>
              </div>
            </article>

            <article className={styles.facilityCard}>
              <div className={`${styles.conceptVisual} ${styles.grainVisual}`} aria-label="Illustrative concept graphic for a planned dry-goods warehouse">
                <span className={styles.visualLabel}>Concept illustration · not a facility photo</span>
                <div className={styles.visualIcon}><Wheat size={38} strokeWidth={1.4} /></div>
                <span className={styles.visualWord}>DRY<br />GOODS</span>
              </div>
              <div className={styles.facilityCopy}>
                <div className={styles.facilityMeta}><span>02 / STAPLE CROPS</span><span className={styles.status}><i /> Planned</span></div>
                <h3>Large dry-goods warehouse</h3>
                <p>The proposed warehouse is intended to hold maize, ndengu and beans when supply is high, with the aim of selling later as demand changes. The site is yet to be confirmed.</p>
                <div className={styles.location}><MapPin size={15} /> Location to be confirmed</div>
                <div className={styles.productTags}>{grainTypes.map((crop) => <span key={crop}>{crop}</span>)}</div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className={styles.storageSection} aria-labelledby="storage-cycle-title">
        <div className="wrap">
          <div className={styles.storageHeading}>
            <div>
              <span className={styles.eyebrow}><i /> Intended storage role</span>
              <h2 id="storage-cycle-title">A plan for seasonal surplus.</h2>
            </div>
            <p>The dry-goods concept is intended to help bridge changes in supply and demand. This is a future operating aim—not a current stock or sales offer.</p>
          </div>
          <div className={styles.cycleGrid}>
            <div className={styles.cycleStep}><span>01</span><h3>Supply is high</h3><p>Identify surplus maize, ndengu and beans during periods of stronger supply.</p></div>
            <div className={styles.cycleArrow} aria-hidden="true"><ArrowRight size={18} /></div>
            <div className={styles.cycleStep}><span>02</span><h3>Hold for later</h3><p>Store selected dry goods for a later sales period, subject to confirmed facility terms.</p></div>
            <div className={styles.cycleArrow} aria-hidden="true"><ArrowRight size={18} /></div>
            <div className={styles.cycleStep}><span>03</span><h3>Respond to demand</h3><p>Offer goods for sale later as demand changes, when the planned service is ready.</p></div>
          </div>
        </div>
      </section>

      <section className={styles.enquirySection} id="warehouse-enquiry">
        <div className="wrap">
          <div className={styles.enquiryPanel}>
            <div><span className={styles.eyebrow}><i /> Interested in the plan?</span><h2>Talk with Kedu about<br />warehouse development.</h2><p>Choose the closest facility to open a WhatsApp draft asking for your commodity, approximate quantity and unit, preferred arrival timing, expected storage period, and current location. This is an enquiry only—not a booking; storage availability is unconfirmed.</p></div>
            <div className={styles.enquiryActions}>
              <a className={styles.enquiryButton} href={enquiryHrefs.cold} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} /> Ask about cold storage <ArrowUpRight size={16} /></a>
              <a className={`${styles.enquiryButton} ${styles.enquiryButtonSecondary}`} href={enquiryHrefs.dry} target="_blank" rel="noopener noreferrer"><Wheat size={17} /> Ask about dry-goods storage <ArrowUpRight size={16} /></a>
            </div>
          </div>
          <p className={styles.disclaimer}>Planning-stage information only. Capacity, operating dates, intake criteria, storage conditions, prices, certifications and availability have not been confirmed. An enquiry is not a reservation or guarantee of service.</p>
        </div>
      </section>
    </div>
  );
}
