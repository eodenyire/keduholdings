'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Building2, CircleUserRound, Handshake, ShieldCheck, Truck } from 'lucide-react';
import { DEMO_ACCOUNTS } from '../../../lib/kedu-os/demo-users';

const icons = { owner: Building2, admin: ShieldCheck, staff: BriefcaseBusiness, supplier: Truck, customer: CircleUserRound, partner: Handshake };

export default function KeduOsLoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function enterDemo(account) {
    setBusy(account.id);
    setError('');
    try {
      const response = await fetch('/api/os/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: account.id, passcode: account.passcode }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not open the demo portal.');
      router.replace(`/os/${result.portal}`);
      router.refresh();
    } catch (error) {
      setError(error.message || 'Could not open the demo portal. Please try again.');
    } finally {
      setBusy('');
    }
  }

  return <main className="os-login-page">
    <header className="os-public-header"><Link className="os-brand" href="/os"><span className="os-brand-mark">K</span><span>KEDU<span>HOLDINGS</span></span></Link><Link className="os-back-link" href="/">Back to public website</Link></header>
    <section className="os-login-wrap">
      <div className="os-login-intro"><Link className="os-back-inline" href="/os"><ArrowLeft size={15} /> Kedu OS overview</Link><p className="os-eyebrow">ROLE-BASED PORTALS</p><h1>Choose a demo<br /><em>account to continue.</em></h1><p>These preview identities open separate portals with fictional records. No real employee, supplier or customer information is used.</p><div className="os-warning"><ShieldCheck size={18} /><span><strong>Demo access only</strong><br />Do not enter a real Kedu password or confidential business information. Actions stay in this browser’s demo sandbox.</span></div></div>
      <div className="os-login-cards">{DEMO_ACCOUNTS.map((account) => { const Icon = icons[account.id]; return <article className="os-login-card" key={account.id}>
        <div className="os-login-card-head"><span className="os-login-icon"><Icon size={19} /></span><span className="os-demo-tag">DEMO</span></div>
        <div className="os-login-title"><h2>{account.title}</h2><p>{account.description}</p></div>
        <div className="os-demo-credential"><small>DEMO IDENTITY</small><code>{account.email}</code></div>
        <button className="os-button os-button-navy os-login-submit" type="button" disabled={Boolean(busy)} onClick={() => enterDemo(account)}>{busy === account.id ? 'Opening portal…' : `Enter as ${account.title}`} <ArrowRight size={15} /></button>
      </article>; })}</div>
      {error && <p className="os-login-error" role="alert">{error}</p>}
      <p className="os-login-footnote">Demo accounts use published preview access and are not staff credentials. Real staff sign-in, invitations, MFA and stored records will be activated only after a dedicated identity and database environment is configured.</p>
    </section>
  </main>;
}
