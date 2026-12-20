import Link from 'next/link';
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleDashed, MapPin, ShieldCheck, Wifi } from 'lucide-react';
import styles from './communication.module.css';

const locations = [
  { name: 'Chala', town: 'Chala, Taveta', ssid: 'Chala Connect', status: 'Pilot planning' },
  { name: 'Taveta', town: 'Taveta Town', ssid: 'Taveta Connect', status: 'Planned' },
  { name: 'Wundanyi', town: 'Wundanyi', ssid: 'Wundanyi Connect', status: 'Planned' },
  { name: 'Voi', town: 'Voi', ssid: 'Voi Connect', status: 'Planned' },
  { name: 'Mwatate', town: 'Mwatate', ssid: 'Mwatate Connect', status: 'Planned' },
];

export const metadata = {
  title: 'Communication | Kwetu Holdings',
  description: 'Kwetu Connect community internet and communications services across Taita Taveta.',
};

export default function CommunicationPage() {
  return <main className={styles.page}>
    <header className={styles.topbar}>
      <Link className={styles.brand} href="/" aria-label="Kedu Holdings home"><span className={styles.brandMark}>K</span><span>KEDU <b>COMMUNICATION</b></span></Link>
      <nav className={styles.topNav} aria-label="Communication navigation"><Link href="/">Kedu Holdings</Link><Link href="/communication/connect">Kwetu Connect</Link><Link className={styles.navButton} href="/communication/admin">Staff console <ArrowUpRight size={15} /></Link></nav>
    </header>
    <section className={styles.hero}>
      <div className={styles.heroContent}>
        <div className={styles.eyebrow}><span /> KEDU HOLDINGS · MEDIA & COMMUNICATIONS</div>
        <h1>Connecting communities.<br /><em>Powering businesses.</em></h1>
        <p>Kwetu Connect is Kedu’s planned connectivity service for homes, offices and public Wi-Fi customers across Taita Taveta.</p>
        <div className={styles.actions}><Link className={styles.buttonGold} href="/communication/connect?site=chala">Open Wi-Fi portal <ArrowRight size={17} /></Link><Link className={styles.buttonGhost} href="#locations">Explore locations</Link></div>
        <div className={styles.heroFoot}><span><MapPin size={15} /> Rooted in Chala, Taveta</span><span className={styles.notice}><CircleDashed size={14} /> Service setup in progress</span></div>
      </div>
      <div className={styles.heroVisual} aria-hidden="true"><div className={styles.signalArc} /><div className={styles.signalArcTwo} /><div className={styles.signalDot}><Wifi size={35} /></div><div className={styles.mapTag}>TAITA TAVETA <span>KENYA</span></div><div className={styles.visualLabel}>KWETU<br /><b>CONNECT</b></div></div>
    </section>
    <section className={styles.section} id="locations">
      <div className={styles.sectionHead}><div><div className={styles.eyebrow}><span /> MULTI-TOWN NETWORK</div><h2>One operating platform.<br /><em>Local service in every town.</em></h2></div><p>Each location will have its own network site. Customer accounts, package controls, payments and operations will be managed centrally.</p></div>
      <div className={styles.locationGrid}>{locations.map((location) => <article className={styles.locationCard} key={location.name}>
        <div className={styles.locationTop}><span className={styles.locationIcon}><MapPin size={17} /></span><span className={styles.statusPill}><i /> {location.status}</span></div>
        <h3>{location.name}</h3><p>{location.town}</p><div className={styles.ssid}><Wifi size={15} /><span>Public Wi-Fi SSID</span><b>{location.ssid}</b></div>
        {location.name === 'Chala' ? <Link href="/communication/connect?site=chala" className={styles.cardLink}>Open customer portal <ArrowUpRight size={15} /></Link> : <span className={styles.cardPending}>Availability not yet confirmed</span>}
      </article>)}</div>
    </section>
    <section className={styles.splitSection}>
      <div className={styles.splitCopy}><div className={styles.eyebrow}><span /> BUILT FOR TWO KINDS OF SERVICE</div><h2>Public Wi-Fi.<br /><em>Private broadband.</em></h2><p>Public hotspots will use a captive portal and payment-based access. Homes and offices will have secured connections delivered over Ethernet or a rooftop wireless link—not the public guest network.</p><div className={styles.featureList}><div><CheckCircle2 size={18} /><span><b>Community hotspots</b><small>Choose the local SSID, select a package and approve an M-PESA request.</small></span></div><div><ShieldCheck size={18} /><span><b>Homes and offices</b><small>Private service with a secured router, separate from guest Wi-Fi.</small></span></div></div></div>
      <div className={styles.flowCard}><div className={styles.flowHead}><span className={styles.pulse} /> PROPOSED CUSTOMER FLOW</div><ol><li><span>01</span><div><b>Join the hotspot</b><small>Chala Connect · captive portal</small></div></li><li><span>02</span><div><b>Select an available package</b><small>Mobile number · location-specific offer</small></div></li><li><span>03</span><div><b>Approve M-PESA on your phone</b><small>Kwetu verifies payment with Safaricom</small></div></li><li><span>04</span><div><b>Network activates access</b><small>Only after payment verification</small></div></li></ol><div className={styles.flowNote}>No prices or packages are published until service, approvals and payment setup are confirmed.</div></div>
    </section>
    <footer className={styles.footer}><div><Link className={styles.brand} href="/"><span className={styles.brandMark}>K</span><span>KEDU <b>COMMUNICATION</b></span></Link><p>A Kedu Holdings business unit · Chala Town, Taveta</p></div><div className={styles.footerRight}><Link href="/communication/connect">About Kwetu Connect</Link><Link href="/contact">Contact Kedu</Link><Link href="/communication/admin">Staff console</Link></div></footer>
  </main>;
}
