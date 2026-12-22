'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, CheckCircle2, CircleDashed, LockKeyhole, MapPin, ShieldCheck, Smartphone, Wifi } from 'lucide-react';
import styles from './connect.module.css';

const fallbackLocations = [
  { slug: 'taveta', name: 'Taveta', town: 'Taveta', ssid: 'Taveta Connect' },
  { slug: 'voi', name: 'Voi', town: 'Voi', ssid: 'Voi' },
  { slug: 'wundanyi', name: 'Wundanyi', town: 'Wundanyi', ssid: 'Wundanyi' },
  { slug: 'mwatate', name: 'Mwatate', town: 'Mwatate', ssid: 'Mwatate Connect' },
];

export default function ConnectEntry({ initialSite = 'taveta', initialSsid = '' }) {
  const [site, setSite] = useState(initialSite);
  const [locations, setLocations] = useState(fallbackLocations);
  const [packages, setPackages] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogConfigured, setCatalogConfigured] = useState(false);
  const location = locations.find((item) => item.slug === site) || locations[0];
  const packageCounts = useMemo(() => locations.reduce((counts, item) => {
    counts[item.slug] = packages.filter((plan) => {
      const planLocation = Array.isArray(plan.location) ? plan.location[0] : plan.location;
      return planLocation?.slug === item.slug;
    }).length;
    return counts;
  }, {}), [locations, packages]);
  const selectedSsid = location.ssid || initialSsid;
  const customerHref = `/communication/portal?site=${encodeURIComponent(location.slug)}&ssid=${encodeURIComponent(selectedSsid)}`;


  useEffect(() => {
    let active = true;
    fetch('/api/connect/locations', { cache: 'no-store' })
      .then(async (response) => ({ response, payload: await response.json() }))
      .then(({ response, payload }) => {
        if (!active || !response.ok || !Array.isArray(payload.locations) || payload.locations.length === 0) return;
        setLocations(payload.locations);
        setSite((current) => payload.locations.some((item) => item.slug === current) ? current : payload.locations[0].slug);
      })
      .catch(() => { /* Keep the agreed fallback list visible while the live catalogue is unavailable. */ });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    fetch('/api/connect/packages', { cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json();
        setPackages(payload.packages || []);
        setCatalogConfigured(Boolean(payload.configured));
      })
      .catch(() => { setPackages([]); setCatalogConfigured(false); })
      .finally(() => setCatalogLoaded(true));
  }, []);

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/businesses/kedu-connect" className={styles.brand} aria-label="Kedu Connect"><span className={styles.brandMark}>K</span><span>KEDU <b>CONNECT</b></span></Link>
      <nav className={styles.nav} aria-label="Kedu Connect navigation"><Link href="/businesses/kedu-connect">Kedu Connect</Link><Link href="/">Kedu Holdings</Link><Link className={styles.staffNav} href="/communication/admin"><LockKeyhole size={14} /> Staff access</Link></nav>
    </header>

    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        <div className={styles.eyebrow}><span /> KEDU HOLDINGS · KEDU CONNECT</div>
        <h1>Your connection<br /><em>starts here.</em></h1>
        <p>A single entry for Kedu Connect customers and the service team. Choose your local Wi-Fi site to check packages, or sign in to the staff operations console.</p>
        <div className={styles.locationPicker}><MapPin size={16} /><label htmlFor="connect-site">Your location</label><select id="connect-site" value={site} onChange={(event) => setSite(event.target.value)}>{locations.map((item) => <option key={item.slug} value={item.slug}>{item.name} · {item.ssid}</option>)}</select></div>
        {initialSsid && <p className={styles.detectedSsid}><Wifi size={14} /> Network detected: <b>{initialSsid}</b></p>}
        <Link href={customerHref} className={styles.primaryButton}>Continue to customer portal <ArrowRight size={17} /></Link>
      </div>
      <div className={styles.heroCard}>
        <div className={styles.signalIcon}><Wifi size={28} /></div>
        <small>KEDU CONNECT · CUSTOMER WI-FI</small>
        <h2>{selectedSsid}</h2>
        <p>{location.town}, Taita Taveta County</p>
        <div className={styles.portalSteps}><span><i>01</i> Enter your M-PESA number</span><span><i>02</i> Choose a package</span><span><i>03</i> Approve the prompt on your phone</span><span><i>04</i> Access after payment verification</span></div>
        <div className={styles.pinSafety}><ShieldCheck size={15} /> Your M-PESA PIN is entered on your handset, never on this website.</div>
      </div>
    </section>

    <section className={styles.content}>
      <div className={styles.sectionHeading}><div><div className={styles.eyebrow}><span /> LOCAL NETWORKS</div><h2>Find your Kedu Connect site</h2></div><p>Only packages returned by the live service catalogue are described as available. Selecting a planned location will not start a payment.</p></div>
      {!catalogConfigured && catalogLoaded && <div className={styles.setupNotice} role="status"><CircleDashed size={18} /><p><b>Customer sales are not enabled yet.</b><br />The package catalogue or payment setup is not connected. You can review the portal, but no payment will be requested until a site is launched.</p></div>}
      <div className={styles.siteGrid}>{locations.map((item) => {
        const count = packageCounts[item.slug] || 0;
        const available = catalogConfigured && count > 0;
        return <article key={item.slug} className={`${styles.siteCard} ${site === item.slug ? styles.siteSelected : ''}`}>
          <div className={styles.siteTop}><span className={styles.siteIcon}><MapPin size={16} /></span><span className={available ? styles.liveBadge : styles.plannedBadge}><i /> {available ? 'Packages available' : 'Preparing'}</span></div>
          <h3>{item.name}</h3><p>{item.town}</p>
          <div className={styles.ssidLine}><Wifi size={14} /><span>SSID</span><b>{item.ssid}</b></div>
          <div className={styles.siteCardBottom}>
            <span>{catalogLoaded ? available ? `${count} package${count === 1 ? '' : 's'}` : 'No live packages' : 'Checking availability…'}</span>
            <button type="button" onClick={() => setSite(item.slug)} aria-label={`Choose ${item.name}`}><ArrowRight size={16} /></button>
          </div>
        </article>;
      })}</div>
    </section>

    <section className={styles.accessGrid}>
      <article className={styles.customerPanel}><span className={styles.panelIcon}><Smartphone size={18} /></span><div><small>CUSTOMER ACCESS</small><h2>Connected in a few steps.</h2><p>Select your SSID, enter the M-PESA number for payment, choose a package and approve the payment prompt on your phone. At a live site, Kedu Connect activates access only after payment is verified and the network confirms provisioning.</p><Link href={customerHref}>Open {location.name} portal <ArrowRight size={15} /></Link></div></article>
      <article className={styles.staffPanel}><span className={styles.panelIcon}><Building2 size={18} /></span><div><small>STAFF OPERATIONS</small><h2>Manage the service.</h2><p>Authorized staff can sign in to the role-scoped console for locations, package drafts, readiness checks and operating systems. No staff metrics are displayed before authentication.</p><Link href="/communication/admin">Open staff console <ArrowRight size={15} /></Link></div></article>
    </section>

    <footer className={styles.footer}><Link href="/businesses/kedu-connect">Kedu Holdings · Kedu Connect</Link><span><CheckCircle2 size={14} /> Customer access remains gated by verified payment and network readiness</span></footer>
  </main>;
}
