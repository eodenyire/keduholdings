import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Building2, CreditCard, Gauge, MapPin, Package, Radio, Router, ShieldCheck, Users, Wifi } from 'lucide-react';
import { getServiceClient, getStaffContext } from '@/lib/kwetu-connect/server';
import AdminWorkspace from './workspace';
import LocationReadiness from './location-readiness';
import styles from '../communication.module.css';

export const dynamic = 'force-dynamic';

function SetupNeeded() {
  return <main className={styles.adminPage}><header className={styles.adminTop}><Link href="/communication" className={styles.adminBrand}><span className={styles.adminBrandMark}>K</span> KWETU COMMUNICATION</Link><div className={styles.adminTopActions}><Link href="/communication"><ArrowLeft size={13} /> Back to communications</Link></div></header><section className={styles.adminLogin}><small className={styles.eyebrow}><span /> SETUP REQUIRED</small><h1>Command centre not connected</h1><p>The Kedu Supabase project is paused and this deployment has no database credentials. I’ve kept the console closed rather than showing invented metrics or exposing staff tools without authentication.</p><div className={styles.readinessBox}><h3>What must be configured</h3><p>Resume the approved Kedu Supabase project, apply the Kwetu Connect migration, add staff accounts with scoped roles, then set the project’s Supabase environment variables in Vercel. Payment and network integrations are configured separately.</p></div><Link className={styles.cardLink} href="/communication/admin/demo">Preview the read-only staff demo <ArrowLeft size={14} /></Link><Link className={styles.cardLink} href="/communication">Return to the public Communication page <ArrowLeft size={14} /></Link></section></main>;
}

