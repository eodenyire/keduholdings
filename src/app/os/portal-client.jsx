'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Bell, Boxes, BriefcaseBusiness, Check, CheckCircle2, CircleDollarSign, ClipboardList, Clock3, FileText, Handshake, PackageCheck, RotateCcw, ShieldCheck, ShoppingBag, Store, Truck, Users, X } from 'lucide-react';
import { PORTAL_LABELS } from '../../lib/kedu-os/demo-users';
import DemoRoleManagement from './demo-role-management';

const SEED = {
  command: {
    approvals: [
      { id: 'APR-204', title: 'Restock everyday essentials', business: 'Kedu General Shop · Chala', amount: 'KES 38,400', owner: 'Demo staff member', age: '24 min ago', state: 'Pending' },
      { id: 'APR-205', title: 'New fashion rail and hangers', business: 'Swahili Threads · Taveta', amount: 'KES 16,750', owner: 'Demo branch manager', age: '1 hr ago', state: 'Pending' },
      { id: 'APR-206', title: 'Stock-count adjustment', business: 'Kedu Hardware · Chala', amount: 'KES 4,800', owner: 'Demo stock clerk', age: '3 hrs ago', state: 'Pending' },
    ],
    activity: ['Taveta shop completed its opening stock count', 'Supplier delivery matched to PO-041', 'Swahili Threads closed a demo till shift'],
  },
  admin: {
    users: [
      { id: 'U-014', name: 'Demo shop manager', role: 'Site manager', site: 'General Shop · Chala', status: 'Active' },
      { id: 'U-015', name: 'Demo cashier', role: 'Cashier', site: 'General Shop · Chala', status: 'Active' },
      { id: 'U-016', name: 'Demo stock clerk', role: 'Stock clerk', site: 'Hardware · Chala', status: 'Review due' },
      { id: 'U-017', name: 'Demo supplier', role: 'Supplier', site: 'Supplier portal', status: 'Active' },
    ],
    events: ['Role assignment updated · Demo administrator', 'New demo supplier invitation created', 'Access review due for one demo user'],
  },
  workforce: {
    shiftOpen: false, sales: 0,
    tasks: [
      { id: 'T-031', title: 'Check opening float and open till', time: '08:00 · Till 01', done: false },
      { id: 'T-032', title: 'Receive supplier delivery against PO-041', time: 'Before 11:00 · Stock room', done: false },
      { id: 'T-033', title: 'Complete front-shelf stock count', time: 'Today · General Shop', done: true },
    ],
  },
  supplier: {
    orders: [
      { id: 'PO-041', business: 'Kedu General Shop · Chala', date: '20 Dec 2026', total: 'KES 38,400', status: 'Ready to confirm' },
      { id: 'PO-038', business: 'Kedu Hardware · Chala', date: '18 Dec 2026', total: 'KES 72,900', status: 'Delivery scheduled' },
    ],
  },
  customer: {
    orders: [{ id: 'KD-8031', business: 'Kedu General Shop', date: '19 Dec 2026', total: 'KES 1,250', status: 'Ready for collection' }],
    requests: [{ id: 'CS-019', title: 'Ask about product availability', status: 'Received' }],
  },
  partner: {
    milestones: [
      { id: 'PT-011', title: 'Confirm delivery schedule', business: 'Kedu General Shop', due: '21 Dec 2026', status: 'Assigned' },
      { id: 'PT-014', title: 'Review site preparation checklist', business: 'Kedu Communication', due: '23 Dec 2026', status: 'In progress' },
      { id: 'PT-015', title: 'Upload updated compliance document', business: 'Group shared services', due: '27 Dec 2026', status: 'Assigned' },
    ],
  },
};

const TITLES = {
  command: ['Group overview', 'A live-looking view of the demo portfolio. Approvals and figures below are fictional.'],
  admin: ['Access & system administration', 'Review demo identities, role assignments and platform activity.'],
  workforce: ['Today at the business', 'Your demo shift, assigned tasks and store operations in one place.'],
  supplier: ['Supplier workspace', 'Respond to Kedu purchase orders and keep delivery status up to date.'],
  customer: ['Your Kedu account', 'A sample customer view for orders, collection and support.'],
  partner: ['Partner workspace', 'See assigned work and share progress with the Kedu team.'],
};

function copySeed(portal) {
  return JSON.parse(JSON.stringify(SEED[portal]));
}

