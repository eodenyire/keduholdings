'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight, ArrowUpRight, BadgeCheck, CheckCircle2, FileCheck2, FileText,
  LockKeyhole, LogOut, MapPin, Printer, ScanLine, ShieldCheck, UploadCloud, WalletCards, X,
} from 'lucide-react';
import styles from './KeduCyber.module.css';

const DEMO_ACCOUNT = {
  id: 'customer',
  email: 'customer@kedu.demo',
  passcode: 'Kedu-Customer-Demo-2026',
};

const TOWNS = ['Taveta', 'Mwatate', 'Wundanyi', 'Voi'];
const MAX_FILE_COUNT = 5;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png']);

const SERVICE_GROUPS = [
  {
    title: 'Print, copy & scan',
    description: 'Everyday document output, digital copies and preparation for sharing.',
    icon: Printer,
    services: ['A4 and A3 black-and-white or colour output', 'Photocopying and document scanning to PDF', 'Photo and certificate print preparation'],
    tag: 'Core services',
  },
  {
    title: 'Document help',
    description: 'A more polished starting point for work, school and applications.',
    icon: FileText,
    services: ['Typing, formatting and document cleanup', 'CV and cover-letter layout', 'PDF merge, split and compression'],
    tag: 'Create & prepare',
  },
  {
    title: 'Finishing',
    description: 'Neat finishing options for documents you want to keep or present.',
    icon: ScanLine,
    services: ['ID and A4 lamination', 'Spiral binding and simple report finishing', 'Scan, organise and return digital files'],
    tag: 'Print finishing',
  },
  {
    title: 'Business & creative',
    description: 'Visual materials for local organisations, events and small businesses.',
    icon: BadgeCheck,
    services: ['Flyers, posters and business-card layouts', 'Invitations, programmes and certificates', 'Menus, profiles and simple branded stationery'],
    tag: 'Design support',
  },
];

const PRICE_GROUPS = [
  {
    title: 'Print & copy',
    note: 'Per A4 page unless stated',
    rows: [
      ['Black-and-white print', 'per page', 20],
      ['Colour print', 'per page', 50],
      ['Photocopy', 'per page', 10],
      ['Scan to PDF', 'per page', 30],
    ],
  },
  {
    title: 'Document preparation',
    note: 'Typesetting and content work',
    rows: [
      ['Typing & formatting', 'per page', 80],
      ['Application letter typing', 'per document', 150],
      ['CV + cover letter layout', 'per set', 350],
      ['PDF merge / split / compress', 'per task', 100],
    ],
  },
  {
    title: 'Finishing & design',
    note: 'Final quote depends on specification',
    rows: [
      ['Passport-photo print set', 'per set', 100],
      ['ID lamination', 'per item', 100],
      ['A4 lamination', 'per sheet', 150],
      ['Spiral binding', 'from', 200],
      ['Poster / flyer layout', 'from', 800],
      ['Business-card layout', 'from', 500],
    ],
  },
];

const SPECIALIST_SERVICES = [
  'Large-format banners and roll-ups',
  'Booklets, manuals and short-run publications',
  'Sticker, label and photo-print projects',
];

const SAMPLE_WORKS = [
  { number: '01', title: 'CV & application set', category: 'DOCUMENT DESIGN', style: 'cv', note: 'Clear hierarchy, readable sections and a consistent page grid.' },
  { number: '02', title: 'Community market poster', category: 'EVENT PRINT', style: 'poster', note: 'A high-contrast poster concept built for quick reading.' },
  { number: '03', title: 'Small business card', category: 'BRAND COLLATERAL', style: 'card', note: 'A tidy two-sided identity sample with practical contact space.' },
  { number: '04', title: 'A5 event programme', category: 'BOOKLET LAYOUT', style: 'booklet', note: 'A compact editorial layout with clear headings and page rhythm.' },
  { number: '05', title: 'Invitation & RSVP', category: 'EVENT STATIONERY', style: 'invite', note: 'A restrained invitation concept with a strong date hierarchy.' },
  { number: '06', title: 'Clean scan & PDF', category: 'DOCUMENT FINISH', style: 'scan', note: 'A sample before/after showing a straightened, legible page.' },
];

