'use client';

import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import styles from './KeduPropertiesExperience.module.css';

const TYPE_LABELS = {
  residential: 'Residential', commercial: 'Commercial', land: 'Land',
  mixed_use: 'Mixed use', development: 'Development', other: 'Property',
};

export default function KeduPropertiesExperience() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/kedu-properties/listings', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'The portfolio register is unavailable.');
        if (active) setRecords(data.properties || []);
      })
      .catch(() => { if (active) setUnavailable(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <section className={styles.section} aria-labelledby="kedu-properties-register-title">
    <div className={styles.wrap}>
      <div className={styles.heading}><p className={styles.eyebrow}>KEDU PROPERTIES REGISTER</p><h2 id="kedu-properties-register-title">Portfolio properties</h2><p>Only operational records that Kedu has explicitly approved for public listing appear here.</p></div>
      {loading ? <p className={styles.state} role="status">Loading current portfolio records…</p> : unavailable ? <p className={styles.state} role="alert">The portfolio register is temporarily unavailable. No property facts are being shown.</p> : records.length ? <div className={styles.grid}>
        {records.map((record) => <article className={styles.card} key={record.id}>
          <p className={styles.type}>{TYPE_LABELS[record.type] || 'Property'}</p>
          <h3>{record.name}</h3>
          <p className={styles.location}><MapPin size={15} />{record.directions}</p>
          {record.description && <p className={styles.description}>{record.description}</p>}
        </article>)}
      </div> : <p className={styles.state}>There are no public Kedu Properties records at this time.</p>}
    </div>
  </section>;
}