function Metric({ label, value, note, icon: Icon, tone = '' }) {
  return <article className={`os-metric ${tone}`}><span className="os-metric-icon"><Icon size={17} /></span><span className="os-metric-label">{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function Status({ children }) {
  const tone = String(children).toLowerCase().includes('pending') || String(children).toLowerCase().includes('assigned') || String(children).toLowerCase().includes('review') ? 'is-pending' : String(children).toLowerCase().includes('ready') || String(children).toLowerCase().includes('active') || String(children).toLowerCase().includes('received') ? 'is-positive' : 'is-neutral';
  return <span className={`os-status ${tone}`}><i />{children}</span>;
}

export default function KeduOsPortalClient({ user, portal }) {
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState('');
  const router = useRouter();
  const storageKey = useMemo(() => `kedu-os-demo-${user.id}`, [user.id]);
  const [title, subtitle] = TITLES[portal] || TITLES.customer;

  useEffect(() => {
    let restored;
    try {
      const saved = window.localStorage.getItem(storageKey);
      restored = saved ? JSON.parse(saved) : copySeed(portal);
    } catch {
      restored = copySeed(portal);
    }
    const timer = window.setTimeout(() => setData(restored), 0);
    return () => window.clearTimeout(timer);
  }, [portal, storageKey]);

  useEffect(() => {
    if (data) {
      try { window.localStorage.setItem(storageKey, JSON.stringify(data)); } catch { /* Demo still works for this page view. */ }
    }
  }, [data, storageKey]);

  function updateDemo(message, updater) {
    setData((current) => updater(copySeed(portal), current || copySeed(portal)));
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3000);
  }

  async function signOut() {
    await fetch('/api/os/demo-logout', { method: 'POST' }).catch(() => {});
    router.replace('/os');
  }

  function resetDemo() {
    const fresh = copySeed(portal);
    setData(fresh);
    try { window.localStorage.setItem(storageKey, JSON.stringify(fresh)); } catch { /* Demo reset is best effort. */ }
    setNotice('This demo portal has been reset to its sample data.');
    window.setTimeout(() => setNotice(''), 3000);
  }

  function updateDemoUser(userId, field, value) {
    const target = data?.users.find((item) => item.id === userId);
    if (!target || target[field] === value) return;
    const fieldLabel = field === 'role' ? 'Role' : 'Scope';
    updateDemo(`${fieldLabel} for ${target.name} changed to ${value}.`, (seed, current) => ({
      ...current,
      users: current.users.map((item) => item.id === userId ? { ...item, [field]: value } : item),
      events: [`${fieldLabel} assignment changed · ${target.name} · ${value}`, ...current.events].slice(0, 6),
    }));
  }

  function changeDemoUserStatus(userId) {
    const target = data?.users.find((item) => item.id === userId);
    if (!target) return;
    const status = target.status === 'Suspended' ? 'Active' : 'Suspended';
    updateDemo(`${target.name} ${status.toLowerCase()} in demo.`, (seed, current) => ({
      ...current,
      users: current.users.map((item) => item.id === userId ? { ...item, status } : item),
      events: [`${target.name} ${status.toLowerCase()} · Demo administrator`, ...current.events].slice(0, 6),
    }));
  }

  function addDemoIdentity(identity) {
    const id = `U-DEMO-${Date.now()}`;
    updateDemo(`Demo invitation prepared for ${identity.name}. No email was sent.`, (seed, current) => ({
      ...current,
      users: [{ id, ...identity, status: 'Invitation pending' }, ...current.users],
      events: [`Demo invitation prepared · ${identity.name} · ${identity.role}`, ...current.events].slice(0, 6),
    }));
  }

  function cancelDemoInvite(userId) {
    const target = data?.users.find((item) => item.id === userId && item.status === 'Invitation pending');
    if (!target) return;
    updateDemo(`Demo invitation for ${target.name} canceled.`, (seed, current) => ({
      ...current,
      users: current.users.filter((item) => item.id !== userId),
      events: [`Demo invitation canceled · ${target.name}`, ...current.events].slice(0, 6),
    }));
  }

  if (!data) return <main className="os-loading"><span className="os-loading-mark">K</span><p>Opening your Kedu OS demo…</p></main>;

  return <main className="os-app-shell">
    <aside className="os-sidebar">
      <Link className="os-side-brand" href="/os"><span className="os-brand-mark">K</span><span>KEDU<span>OPERATING SYSTEM</span></span></Link>
      <div className="os-side-section-label">YOUR PORTAL</div>
      <div className="os-side-current"><span className="os-side-current-icon">{portal === 'supplier' ? <Truck size={17} /> : portal === 'customer' ? <ShoppingBag size={17} /> : portal === 'partner' ? <Handshake size={17} /> : portal === 'admin' ? <ShieldCheck size={17} /> : portal === 'workforce' ? <BriefcaseBusiness size={17} /> : <Store size={17} />}</span><span><strong>{PORTAL_LABELS[portal]}</strong><small>Demo workspace</small></span></div>
      <div className="os-side-section-label os-side-tools-label">WORKSPACE</div>
      <div className="os-side-menu"><span className="active"><ArrowDownRight size={15} /> Overview</span><span><ClipboardList size={15} /> {portal === 'workforce' ? 'My tasks' : portal === 'supplier' ? 'Purchase orders' : portal === 'customer' ? 'My orders' : portal === 'partner' ? 'Milestones' : portal === 'admin' ? 'Access review' : 'Approvals'}<i>{portal === 'command' ? data.approvals.filter((item) => item.state === 'Pending').length : portal === 'workforce' ? data.tasks.filter((item) => !item.done).length : ''}</i></span><span><FileText size={15} /> Reports & activity</span></div>
      <div className="os-side-bottom"><div className="os-side-demo-note"><ShieldCheck size={15} /><span>Demo sandbox<br /><small>Fictional sample records only</small></span></div><button className="os-side-reset" onClick={resetDemo}><RotateCcw size={14} /> Reset demo data</button></div>
    </aside>
    <section className="os-main-area">
      <header className="os-app-topbar"><div className="os-app-breadcrumb"><Link href="/os">Kedu OS</Link><span>/</span><strong>{PORTAL_LABELS[portal]}</strong></div><div className="os-app-top-actions"><span className="os-demo-pill"><i /> DEMO MODE</span><button className="os-icon-button" aria-label="Demo notifications"><Bell size={17} /><i /></button><div className="os-user-menu"><span className="os-user-avatar">{user.name.charAt(0)}</span><span><strong>{user.name}</strong><small>{user.title}</small></span></div><button className="os-signout" onClick={signOut}>Exit <ArrowUpRight size={14} /></button></div></header>
      <div className="os-main-content"><div className="os-page-title-row"><div><p className="os-eyebrow">KEDU HOLDINGS · {PORTAL_LABELS[portal]?.toUpperCase()}</p><h1>{title}</h1><p>{subtitle}</p></div><span className="os-context-chip"><Store size={14} /> {portal === 'customer' ? 'Sample customer account' : portal === 'supplier' ? 'Demo supplier · Taveta' : 'Group · Taveta, Kenya'}</span></div>
        <div className="os-demo-notice"><ShieldCheck size={16} /><span><strong>Interactive demo only.</strong> Records are fictional; your actions are saved only in this browser for this demo identity.</span></div>
        {notice && <div className="os-toast" role="status"><CheckCircle2 size={16} />{notice}</div>}
        {portal === 'command' && <>
          <div className="os-metric-grid"><Metric label="Portfolio units" value="23" note="Named business lines" icon={Store} /><Metric label="Today's demo sales" value={`KES ${(128400 + data.approvals.filter((item) => item.state === 'Approved').length * 1250).toLocaleString()}`} note="Across sample outlets" icon={CircleDollarSign} tone="os-metric-gold" /><Metric label="Open approvals" value={data.approvals.filter((item) => item.state === 'Pending').length} note="Require owner review" icon={ClipboardList} /><Metric label="Active demo users" value="18" note="Across 5 sample sites" icon={Users} /></div>
          <div className="os-dashboard-grid"><section className="os-panel os-wide-panel"><div className="os-panel-head"><div><h2>Approval queue</h2><p>Actions below update demo data only.</p></div><span className="os-panel-count">{data.approvals.filter((item) => item.state === 'Pending').length} pending</span></div><div className="os-approval-list">{data.approvals.map((item) => <div className="os-approval-row" key={item.id}><span className="os-row-icon"><ClipboardList size={17} /></span><div className="os-row-main"><strong>{item.title}</strong><small>{item.id} · {item.business} · Requested by {item.owner}</small></div><span className="os-approval-amount">{item.amount}</span><Status>{item.state}</Status>{item.state === 'Pending' ? <div className="os-row-actions"><button aria-label={`Approve ${item.id}`} onClick={() => updateDemo(`${item.id} approved in demo.`, (seed, current) => ({ ...current, approvals: current.approvals.map((x) => x.id === item.id ? { ...x, state: 'Approved' } : x) }))}><Check size={15} /></button><button aria-label={`Return ${item.id}`} onClick={() => updateDemo(`${item.id} returned in demo.`, (seed, current) => ({ ...current, approvals: current.approvals.map((x) => x.id === item.id ? { ...x, state: 'Returned' } : x) }))}><X size={15} /></button></div> : null}</div>)}</div></section><section className="os-panel"><div className="os-panel-head"><div><h2>Group activity</h2><p>Latest demo events</p></div><ArrowUpRight size={16} /></div><div className="os-activity-list">{data.activity.map((item, i) => <div className="os-activity-item" key={item}><span className="os-activity-dot">{i + 1}</span><p>{item}<small>{i === 0 ? '8 min ago' : `${(i + 1) * 12} min ago`}</small></p></div>)}</div><Link className="os-text-link" href="/os/login">Switch demo identity <ArrowRight size={14} /></Link></section></div>
        </>}
        {portal === 'admin' && <DemoRoleManagement users={data.users} events={data.events} onUpdate={updateDemoUser} onStatusChange={changeDemoUserStatus} onInvite={addDemoIdentity} onCancelInvite={cancelDemoInvite} />}
        {portal === 'workforce' && <><div className="os-metric-grid"><Metric label="Shift status" value={data.shiftOpen ? 'Open' : 'Not started'} note={data.shiftOpen ? 'Till 01 · Chala' : 'Start your demo shift'} icon={Clock3} /><Metric label="Demo sales" value={String(data.sales)} note="Recorded in this browser" icon={CircleDollarSign} /><Metric label="Tasks remaining" value={data.tasks.filter((item) => !item.done).length} note="Assigned to you today" icon={ClipboardList} /><Metric label="Stock alerts" value="2" note="Sample low-stock items" icon={Boxes} /></div><div className="os-dashboard-grid"><section className="os-panel os-wide-panel"><div className="os-panel-head"><div><h2>My work today</h2><p>Tick off tasks as you complete the demo workflow.</p></div><button className="os-button os-button-small os-button-navy" onClick={() => updateDemo(data.shiftOpen ? 'Demo shift closed.' : 'Demo shift opened at Till 01.', (seed, current) => ({ ...current, shiftOpen: !current.shiftOpen }))}>{data.shiftOpen ? 'Close shift' : 'Start shift'}</button></div><div className="os-task-list">{data.tasks.map((item) => <button className={`os-task-row ${item.done ? 'is-done' : ''}`} key={item.id} onClick={() => updateDemo(item.done ? 'Task reopened.' : 'Task completed in demo.', (seed, current) => ({ ...current, tasks: current.tasks.map((x) => x.id === item.id ? { ...x, done: !x.done } : x) }))}><span className="os-task-check">{item.done && <Check size={15} />}</span><span><strong>{item.title}</strong><small>{item.id} · {item.time}</small></span><ArrowUpRight size={15} /></button>)}</div></section><section className="os-panel"><div className="os-panel-head"><div><h2>Quick actions</h2><p>Practice the retail starter workflow.</p></div></div><div className="os-quick-actions"><button onClick={() => updateDemo('Demo sale recorded: KES 1,250 cash.', (seed, current) => ({ ...current, sales: current.sales + 1 }))}><CircleDollarSign size={16} /> Record sample sale <ArrowRight size={14} /></button><button onClick={() => updateDemo('Stock receipt draft created for PO-041.', () => ({ ...data }))}><PackageCheck size={16} /> Receive stock <ArrowRight size={14} /></button><button onClick={() => updateDemo('Inventory count started for the demo store.', () => ({ ...data }))}><Boxes size={16} /> Start stock count <ArrowRight size={14} /></button></div><p className="os-subtle">Transactions are not sent to finance, M-PESA or a live stock ledger.</p></section></div></>}
        {portal === 'supplier' && <section className="os-panel"><div className="os-panel-head"><div><h2>Purchase orders</h2><p>Only sample orders addressed to this demo supplier are shown.</p></div><span className="os-panel-count">{data.orders.length} orders</span></div><div className="os-table-wrap"><table className="os-table"><thead><tr><th>Order</th><th>Business / site</th><th>Issued</th><th>Order total</th><th>Status</th><th>Action</th></tr></thead><tbody>{data.orders.map((item) => <tr key={item.id}><td><strong>{item.id}</strong></td><td>{item.business}</td><td>{item.date}</td><td>{item.total}</td><td><Status>{item.status}</Status></td><td><button className="os-table-action" onClick={() => updateDemo(`${item.id} response saved in demo.`, (seed, current) => ({ ...current, orders: current.orders.map((x) => x.id === item.id ? { ...x, status: x.status === 'Ready to confirm' ? 'Acknowledged' : x.status === 'Acknowledged' ? 'Delivery confirmed' : 'Delivery confirmed' } : x) }))}>{item.status === 'Ready to confirm' ? 'Acknowledge' : item.status === 'Delivery scheduled' ? 'Confirm delivery' : 'Update'}</button></td></tr>)}</tbody></table></div><div className="os-panel-footnote"><Truck size={15} /> Delivery notes and invoice uploads are simulated and are not transmitted to Kedu.</div></section>}
        {portal === 'customer' && <div className="os-dashboard-grid"><section className="os-panel os-wide-panel"><div className="os-panel-head"><div><h2>Recent orders</h2><p>These are sample purchases, not live orders.</p></div><button className="os-button os-button-small os-button-navy" onClick={() => updateDemo('A sample order was added to your demo account.', (seed, current) => ({ ...current, orders: [{ id: `KD-${8040 + current.orders.length}`, business: 'Kedu General Shop', date: 'Today · Demo', total: 'KES 850', status: 'Placed in demo' }, ...current.orders] }))}>Place sample order <ArrowRight size={14} /></button></div><div className="os-order-list">{data.orders.map((item) => <div className="os-order-row" key={item.id}><span className="os-row-icon"><ShoppingBag size={17} /></span><span><strong>{item.business}</strong><small>{item.id} · {item.date}</small></span><strong>{item.total}</strong><Status>{item.status}</Status></div>)}</div></section><section className="os-panel"><div className="os-panel-head"><div><h2>Help & support</h2><p>Send a sample request.</p></div><ArrowUpRight size={16} /></div><div className="os-request-list">{data.requests.map((item) => <div key={item.id}><span><FileText size={15} /> {item.title}</span><Status>{item.status}</Status></div>)}</div><button className="os-button os-button-outline-navy os-full-button" onClick={() => updateDemo('A sample callback request was created.', (seed, current) => ({ ...current, requests: [{ id: `CS-${20 + current.requests.length}`, title: 'Request a callback from Kedu', status: 'Received' }, ...current.requests] }))}>Request a callback</button><p className="os-subtle">No payment details or real contact information are collected in this demo.</p></section></div>}
        {portal === 'partner' && <section className="os-panel"><div className="os-panel-head"><div><h2>Shared milestones</h2><p>Work items assigned to this demo partner.</p></div><span className="os-panel-count">{data.milestones.filter((item) => item.status !== 'Complete').length} open</span></div><div className="os-milestone-list">{data.milestones.map((item) => <div className="os-milestone-row" key={item.id}><span className="os-row-icon"><Handshake size={17} /></span><div><strong>{item.title}</strong><small>{item.id} · {item.business} · Due {item.due}</small></div><Status>{item.status}</Status><button className="os-table-action" onClick={() => updateDemo(`${item.id} milestone updated in demo.`, (seed, current) => ({ ...current, milestones: current.milestones.map((x) => x.id === item.id ? { ...x, status: x.status === 'Assigned' ? 'In progress' : 'Complete' } : x) }))}>{item.status === 'Assigned' ? 'Accept' : item.status === 'In progress' ? 'Complete' : 'Done'}</button></div>)}</div><div className="os-panel-footnote"><FileText size={15} /> File sharing and contract signatures are not connected in this preview.</div></section>}
        <footer className="os-app-footer"><span>© {new Date().getFullYear()} Kedu Holdings Limited · Kedu OS demo</span><span>Fictional sample data · not a live operating system</span><Link href="/os/login"><ArrowLeft size={13} /> Switch role</Link></footer>
      </div>
    </section>
  </main>;
}