function kes(amount) {
  return `KES ${Number(amount || 0).toLocaleString('en-KE')}`;
}

function WorkArtwork({ variant }) {
  if (variant === 'cv') {
    return <div className={`${styles.artwork} ${styles.artCv}`} aria-label="Fictional CV and cover-letter layout sample">
      <div className={styles.cvRail}><span>PROFILE</span><i /><i /><i /><span>SKILLS</span><i /><i /><i /></div>
      <div className={styles.cvPage}><b>YOUR NAME</b><small>ROLE · TAVETA</small><hr /><span>PROFESSIONAL SUMMARY</span><i /><i /><i /><span>EXPERIENCE</span><i /><i /><i /><span>EDUCATION</span><i /><i /></div>
    </div>;
  }
  if (variant === 'poster') {
    return <div className={`${styles.artwork} ${styles.artPoster}`} aria-label="Fictional community market poster sample">
      <span className={styles.posterKicker}>A DAY FOR LOCAL MAKERS</span><b>COMMUNITY<br />MARKET DAY</b><span className={styles.posterDate}>VOI · SATURDAY · 9 AM</span><i className={styles.posterSun} /><i className={styles.posterHill} />
    </div>;
  }
  if (variant === 'card') {
    return <div className={`${styles.artwork} ${styles.artCard}`} aria-label="Fictional small-business card sample">
      <div><b>FIELD &amp; FORM</b><small>GROW · MAKE · SHARE</small></div><span className={styles.cardLines}><i /><i /><i /></span><strong>LOCAL GOODS STUDIO</strong>
    </div>;
  }
  if (variant === 'booklet') {
    return <div className={`${styles.artwork} ${styles.artBooklet}`} aria-label="Fictional event booklet sample">
      <div className={styles.bookCover}><small>COMMUNITY NOTES · 2026</small><b>People<br />&amp; Place</b><span>EVENT PROGRAMME</span><i /></div><div className={styles.bookPages}><i /><i /><i /><i /></div>
    </div>;
  }
  if (variant === 'invite') {
    return <div className={`${styles.artwork} ${styles.artInvite}`} aria-label="Fictional event invitation sample">
      <small>YOU ARE WELCOME</small><b>Gather<br />Together</b><span>AN AFTERNOON CELEBRATION</span><hr /><span>14 JUNE · 2:00 PM</span><span>RSVP BY 01 JUNE</span>
    </div>;
  }
  return <div className={`${styles.artwork} ${styles.artScan}`} aria-label="Fictional cleaned and straightened document scan sample">
    <span className={styles.scanLabel}>CLEAN PDF</span><div className={styles.scanPage}><b>APPLICATION FORM</b><i /><i /><i /><i /><span /><i /><i /><i /></div><span className={styles.scanCheck}><CheckCircle2 size={16} /> STRAIGHTENED · READABLE</span>
  </div>;
}

