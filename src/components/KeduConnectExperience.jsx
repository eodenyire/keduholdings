'use client';

import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Cable, Check, MapPin, Radio, Router, SatelliteDish, ShieldCheck, Smartphone, Wifi } from 'lucide-react';
import styles from './KeduConnectExperience.module.css';

const phoneDisplay = '0115 036 535';
const whatsappBase = 'https://wa.me/254115036535';
const serviceAreas = ['Taveta', 'Wundanyi', 'Voi', 'Mwatate'];

const hotspotPackages = [
  { name: 'Quick Connect', price: 10, validity: '30 minutes', note: 'A quick pass for a short visit.', featured: false },
  { name: 'Day Pass', price: 40, validity: 'Full day', note: 'Stay connected while you’re out and about.', featured: true },
  { name: 'Monthly Pass', price: 700, validity: '1 month', note: 'For regular visits to Kedu Connect hotspots.', featured: false },
];

const services = [
  { icon: Wifi, label: 'Community Wi-Fi', title: 'Internet where people gather.', text: 'Shared hotspot access for churches, mosques, markets, schools, local towns and community joints.' },
  { icon: SatelliteDish, label: 'Satellite setup', title: 'Bring the backhaul to the site.', text: 'Satellite dish installation and setup to bring an internet connection to a suitable location.' },
  { icon: Radio, label: 'Wireless coverage', title: 'Carry the signal across a site.', text: 'Wireless networking equipment and access-point layout for shared spaces and local coverage.' },
  { icon: Cable, label: 'Wired networking', title: 'Connect rooms and buildings.', text: 'Network cabling and wired connections for schools, worship spaces, shops, offices and other institutions.' },
];

const flow = [
  { number: '01', title: 'Join the local SSID', text: 'Choose the Kedu Connect Wi-Fi network at a participating hotspot.' },
  { number: '02', title: 'Enter your number & choose a pass', text: 'Enter the M-Pesa number to charge, then choose from the package options shown in the captive portal.' },
  { number: '03', title: 'Approve on your phone', text: 'An M-Pesa STK Push appears on the phone. Enter the PIN only in that M-Pesa prompt.' },
  { number: '04', title: 'Get connected', text: 'After payment verification, the hotspot authorizes internet access for the session.' },
];

function quoteLink(topic) {
  const message = `Hello Kedu Connect, I would like a quotation for ${topic}. My town/area is: `;
  return `${whatsappBase}?text=${encodeURIComponent(message)}`;
}

