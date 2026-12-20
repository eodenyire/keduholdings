'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, CheckCircle2, CircleDashed, CreditCard, Gauge, MapPin, Package, Radio, Router, ShieldCheck, Users, Wifi } from 'lucide-react';
import styles from '../../communication.module.css';
import demoStyles from './demo.module.css';

const locations = [
  { slug: 'chala', name: 'Chala', town: 'Chala, Taveta', ssid: 'Chala Connect', status: 'planned' },
  { slug: 'taveta', name: 'Taveta', town: 'Taveta Town', ssid: 'Taveta Connect', status: 'planned' },
  { slug: 'wundanyi', name: 'Wundanyi', town: 'Wundanyi', ssid: 'Wundanyi Connect', status: 'planned' },
  { slug: 'voi', name: 'Voi', town: 'Voi', ssid: 'Voi Connect', status: 'planned' },
  { slug: 'mwatate', name: 'Mwatate', town: 'Mwatate', ssid: 'Mwatate Connect', status: 'planned' },
];

const packages = [
  { name: 'Community Hour Pass', location: 'Chala', service: 'Public hotspot', price: 'KES 20', status: 'Sample draft' },
  { name: 'Community Day Pass', location: 'Chala', service: 'Public hotspot', price: 'KES 50', status: 'Sample draft' },
  { name: 'Home Start · 10 Mbps', location: 'Taveta', service: 'Home broadband', price: 'KES 1,500 / month', status: 'Sample draft' },
  { name: 'Office Connect · 20 Mbps', location: 'Voi', service: 'Office broadband', price: 'KES 4,500 / month', status: 'Sample draft' },
];

const demoPayments = [
  { reference: 'DEMO-PAY-001', customer: 'Demo customer 014', site: 'Chala', amount: 'KES 50', status: 'Paid · awaiting activation' },
  { reference: 'DEMO-PAY-002', customer: 'Demo customer 027', site: 'Chala', amount: 'KES 20', status: 'M-PESA prompt pending' },
  { reference: 'DEMO-PAY-003', customer: 'Demo customer 041', site: 'Taveta', amount: 'KES 50', status: 'Staff review' },
];