export default function KeduCyber() {
  const [customer, setCustomer] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [email, setEmail] = useState(DEMO_ACCOUNT.email);
  const [passcode, setPasscode] = useState(DEMO_ACCOUNT.passcode);
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState([]);
  const [town, setTown] = useState(TOWNS[0]);
  const [pages, setPages] = useState('1');
  const [copies, setCopies] = useState('1');
  const [printMode, setPrintMode] = useState('bw');
  const [finishing, setFinishing] = useState('none');
  const [estimateReady, setEstimateReady] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/os/demo-session', { cache: 'no-store' })
      .then((response) => response.json())
      .then((result) => {
        if (active && result.authenticated && result.account?.role === 'customer') setCustomer(result.account);
      })
      .catch(() => {})
      .finally(() => { if (active) setAuthChecked(true); });
    return () => { active = false; };
  }, []);

  const pageCount = Math.max(1, Math.min(2000, Math.floor(Number(pages) || 1)));
  const copyCount = Math.max(1, Math.min(200, Math.floor(Number(copies) || 1)));
  const unitRate = printMode === 'colour' ? 50 : 20;
  const finishingRate = finishing === 'lamination' ? 150 : finishing === 'binding' ? 200 : 0;
  const estimate = useMemo(() => (pageCount * copyCount * unitRate) + finishingRate, [pageCount, copyCount, unitRate, finishingRate]);

  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (email.trim().toLowerCase() !== DEMO_ACCOUNT.email) throw new Error(`Use the public demo account ${DEMO_ACCOUNT.email}.`);
      const response = await fetch('/api/os/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: DEMO_ACCOUNT.id, passcode }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.portal !== 'customer') throw new Error(result.error || 'Demo sign-in failed. Check the supplied customer demo passcode.');
      const sessionResponse = await fetch('/api/os/demo-session', { cache: 'no-store' });
      const session = await sessionResponse.json();
      if (!session.authenticated || session.account?.role !== 'customer') throw new Error('The customer demo session could not be verified.');
      setCustomer(session.account);
      setAuthChecked(true);
      setNotice('Signed in to the sample customer portal. Files selected here remain in this browser only.');
    } catch (loginError) {
      setError(loginError.message || 'Demo sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await fetch('/api/os/demo-logout', { method: 'POST' }).catch(() => {});
    setCustomer(null);
    setFiles([]);
    setEstimateReady(false);
    setReceipt(null);
    setNotice('Signed out. Your selected files were cleared from this page.');
  }

  function addFiles(event) {
    const incoming = Array.from(event.target.files || []);
    event.target.value = '';
    setError('');
    setNotice('');
    if (!customer) {
      setError('Sign in before selecting print files.');
      return;
    }
    const accepted = [];
    const issues = [];
    for (const file of incoming) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(extension)) {
        issues.push(`${file.name}: use PDF, DOC, DOCX, JPG or PNG.`);
      } else if (file.size > MAX_FILE_BYTES) {
        issues.push(`${file.name}: files must be 15 MB or smaller.`);
      } else {
        accepted.push({ id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`, file });
      }
    }
    const slots = Math.max(0, MAX_FILE_COUNT - files.length);
    const allowed = accepted.slice(0, slots);
    if (accepted.length > slots) issues.push(`You can select up to ${MAX_FILE_COUNT} files for this demo.`);
    if (allowed.length) {
      setFiles((current) => [...current, ...allowed]);
      setEstimateReady(false);
      setReceipt(null);
      setNotice(`${allowed.length} file${allowed.length === 1 ? '' : 's'} selected in this browser only. No document was uploaded.`);
    }
    if (issues.length) setError(issues.join(' '));
  }

  function removeFile(id) {
    setFiles((current) => current.filter((item) => item.id !== id));
    setEstimateReady(false);
    setReceipt(null);
  }

  function reviewEstimate(event) {
    event.preventDefault();
    if (!customer) {
      setError('Sign in before preparing a print estimate.');
      return;
    }
    if (!files.length) {
      setError('Select at least one sample document first.');
      return;
    }
    setEstimateReady(true);
    setReceipt(null);
    setError('');
    setNotice('Review the illustrative estimate before trying the simulated payment.');
  }

  function simulatePayment() {
    if (!customer || !files.length || !estimateReady) return;
    const reference = `KC-DEMO-${Date.now().toString(36).slice(-6).toUpperCase()}`;
    setReceipt({ reference, town, fileCount: files.length, total: estimate, createdAt: new Date().toLocaleString('en-KE') });
    setFiles([]);
    setEstimateReady(false);
    setError('');
    setNotice('Demo complete: no print job was sent, no real M-PESA prompt was initiated and no money was charged.');
  }

  return <section className={styles.section} id="cyber-services" aria-labelledby="cyber-services-title">
    <div className={styles.wrap}>
      <div className={styles.statusBanner} role="note">
        <ShieldCheck size={20} aria-hidden="true" />
        <div><strong>Illustrative Cyber prototype · not a live service commitment</strong><span>All listed rates, service examples and artwork are demo content. Confirm actual Kedu services, prices, opening hours and collection arrangements before relying on them.</span></div>
      </div>

      <div className={styles.featureGrid}>
        <div className={styles.featureCopy}>
          <p className={styles.eyebrow}>KEDU CYBER · SERVICE PREVIEW</p>
          <h2 id="cyber-services-title">Everyday cyber help.<br /><em>More ways to get it done.</em></h2>
          <p className={styles.featureLead}>A customer-focused print and digital-service concept for people, students and businesses across Taita Taveta—built around clear prices, careful document handling and work that looks ready to share.</p>
          <div className={styles.townPanel}>
            <div className={styles.townHeading}><MapPin size={17} /><strong>Target towns for the concept</strong></div>
            <div className={styles.townList}>{TOWNS.map((townName) => <span key={townName}>{townName}</span>)}</div>
            <small>Planning focus only. No branch, staffed counter or pickup point in these towns is confirmed by this demo.</small>
          </div>
          <a className={styles.inlineLink} href="#cyber-price-list">View sample prices <ArrowRight size={16} /></a>
        </div>
        <div className={styles.featureImage}>
          <Image src="/images/kedu-cyber-printing-stock.jpg" alt="Illustrative stock photo of a worker using an office printer; not a Kedu premises or staff photo" fill sizes="(max-width: 760px) 100vw, 48vw" priority />
          <span className={styles.imageNote}>ILLUSTRATIVE STOCK PHOTO · NOT A KEDU LOCATION</span>
          <div className={styles.imageCaption}><span>PRINT · PREPARE · FINISH</span><strong>A clearer path from file to finished page.</strong></div>
        </div>
      </div>

      <div className={styles.servicesHead}>
        <div><p className={styles.eyebrow}>SERVICE CATALOGUE</p><h3>Useful services, gathered in one place.</h3></div>
        <p>These categories show the experience Kedu Cyber is aiming to build. Real operating capacity and availability still need Kedu confirmation.</p>
      </div>
      <div className={styles.serviceGrid}>
        {SERVICE_GROUPS.map((group, index) => {
          const Icon = group.icon;
          return <article className={styles.serviceCard} key={group.title}>
            <div className={styles.serviceTop}><span className={styles.serviceIcon}><Icon size={20} /></span><span className={styles.serviceNumber}>0{index + 1}</span></div>
            <span className={styles.serviceTag}>{group.tag}</span><h4>{group.title}</h4><p>{group.description}</p>
            <ul>{group.services.map((service) => <li key={service}><CheckCircle2 size={14} />{service}</li>)}</ul>
          </article>;
        })}
      </div>
      <div className={styles.specialistBand}>
        <div><span className={styles.specialistLabel}>ADVANCED PRINT CONCEPTS</span><h3>Bring more specialist print options closer.</h3><p>These capabilities are shown as ideas to validate for Taita Taveta—not as services Kedu Cyber currently offers.</p></div>
        <div className={styles.specialistChips}>{SPECIALIST_SERVICES.map((service) => <span key={service}>{service}<small>Availability to confirm</small></span>)}</div>
      </div>

      <div className={styles.priceSection} id="cyber-price-list">
        <div className={styles.priceHeading}>
          <div><p className={styles.eyebrow}>PRICE GUIDE · DEMO ONLY</p><h3>See the kind of charges up front.</h3><p>These fictional examples make the future catalogue tangible. They are not approved or current Kedu Cyber prices.</p></div>
          <div className={styles.priceStamp}><span>KES</span><strong>DEMO</strong><small>illustrative rates</small></div>
        </div>
        <div className={styles.priceGrid}>
          {PRICE_GROUPS.map((group) => <article className={styles.priceCard} key={group.title}>
            <div className={styles.priceCardHead}><h4>{group.title}</h4><small>{group.note}</small></div>
            <div className={styles.priceRows}>{group.rows.map(([name, basis, amount]) => <div className={styles.priceRow} key={name}><div><strong>{name}</strong><small>{basis}</small></div><span>{basis === 'from' ? 'From ' : ''}{kes(amount)}</span></div>)}</div>
          </article>)}
        </div>
        <p className={styles.priceFinePrint}><ShieldCheck size={15} /> Demo numbers only. Confirm price, paper size, colour, finishing and government fees before a real request. Third-party and government charges, where applicable, are separate.</p>
      </div>

      <div className={styles.galleryHead}>
        <div><p className={styles.eyebrow}>SAMPLE WORK · CONCEPT MOCK-UPS</p><h3>Designed to feel finished.</h3></div>
        <p>Original on-page mock-ups show the intended quality and variety. They are not completed customer jobs or proof of current production capability.</p>
      </div>
      <div className={styles.workGrid}>
        {SAMPLE_WORKS.map((work) => <article className={styles.workCard} key={work.number}>
          <div className={styles.artWrap}><WorkArtwork variant={work.style} /><span className={styles.artLabel}>DESIGN SAMPLE</span></div>
          <div className={styles.workCopy}><div><span>{work.number} / {work.category}</span><h4>{work.title}</h4></div><p>{work.note}</p></div>
        </article>)}
      </div>

      <section className={styles.portalSection} id="cyber-upload" aria-labelledby="portal-title">
        <div className={styles.portalIntro}>
          <p className={styles.eyebrow}>CUSTOMER PRINT PORTAL · DEMO</p><h3 id="portal-title">Upload a file.<br /><em>Preview the journey.</em></h3>
          <p>Sign in, choose a sample file, estimate a print job and try the no-charge checkout. In this prototype, the file stays in your open browser tab and is never sent to a server or print shop.</p>
          <div className={styles.portalSteps}>
            <span><i>01</i><b>Sign in</b><small>Use the public demo customer account.</small></span>
            <span><i>02</i><b>Select a file</b><small>Choose a document held on your device.</small></span>
            <span><i>03</i><b>Review &amp; simulate</b><small>See a sample estimate and payment receipt.</small></span>
          </div>
          <div className={styles.privacyCallout}><LockKeyhole size={18} /><p><strong>Privacy by design</strong><span>Files are not uploaded, read, stored or shared. Clear the page or close this tab to discard them.</span></p></div>
        </div>

        <div className={styles.portalCard}>
          <div className={styles.portalCardHead}><span className={styles.portalIcon}><UploadCloud size={20} /></span><div><p className={styles.eyebrow}>SECURE CUSTOMER ACCESS · DEMO</p><h4>{customer ? 'Prepare a sample print job' : 'Sign in to upload documents'}</h4></div></div>
          {!authChecked ? <div className={styles.loadingState}>Checking the demo session…</div> : !customer ? <form className={styles.loginForm} onSubmit={signIn}>
            <label>Email address<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Demo passcode<input type="password" autoComplete="current-password" value={passcode} onChange={(event) => setPasscode(event.target.value)} required /></label>
            <div className={styles.demoAccess}><span>PUBLIC DEMO ACCOUNT</span><strong>{DEMO_ACCOUNT.email}</strong><small>Passcode: {DEMO_ACCOUNT.passcode}</small></div>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button className={styles.primaryButton} type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to continue'} <ArrowUpRight size={16} /></button>
            <p className={styles.formFinePrint}>This is a shared demonstration account. Do not use your personal password or upload sensitive documents.</p>
          </form> : <>
            <div className={styles.accountStrip}><div><CheckCircle2 size={16} /><span>Signed in as <strong>{customer.email || DEMO_ACCOUNT.email}</strong></span></div><button type="button" onClick={signOut} aria-label="Sign out of the demo customer account"><LogOut size={15} /> Sign out</button></div>
            <form className={styles.uploadForm} onSubmit={reviewEstimate}>
              <label className={styles.fieldLabel}>Target town <small>Planning demo only</small>
                <select value={town} onChange={(event) => { setTown(event.target.value); setReceipt(null); }}>
                  {TOWNS.map((townName) => <option key={townName} value={townName}>{townName}</option>)}
                </select>
              </label>
              <div className={styles.filePicker}>
                <input id="kedu-cyber-files" type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" multiple onChange={addFiles} aria-label="Choose print files for local demo; no files are uploaded" aria-describedby="file-help" />
                <label htmlFor="kedu-cyber-files"><UploadCloud size={21} /><strong>Select print files</strong><span>PDF, DOC, DOCX, JPG or PNG · up to 5 files · 15 MB each</span></label>
                <small id="file-help">Only the browser tab can access these selections; this demo never transmits file contents.</small>
              </div>
              {files.length > 0 && <ul className={styles.fileList} aria-label="Selected files">{files.map(({ id, file }) => <li key={id}><FileCheck2 size={16} /><span><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(file.size < 1024 * 1024 ? 2 : 1)} MB · selected locally</small></span><button type="button" onClick={() => removeFile(id)} aria-label={`Remove ${file.name}`}><X size={15} /></button></li>)}</ul>}
              <div className={styles.optionsGrid}>
                <label className={styles.fieldLabel}>Ink setting
                  <select value={printMode} onChange={(event) => { setPrintMode(event.target.value); setEstimateReady(false); setReceipt(null); }}><option value="bw">Black &amp; white · demo KES 20/page</option><option value="colour">Colour · demo KES 50/page</option></select>
                </label>
                <label className={styles.fieldLabel}>Pages per copy
                  <input type="number" min="1" max="2000" value={pages} onChange={(event) => { setPages(event.target.value); setEstimateReady(false); setReceipt(null); }} />
                </label>
                <label className={styles.fieldLabel}>Number of copies
                  <input type="number" min="1" max="200" value={copies} onChange={(event) => { setCopies(event.target.value); setEstimateReady(false); setReceipt(null); }} />
                </label>
                <label className={styles.fieldLabel}>Finishing · optional
                  <select value={finishing} onChange={(event) => { setFinishing(event.target.value); setEstimateReady(false); setReceipt(null); }}><option value="none">None · KES 0</option><option value="lamination">A4 lamination · demo KES 150</option><option value="binding">Spiral binding · demo KES 200</option></select>
                </label>
              </div>
              <div className={styles.estimateRow}><span>Illustrative sample total</span><strong>{kes(estimate)}</strong></div>
              {error && <p className={styles.error} role="alert">{error}</p>}
              {notice && <p className={styles.notice} role="status">{notice}</p>}
              {receipt && <div className={styles.receipt} role="status"><span className={styles.receiptMark}><CheckCircle2 size={20} /></span><div><strong>Demo payment complete · no charge</strong><p>Reference <b>{receipt.reference}</b> · {receipt.fileCount} file(s) · {receipt.town} planning area · {kes(receipt.total)}</p><small>{receipt.createdAt}. No job or real M-PESA transaction was created.</small></div></div>}
              {estimateReady ? <div className={styles.confirmBox}><div><WalletCards size={18} /><span>Demo-only checkout<small>No M-PESA prompt or real charge will occur.</small></span></div><button className={styles.primaryButton} type="button" onClick={simulatePayment}>Simulate payment · {kes(estimate)} <ArrowRight size={16} /></button><button className={styles.backButton} type="button" onClick={() => setEstimateReady(false)}>Back to edit</button></div> : <button className={styles.primaryButton} type="submit" disabled={!files.length}>Review sample estimate <ArrowUpRight size={16} /></button>}
              <p className={styles.formFinePrint}>The page count is entered manually; this demo does not inspect your file. No real quote, print job, pickup, payment or receipt is created.</p>
            </form>
          </>}
        </div>
      </section>

      <div className={styles.contactNote}>
        <div><p className={styles.eyebrow}>REAL SERVICE DETAILS · TO BE CONFIRMED</p><h3>Need a real print or digital-service quote?</h3><p>Ask Kedu to confirm what is available, where service can be collected, and the actual price before sharing a document or making payment.</p></div>
        <a href={`https://wa.me/254115036535?text=${encodeURIComponent('Hello Kedu, I would like to ask about Kedu Cyber services, current prices and availability in my town.')}`} target="_blank" rel="noreferrer">Ask Kedu on WhatsApp <ArrowUpRight size={16} /></a>
      </div>
    </div>
  </section>;
}
