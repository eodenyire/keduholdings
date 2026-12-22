'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, CircleDashed, CreditCard, MapPin, ShieldCheck, Smartphone, Wifi } from 'lucide-react';
import styles from './demo-hotspot.module.css';

const networks = [
  { site: 'Taveta', town: 'Taveta Town', ssid: 'Taveta Connect' },
  { site: 'Wundanyi', town: 'Wundanyi', ssid: 'Wundanyi Connect' },
  { site: 'Voi', town: 'Voi', ssid: 'Voi Connect' },
  { site: 'Mwatate', town: 'Mwatate', ssid: 'Mwatate Connect' },
];

const offers = [
  { id: '30-minutes', name: '30-minute pass', detail: '30 minutes · 10 Mbps · demo offer', price: 10 },
  { id: 'full-day', name: 'Full-day pass', detail: '24 hours · 10 Mbps · demo offer', price: 40 },
  { id: 'monthly', name: 'Monthly pass', detail: '30 days · 10 Mbps · demo offer', price: 700 },
];

function normalizePhone(value) {
  const digits = value.replace(/\D/g, '');
  const phone = digits.startsWith('0') ? `254${digits.slice(1)}` : digits.startsWith('254') ? digits : '';
  return /^254[17]\d{8}$/.test(phone) ? phone : '';
}