export default function KeduConnectExperience() {
  return <div className={styles.experience}>
    <section className={styles.intro} aria-labelledby="connect-intro-title">
      <div className={styles.introCopy}>
        <span className={styles.eyebrow}><i /> LOCAL NETWORKS, BUILT FOR REAL PLACES</span>
        <h2 id="connect-intro-title">Satellite-powered.<br /><em>Community connected.</em></h2>
        <p>Kedu Connect brings satellite internet, wireless networking and cable connections together for communities and institutions across Taita Taveta.</p>
        <div className={styles.introActions}>
          <a className={styles.primaryButton} href="#hotspot-pricing">See hotspot prices <ArrowDown size={16} /></a>
          <a className={styles.secondaryButton} href={quoteLink('a new site installation')} target="_blank" rel="noreferrer">Plan a site installation <ArrowUpRight size={15} /></a>
        </div>
      </div>
      <div className={styles.networkCard} aria-label="Kedu Connect network diagram">
        <div className={styles.networkTop}><span><SatelliteDish size={17} /> KEDU CONNECT NETWORK</span><span className={styles.networkStatus}><i /> LOCAL ACCESS</span></div>
        <div className={styles.signalVisual}>
          <div className={`${styles.orbit} ${styles.orbitOne}`} /><div className={`${styles.orbit} ${styles.orbitTwo}`} />
          <div className={styles.satelliteNode}><SatelliteDish size={28} /><small>SATELLITE</small></div>
          <div className={styles.signalLine} />
          <div className={styles.accessNode}><Router size={24} /><small>LOCAL NETWORK</small></div>
        </div>
        <div className={styles.networkFooter}><span><span className={styles.goldDot} /> SATELLITE BACKHAUL</span><span><span className={styles.blueDot} /> WI-FI + CABLE</span></div>
      </div>
      <a className={styles.scrollCue} href="#services"><span>EXPLORE THE SERVICE</span><ArrowDown size={14} /></a>
    </section>

    <section className={styles.serviceSection} id="services" aria-labelledby="services-title">
      <div className={styles.sectionIntro}><div><span className={styles.eyebrow}><i /> ONE NETWORK, MANY CONNECTIONS</span><h2 id="services-title">From the dish<br />to the device.</h2></div><p>We plan connectivity around the place it needs to serve—from the incoming internet link to the last Wi-Fi access point or network cable.</p></div>
      <div className={styles.serviceGrid}>{services.map(({ icon: Icon, label, title, text }, index) => <article className={styles.serviceCard} key={label}><span className={styles.serviceNumber}>0{index + 1}</span><span className={styles.serviceIcon}><Icon size={20} /></span><small>{label}</small><h3>{title}</h3><p>{text}</p></article>)}</div>
      <div className={styles.audienceStrip}><span className={styles.audienceTitle}>MADE FOR</span><span>Churches</span><span>Mosques</span><span>Markets</span><span>Schools</span><span>Shops &amp; offices</span><span>Community joints</span></div>
    </section>

    <section className={styles.pricingSection} id="hotspot-pricing" aria-labelledby="pricing-title">
      <div className={styles.pricingHeading}><div><span className={styles.eyebrow}><i /> SIMPLE WI-FI PASSES</span><h2 id="pricing-title">Choose your<br /><em>time online.</em></h2></div><p>One straightforward speed across the hotspot passes. Pick the time that fits your day.</p></div>
      <div className={styles.packageGrid}>{hotspotPackages.map((item) => <article className={`${styles.packageCard} ${item.featured ? styles.packageFeatured : ''}`} key={item.name}>
        {item.featured && <span className={styles.popularTag}>THE ALL-DAY FAVOURITE</span>}
        <span className={styles.packageName}>{item.name}</span>
        <div className={styles.price}><small>KSh</small> {item.price.toLocaleString('en-KE')}</div>
        <span className={styles.validity}>{item.validity}</span>
        <div className={styles.speed}><Wifi size={15} /><strong>10 Mbps</strong><span>package speed</span></div>
        <p>{item.note}</p>
        <Link className={item.featured ? styles.packageButtonFeatured : styles.packageButton} href="/communication/connect?site=taveta">Check hotspot access <ArrowRight size={15} /></Link>
      </article>)}</div>
      <p className={styles.priceNote}><ShieldCheck size={15} /> These prices apply to hotspot access passes. Home, business and institution installations are quoted separately after a site discussion or survey.</p>
    </section>

    <section className={styles.coverageSection} aria-labelledby="coverage-title">
      <div className={styles.coverageHeader}><div><span className={styles.eyebrow}><i /> TAITA TAVETA COVERAGE</span><h2 id="coverage-title">Closer to home<br /><em>across four towns.</em></h2></div><p>Our rollout is focused on Taveta, Wundanyi, Voi and Mwatate. Hotspot reach depends on the exact site and network installation, so check availability before travelling.</p></div>
      <div className={styles.townGrid}>{serviceAreas.map((town, index) => <article className={styles.townCard} key={town}><span>0{index + 1}</span><MapPin size={17} /><h3>{town}</h3><small>TAITA TAVETA COUNTY</small></article>)}</div>
      <div className={styles.coverageCta}><div><strong>Are you planning connectivity for a venue or institution?</strong><span>Tell us where you are and what needs to be connected.</span></div><a href={quoteLink('connectivity at my venue or institution')} target="_blank" rel="noreferrer">Discuss your site <ArrowUpRight size={15} /></a></div>
    </section>

    <section className={styles.howSection} aria-labelledby="how-title">
      <div className={styles.howHeading}><span className={styles.eyebrow}><i /> THE HOTSPOT JOURNEY</span><h2 id="how-title">Tap in. Pay safely.<br /><em>Get online.</em></h2><p>At an enabled Kedu Connect hotspot, the captive portal guides customers from the local Wi-Fi network to an active pass.</p></div>
      <div className={styles.flowList}>{flow.map((step) => <article className={styles.flowStep} key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div><Check size={16} /></article>)}</div>
      <div className={styles.pinSafety}><ShieldCheck size={20} /><p><strong>Your M-Pesa PIN stays private.</strong> Kedu Connect asks for the mobile number to send a payment request. Never type your M-Pesa PIN into a website or share it with staff.</p></div>
    </section>

    <section className={styles.installSection} id="installation">
      <div><span className={styles.eyebrow}><i /> CONNECT YOUR PLACE</span><h2>One church. One school.<br /><em>A whole local network.</em></h2><p>Need satellite internet installed, Wi-Fi extended across a venue, or network points cabled through a building? Tell us the location, the kind of site and what you need connected. We’ll discuss the setup and prepare a quotation.</p><a className={styles.installButton} href={quoteLink('a satellite, wireless or wired network installation')} target="_blank" rel="noreferrer">Request an installation quote <ArrowUpRight size={16} /></a></div>
      <div className={styles.installSteps}><div><span>01</span><p>Share the location and site type</p></div><div><span>02</span><p>Discuss coverage and connection needs</p></div><div><span>03</span><p>Receive a scope and quotation</p></div><small>Installation pricing depends on the site, equipment and cabling required.</small></div>
    </section>

    <section className={styles.contactFooter}><div><span className={styles.eyebrow}><i /> KEDU CONNECT · TAITA TAVETA</span><h2>Let’s bring the<br /><em>signal closer.</em></h2><p>Call Kedu Connect to ask about a hotspot, a site survey or a network installation.</p></div><div className={styles.contactActions}><a href="tel:+254115036535"><Smartphone size={16} /> {phoneDisplay}</a><a href={quoteLink('Kedu Connect services')} target="_blank" rel="noreferrer">WhatsApp Kedu Connect <ArrowUpRight size={16} /></a></div></section>
  </div>;
}