export default async function AdminPage() {
  const staff = await getStaffContext();
  if (!staff.configured) return <SetupNeeded />;
  if (!staff.user || !staff.profile) redirect('/communication/admin/login');

  let locations = [];
  let metrics = { customers: null, activeSubscriptions: null, packages: null, monthlyCollectionsKes: null };
  let setupError = '';
  try {
    const db = getServiceClient();
    let locationQuery = db.from('kwetu_locations').select('id, slug, name, town, ssid, status').order('name').limit(30);
    let subscriptionQuery = db.from('kwetu_subscriptions').select('id', { count: 'exact', head: true }).eq('status', 'active');
    let packageQuery = db.from('kwetu_packages').select('id', { count: 'exact', head: true });
    let paymentsQuery = db.from('kwetu_payments').select('amount_kes, status').gte('payment_verified_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()).limit(5000);
    if (staff.profile.role === 'site_manager' && staff.profile.location_id) {
      locationQuery = locationQuery.eq('id', staff.profile.location_id);
      subscriptionQuery = subscriptionQuery.eq('location_id', staff.profile.location_id);
      packageQuery = packageQuery.eq('location_id', staff.profile.location_id);
      paymentsQuery = paymentsQuery.eq('location_id', staff.profile.location_id);
    }
    const [locationResult, subscriptionResult, packageResult, paymentResult] = await Promise.all([locationQuery, subscriptionQuery, packageQuery, paymentsQuery]);
    if (locationResult.error || subscriptionResult.error || packageResult.error || paymentResult.error) throw new Error('Database query failed');
    locations = locationResult.data || [];
    metrics.activeSubscriptions = subscriptionResult.count || 0;
    metrics.packages = packageResult.count || 0;
    metrics.monthlyCollectionsKes = (paymentResult.data || []).filter((row) => ['active', 'paid_awaiting_network'].includes(row.status)).reduce((sum, row) => sum + Number(row.amount_kes || 0), 0);
  } catch {
    setupError = 'Database tables are not installed or this staff account is not authorized to read the operations data.';
  }

  return <main className={styles.adminPage}>
    <header className={styles.adminTop}><Link href="/communication" className={styles.adminBrand}><span className={styles.adminBrandMark}>K</span> KWETU COMMUNICATION</Link><div className={styles.adminTopActions}><span>{staff.profile.display_name || staff.user.email} · {staff.profile.role.replaceAll('_', ' ')}</span><Link href="/communication"><ArrowLeft size={13} /> Communications page</Link></div></header>
    <div className={styles.adminBody}>
      <aside className={styles.adminSidebar}><p className={styles.sidebarLabel}>OPERATIONS</p><a className={`${styles.sidebarLink} ${styles.sidebarLinkActive}`} href="#overview"><Gauge size={15} /> Command centre</a><a className={styles.sidebarLink} href="#locations"><MapPin size={15} /> Network locations</a><a className={styles.sidebarLink} href="#packages"><Package size={15} /> Packages</a><a className={styles.sidebarLink} href="#systems"><Router size={15} /> Systems & readiness</a><p className={styles.sidebarLabel}>CUSTOMER</p><a className={styles.sidebarLink} href="/communication/portal?site=chala"><Wifi size={15} /> Customer portal</a></aside>
      <div className={styles.adminMain} id="overview">
        <div className={styles.adminHeading}><div><small>KWETU CONNECT · MULTI-LOCATION OPERATIONS</small><h1>Network command centre</h1><p>Good day, {staff.profile.display_name || 'team member'}. Overview for your authorized location scope.</p></div><span className={styles.adminDate}>{new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(new Date())}</span></div>
        {setupError && <div className={styles.adminNotice}>{setupError}</div>}
        <div className={styles.statGrid}>
          <article className={styles.statCard}><small>NETWORK LOCATIONS</small><b>{locations.length}</b><span>{locations.filter((item) => item.status === 'live').length} live · {locations.filter((item) => item.status !== 'live').length} preparing</span></article>
          <article className={styles.statCard}><small>ACTIVE SUBSCRIPTIONS</small><b>{metrics.activeSubscriptions ?? '—'}</b><span>From the live subscription records</span></article>
          <article className={styles.statCard}><small>MONTH-TO-DATE COLLECTIONS</small><b>{metrics.monthlyCollectionsKes === null ? '—' : `KES ${metrics.monthlyCollectionsKes.toLocaleString('en-KE')}`}</b><span>Verified M-PESA transactions only</span></article>
          <article className={styles.statCard}><small>PACKAGE CATALOGUE</small><b>{metrics.packages ?? '—'}</b><span>Packages remain drafts until activated</span></article>
        </div>
        <div className={styles.adminSection} id="locations"><div className={styles.adminSectionHead}><div><h2>Network locations</h2><p>One central view with independent local sites.</p></div><Building2 size={18} color="#9a7740" /></div>
          <div style={{ overflowX: 'auto' }}><table className={styles.siteTable}><thead><tr><th>LOCATION</th><th>PUBLIC SSID</th><th>SERVICE STATUS</th><th>DEPLOYMENT</th></tr></thead><tbody>{locations.map((site) => <tr key={site.id}><td>{site.name}<br /><small>{site.town}</small></td><td>{site.ssid}</td><td>{site.status === 'live' ? 'Live' : 'Not selling'}</td><td><span className={styles.stateChip}><i /> {site.status.replaceAll('_', ' ')}</span></td></tr>)}</tbody></table></div>
        </div>
        <AdminWorkspace locations={locations} canManage={['group_admin', 'communication_manager', 'site_manager'].includes(staff.profile.role)} />
        <LocationReadiness locations={locations} canGoLive={['group_admin', 'communication_manager'].includes(staff.profile.role)} />
        <div className={styles.adminGrid} id="systems">
          <section className={styles.adminSection}><div className={styles.adminSectionHead}><div><h2>Management modules</h2><p>Connected system modules for the Communications Division.</p></div></div><div className={styles.moduleList}>
            <div className={styles.moduleCard}><span className={styles.moduleIcon}><Users size={15} /></span><div><b>Customers & support</b><small>Subscriber records, history and support workflow.</small></div></div>
            <div className={styles.moduleCard}><span className={styles.moduleIcon}><CreditCard size={15} /></span><div><b>Billing & M-PESA</b><small>Package sales, verified callbacks and reconciliation.</small></div></div>
            <div className={styles.moduleCard}><span className={styles.moduleIcon}><Router size={15} /></span><div><b>Network operations</b><small>Router, access point and availability monitoring.</small></div></div>
            <div className={styles.moduleCard}><span className={styles.moduleIcon}><Radio size={15} /></span><div><b>Fixed broadband</b><small>Home and office installations, CPE and service plans.</small></div></div>
          </div></section>
          <section className={styles.adminSection}><div className={styles.adminSectionHead}><div><h2>Go-live readiness</h2><p>Payments remain blocked until all controls are ready.</p></div></div><div className={styles.readinessBox}><h3>Before accepting customer payments</h3><p>Confirm service approval, written upstream resale rights, a tested network gateway, Safaricom callback verification, and a successful end-to-end pilot transaction.</p><ul className={styles.readinessList}><li><ShieldCheck size={13} /> Role-scoped staff authentication</li><li><Wifi size={13} /> Location must be explicitly marked live</li><li><CreditCard size={13} /> M-PESA callback and independent status query</li><li><Router size={13} /> Network provisioner confirms activation</li></ul></div></section>
        </div>
      </div>
    </div>
  </main>;
}