export default function DemoHotspotPage() {
  const [step, setStep] = useState('network');
  const [site, setSite] = useState(networks[0]);
  const [selectedOffer, setSelectedOffer] = useState(offers[0].id);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');

  const offer = offers.find((item) => item.id === selectedOffer) || offers[0];
  const maskedPhone = normalizePhone(phone) ? `+${normalizePhone(phone).slice(0, 3)} ••• ••• ${normalizePhone(phone).slice(-3)}` : '';

  function openPortal(network) {
    setSite(network);
    setStep('portal');
  }

  function requestDemoPrompt(event) {
    event.preventDefault();
    setError('');
    if (!normalizePhone(phone)) {
      setError('Enter a valid Kenyan mobile number, for example 0712 345 678. It stays in this browser and is not sent anywhere.');
      return;
    }
    setStep('prompt');
  }

  function approveDemoPayment() {
    const fakeReference = `DEMO-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    setReference(fakeReference);
    setStep('validating');
    window.setTimeout(() => setStep('connected'), 1300);
  }

  function restart() {
    setPhone('');
    setError('');
    setReference('');
    setStep('network');
  }

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/communication/connect" className={styles.brand}><span className={styles.brandMark}>K</span><span>KEDU <b>KEDU CONNECT</b></span></Link>
      <div className={styles.headerRight}><span className={styles.demoBadge}>DEMO · NO CHARGE</span><Link href="/communication/connect">Exit demo <ArrowLeft size={14} /></Link></div>
    </header>

    <section className={styles.shell}>
      <div className={styles.panel}>
        <div className={styles.brandBlock}><span className={styles.wifiMark}><Wifi size={22} /></span><div><small>KEDU CONNECT</small><b>COMMUNITY WI-FI</b></div></div>

        <div className={styles.notice} role="note"><AlertCircle size={17} /><p><b>Simulation only.</b> No Safaricom request is sent, no money is charged, and no real Wi-Fi connection is changed. Never enter your M-PESA PIN here.</p></div>

        <div className={styles.progress} aria-label="Demo journey progress">
          {['network', 'portal', 'prompt', 'validating', 'connected'].map((name, index) => <span key={name} className={step === name ? styles.progressActive : ['prompt', 'validating', 'connected'].includes(step) && index < 2 || step === 'connected' && index < 5 ? styles.progressDone : ''}><i>{index + 1}</i>{['Wi-Fi', 'Number & pass', 'M-PESA', 'Verify', 'Online'][index]}</span>)}
        </div>

        {step === 'network' && <section className={styles.stepPanel} aria-labelledby="network-title">
          <div className={styles.eyebrow}><span /> STEP 1 · JOIN A DEMO NETWORK</div>
          <h1 id="network-title">Choose a Wi-Fi network.</h1>
          <p className={styles.lead}>This simulates what a customer sees after switching on Wi-Fi and selecting a Kedu Connect hotspot.</p>
          <div className={styles.networkList}>{networks.map((network) => <article className={styles.networkCard} key={network.ssid}>
            <span className={styles.networkIcon}><Wifi size={19} /></span><div className={styles.networkText}><b>{network.ssid}</b><small><MapPin size={12} /> {network.town}</small></div><span className={styles.simulatedTag}>DEMO</span>
            <button type="button" onClick={() => openPortal(network)}>Connect <ArrowRight size={14} /></button>
          </article>)}</div>
          <p className={styles.helper}>These demo SSIDs are shown for illustration only; they are not being broadcast by a physical router.</p>
        </section>}

        {step === 'portal' && <section className={styles.stepPanel} aria-labelledby="portal-title">
          <div className={styles.eyebrow}><span /> STEP 2 · CAPTIVE PORTAL</div>
          <div className={styles.joined}><CheckCircle2 size={15} /> Joined demo network <b>{site.ssid}</b></div>
          <h1 id="portal-title">Enter your number &amp; choose a pass.</h1>
          <p className={styles.lead}>Enter the M-PESA number to charge, then choose an example package before the simulated payment prompt.</p>
          <form className={styles.form} onSubmit={requestDemoPrompt}>
            <label htmlFor="demo-phone">M-PESA mobile number</label>
            <input id="demo-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="0712 345 678" aria-describedby="demo-phone-note" />
            <small id="demo-phone-note">Used only in this browser simulation; it is not stored or sent.</small>
            <div className={styles.offerList}>{offers.map((item) => <button type="button" key={item.id} className={`${styles.offerCard} ${selectedOffer === item.id ? styles.offerSelected : ''}`} aria-pressed={selectedOffer === item.id} onClick={() => setSelectedOffer(item.id)}>
              <span className={styles.radioMark}>{selectedOffer === item.id ? <CheckCircle2 size={17} /> : <CircleDashed size={17} />}</span><span className={styles.offerInfo}><b>{item.name}</b><small>{item.detail}</small></span><strong>KES {item.price}</strong>
            </button>)}</div>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button className={styles.primaryButton} type="submit"><CreditCard size={16} /> Request demo M-PESA prompt · KES {offer.price}</button>
          </form>
          <p className={styles.pinNotice}><ShieldCheck size={15} /> A real M-PESA PIN is never entered on the Kedu Connect website. This demo does not ask for one.</p>
        </section>}

        {step === 'prompt' && <section className={styles.stepPanel} aria-labelledby="prompt-title">
          <div className={styles.eyebrow}><span /> STEP 3 · SIMULATED M-PESA</div>
          <div className={styles.phonePrompt} role="dialog" aria-modal="true" aria-labelledby="prompt-title">
            <div className={styles.promptTop}><span className={styles.mpesaMark}>M</span><small>DEMO PAYMENT PROMPT</small></div>
            <h1 id="prompt-title">Confirm this demo payment?</h1>
            <p className={styles.lead}>A live service would send an STK prompt to your handset. This screen is only a simulation and makes no Safaricom API call.</p>
            <div className={styles.promptDetails}><span>Demo package</span><b>{offer.name} · {offer.detail}</b><span>Amount</span><b>KES {offer.price} <small>sample only</small></b><span>Prompt sent to</span><b>{maskedPhone}</b></div>
            <div className={styles.promptActions}><button className={styles.approveButton} type="button" onClick={approveDemoPayment}>Approve demo payment</button><button className={styles.cancelButton} type="button" onClick={() => setStep('portal')}>Cancel demo</button></div>
            <p className={styles.helper}>No PIN field is shown. Do not share your real M-PESA PIN with anyone.</p>
          </div>
        </section>}

        {step === 'validating' && <section className={styles.resultPanel} aria-live="polite"><span className={styles.spinner} /><div className={styles.eyebrow}><span /> STEP 4 · DEMO VALIDATION</div><h1>Checking demo payment…</h1><p>A simulated payment reference has been created. The demo is checking its mock transaction state.</p><div className={styles.referenceBox}><small>DEMO REFERENCE · NOT A SAFARICOM RECEIPT</small><b>{reference}</b></div></section>}

        {step === 'connected' && <section className={styles.resultPanel} aria-live="polite">
          <span className={styles.successMark}><CheckCircle2 size={27} /></span><div className={styles.eyebrow}><span /> STEP 5 · CONNECTED (DEMO)</div><h1>You’re connected.</h1><p>The simulated M-PESA payment was validated and the demo hotspot granted access automatically—no voucher or second login.</p>
          <div className={styles.connectionCard}><span className={styles.networkIcon}><Wifi size={20} /></span><div><small>CONNECTED TO</small><b>{site.ssid}</b><span>{offer.name} · {offer.detail}</span></div><strong>ONLINE</strong></div>
          <div className={styles.referenceBox}><small>DEMO M-PESA REFERENCE · NOT A REAL RECEIPT</small><b>{reference}</b><span>KES {offer.price} · simulated validation only</span></div>
          <div className={styles.successNote}><CheckCircle2 size={16} /> No payment was made. No data was sent to Safaricom or stored in Kedu systems.</div>
          <button className={styles.primaryButton} type="button" onClick={restart}><Smartphone size={16} /> Run the demo again</button>
        </section>}

        <footer className={styles.footer}><span>Kedu Holdings · Customer journey preview</span><Link href="/communication/connect">Back to Kedu Connect <ArrowRight size={13} /></Link></footer>
      </div>
    </section>
  </main>;
}