export default function AdminDemoPage() {
  const [role, setRole] = useState('group_admin');
  const isSiteManager = role === 'site_manager';
  const scopedLocations = isSiteManager ? locations.filter((site) => site.slug === 'chala') : locations;
  const scopedPackages = packages.filter((item) => scopedLocations.some((site) => site.name === item.location));
  const scopedPayments = demoPayments.filter((item) => scopedLocations.some((site) => site.name === item.site));

  return <main className={styles.adminPage}>
    <header className={styles.adminTop}>
      <Link href="/communication" className={styles.adminBrand}><span className={styles.adminBrandMark}>K</span> KWETU COMMUNICATION</Link>
      <div className={styles.adminTopActions}><span className={demoStyles.headerBadge}>DEMO · READ-ONLY</span><Link href="/communication/admin/login"><ShieldCheck size={13} /> Real staff login</Link><Link href="/communication/connect"><ArrowLeft size={13} /> Connect home</Link></div>
    </header>
    <div className={styles.adminBody}>
      <aside className={styles.adminSidebar}>
        <p className={styles.sidebarLabel}>DEMO CONSOLE</p>
        <a className={`${styles.sidebarLink} ${styles.sidebarLinkActive}`} href="#overview"><Gauge size={15} /> Command centre</a>
        <a className={styles.sidebarLink} href="#locations"><MapPin size={15} /> Network locations</a>
        <a className={styles.sidebarLink} href="#packages"><Package size={15} /> Package drafts</a>
        <a className={styles.sidebarLink} href="#payments"><CreditCard size={15} /> Payment examples</a>
        <a className={styles.sidebarLink} href="#readiness"><Router size={15} /> Readiness</a>
        <p className={styles.sidebarLabel}>CUSTOMER FLOW</p>
        <a className={styles.sidebarLink} href="/communication/portal?site=chala"><Wifi size={15} /> Customer portal</a>
      </aside>

      <div className={styles.adminMain} id="overview">
        <section className={demoStyles.demoBanner} aria-label="Read-only demo notice">
          <span className={demoStyles.bannerIcon}><BadgeCheck size={19} /></span>
          <div><b>Safe preview · synthetic sample records only</b><p>This public demo is not connected to staff accounts, customer data, M-PESA, or routers. It has no save, activation, or payment controls.</p></div>
        </section>

        <div className={styles.adminHeading}>
          <div><small>KWETU CONNECT · STAFF EXPERIENCE PREVIEW</small><h1>Network command centre</h1><p>{isSiteManager ? 'Site Manager view · Chala only' : 'Group Admin view · all five planned sites'}</p></div>
          <span className={demoStyles.demoStamp}>DEMO DATA</span>
        </div>

        <section className={demoStyles.rolePanel} aria-label="Choose a demo staff role">
          <div><b>Explore a role</b><p>Switch roles to see how location scope changes the console.</p></div>
          <div className={demoStyles.roleButtons}>
            <button type="button" aria-pressed={!isSiteManager} className={!isSiteManager ? demoStyles.roleActive : ''} onClick={() => setRole('group_admin')}>Group Admin <small>All sites</small></button>
            <button type="button" aria-pressed={isSiteManager} className={isSiteManager ? demoStyles.roleActive : ''} onClick={() => setRole('site_manager')}>Site Manager <small>Chala only</small></button>
          </div>
        </section>

        <div className={styles.statGrid}>
          <article className={styles.statCard}><small>SITES IN THIS VIEW</small><b>{scopedLocations.length}</b><span>{scopedLocations.filter((site) => site.status === 'live').length} live · sample environment</span></article>
          <article className={styles.statCard}><small>DEMO SUBSCRIBERS</small><b>{isSiteManager ? '38' : '164'}</b><span>Fictional sample count</span></article>
          <article className={styles.statCard}><small>DEMO COLLECTIONS · MTD</small><b>{isSiteManager ? 'KES 19,750' : 'KES 87,450'}</b><span>Illustrative only · not real revenue</span></article>
          <article className={styles.statCard}><small>SAMPLE PACKAGE DRAFTS</small><b>{scopedPackages.length}</b><span>Prices are not approved or for sale</span></article>
        </div>

        <section className={styles.adminSection} id="locations">
          <div className={styles.adminSectionHead}><div><h2>Network locations</h2><p>Central overview with separate local site readiness.</p></div><Building2 size={18} color="#9a7740" /></div>
          <div className={demoStyles.tableWrap}><table className={styles.siteTable}><thead><tr><th>LOCATION</th><th>PUBLIC SSID</th><th>SERVICE STATE</th><th>DEMO READINESS</th></tr></thead><tbody>
            {scopedLocations.map((site) => <tr key={site.slug}><td>{site.name}<br /><small>{site.town}</small></td><td>{site.ssid}</td><td>Planned · not selling</td><td><span className={demoStyles.statusPill}><CircleDashed size={12} /> Setup required</span></td></tr>)}
          </tbody></table></div>
        </section>

        <section className={styles.adminSection} id="packages">
          <div className={styles.adminSectionHead}><div><h2>Package catalogue preview</h2><p>Draft offers are scoped to a service location; approval gates protect the live catalogue.</p></div><Package size={18} color="#9a7740" /></div>
          <div className={demoStyles.tableWrap}><table className={styles.packageTable}><thead><tr><th>PACKAGE</th><th>LOCATION</th><th>SERVICE</th><th>ILLUSTRATIVE PRICE</th><th>STATE</th></tr></thead><tbody>
            {scopedPackages.map((item) => <tr key={item.name}><td>{item.name}</td><td>{item.location}</td><td>{item.service}</td><td>{item.price}</td><td><span className={demoStyles.statusPill}>{item.status}</span></td></tr>)}
          </tbody></table></div>
          <p className={demoStyles.disclaimer}>All package names and prices above are fabricated examples for this preview. They are not approved Kedu tariffs.</p>
        </section>

        <section className={styles.adminSection} id="payments">
          <div className={styles.adminSectionHead}><div><h2>Payment lifecycle examples</h2><p>Illustrates the distinction between an STK request, verified payment and network activation.</p></div><CreditCard size={18} color="#9a7740" /></div>
          <div className={demoStyles.tableWrap}><table className={styles.packageTable}><thead><tr><th>REFERENCE</th><th>DEMO CUSTOMER</th><th>SITE</th><th>AMOUNT</th><th>EXAMPLE STATE</th></tr></thead><tbody>
            {scopedPayments.map((payment) => <tr key={payment.reference}><td>{payment.reference}</td><td>{payment.customer}</td><td>{payment.site}</td><td>{payment.amount}</td><td><span className={demoStyles.statusPill}>{payment.status}</span></td></tr>)}
          </tbody></table></div>
          <div className={demoStyles.flowRow}><span><i>01</i> STK requested</span><ArrowRight size={15} /><span><i>02</i> Safaricom verified</span><ArrowRight size={15} /><span><i>03</i> Network confirms</span><ArrowRight size={15} /><b>Access active</b></div>
        </section>

        <section className={styles.adminSection} id="readiness">
          <div className={styles.adminSectionHead}><div><h2>Live-service readiness</h2><p>These are real launch gates, not demo states.</p></div><ShieldCheck size={18} color="#9a7740" /></div>
          <div className={demoStyles.readinessGrid}>
            <div><CircleDashed size={16} /><span><b>Supabase database</b><small>Inactive · migrations not applied</small></span></div>
            <div><CircleDashed size={16} /><span><b>Daraja M-PESA</b><small>Credentials not configured</small></span></div>
            <div><CircleDashed size={16} /><span><b>Router / RADIUS bridge</b><small>Provisioning endpoint not configured</small></span></div>
            <div><CheckCircle2 size={16} /><span><b>Sales safety gate</b><small>Live checkout remains disabled</small></span></div>
          </div>
          <div className={demoStyles.demoFooter}><Radio size={15} /><span>Only the role selector is interactive. All tables and metrics are fixed fictional examples; nothing on this page writes to Kedu systems.</span></div>
        </section>

        <div className={demoStyles.backLinks}><Link href="/communication/admin/login">Go to real staff sign-in <ArrowRight size={14} /></Link><Link href="/communication/connect">Return to Kwetu Connect <ArrowRight size={14} /></Link></div>
        <p className={demoStyles.roleFootnote}><Users size={13} /> Demo roles do not authenticate and must never be used for live staff work.</p>
      </div>
    </div>
  </main>;
}
