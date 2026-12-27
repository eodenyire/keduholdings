import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, Building2, CircleUserRound, Handshake, ShieldCheck, Store, Truck } from 'lucide-react';

const portals = [
  { title: 'Group owner', text: 'Group-wide overview, decisions and approvals.', icon: Building2 },
  { title: 'Administrator', text: 'Access administration and operational system health.', icon: ShieldCheck },
  { title: 'Staff member', text: 'Daily work, assigned tasks, stock and till activity.', icon: BriefcaseBusiness },
  { title: 'Supplier', text: 'Purchase orders, acknowledgements and deliveries.', icon: Truck },
  { title: 'Customer', text: 'Orders, receipts and help from Kedu businesses.', icon: CircleUserRound },
  { title: 'Business partner', text: 'Shared milestones and assigned collaboration.', icon: Handshake },
];

export default function KeduOsLandingPage() {
  return <main className="os-public">
    <header className="os-public-header">
      <Link className="os-brand" href="/" aria-label="Return to Kedu Holdings"><span className="os-brand-mark">K</span><span>KEDU<span>HOLDINGS</span></span></Link>
      <div className="os-header-actions"><Link className="os-back-link" href="/">Public website</Link><Link className="os-button os-button-gold" href="/OS/identity">Sign in to your portal <ArrowRight size={16} /></Link></div>
    </header>
    <section className="os-landing-hero">
      <div className="os-hero-kicker"><span /> ONE GROUP. ONE DIGITAL OPERATING SYSTEM.</div>
      <div className="os-hero-grid">
        <div><p className="os-eyebrow">KEDU HOLDINGS · TAVETA, KENYA</p><h1>One platform.<br /><em>Different ways to work.</em></h1><p className="os-hero-copy">Kedu OS brings group operations together while giving staff, administrators, customers, suppliers and partners a portal shaped for their role.</p><div className="os-hero-actions"><Link className="os-button os-button-gold" href="/OS/identity">Sign in to Kedu Identity <ArrowRight size={16} /></Link><Link className="os-button os-button-outline" href="/">Return to Kedu Holdings</Link></div></div>
        <aside className="os-hero-card"><span className="os-card-overline">CURRENT RELEASE</span><strong>Interactive demo</strong><p>Try six role-specific views using fictional accounts and sample records.</p><div className="os-demo-status"><i /> DEMO SANDBOX · NO LIVE BUSINESS DATA</div></aside>
      </div>
      <div className="os-hero-foot"><span>IDENTITY</span><span>OPERATIONS</span><span>COMMERCE</span><span>PARTNERSHIPS</span></div>
    </section>
    <section className="os-portal-section">
      <div className="os-section-heading"><div><p className="os-eyebrow">PORTALS THAT FIT THE ROLE</p><h2>A shared platform,<br /><em>carefully scoped access.</em></h2></div><p>Each portal shows only the work that role needs. This demo uses sample data and browser-local changes; real accounts and company records are not connected yet.</p></div>
      <div className="os-portal-grid">{portals.map(({ title, text, icon: Icon }, index) => <article className="os-portal-card" key={title}><span className="os-portal-index">0{index + 1}</span><Icon size={21} /><h3>{title}</h3><p>{text}</p></article>)}</div>
      <div className="os-landing-cta"><div><strong>Already have a Kedu account?</strong><span>Tenants and staff: sign in once with Kedu Identity, then open your tenant or staff portal.</span></div><Link className="os-button os-button-navy" href="/OS/identity">Sign in to Kedu Identity <ArrowRight size={16} /></Link></div>
      <div className="os-landing-cta"><div><strong>Explore the demo</strong><span>Preview the role portals with fictional demo accounts and sample records.</span></div><Link className="os-button os-button-outline" href="/os/login">Choose a demo account <ArrowRight size={16} /></Link></div>
    </section>
    <footer className="os-public-footer"><span>© {new Date().getFullYear()} Kedu Holdings Limited</span><span>Chala Town · Taveta · Taita Taveta, Kenya</span><Link href="/">keduholdings.vercel.app</Link></footer>
  </main>;
}
