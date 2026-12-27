'use client';

import { useState } from 'react';

const money = (value) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(value || 0));
const date = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '—' : new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' }).format(parsed);
};
const humanize = (value) => String(value || 'Status unavailable').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const reportedUnverified = (payment) => payment.payment_status === 'reported_unverified';
const paymentStatusText = (payment) => reportedUnverified(payment) ? 'Reported — awaiting Finance reconciliation.' : humanize(payment.payment_status);
const invoiceTotal = (invoice) => {
  const totals = invoice.totals;
  const total = invoice.total_ksh ?? invoice.total_amount_ksh ?? (typeof totals === 'number' ? totals : null) ?? totals?.total_ksh ?? totals?.grand_total_ksh ?? totals?.amount_ksh;
  return total == null ? (invoice.lines || []).reduce((sum, line) => sum + Number(line.line_total_ksh || 0), 0) : Number(total);
};

const colors = { ink: '#1c2a25', muted: '#64716a', paper: '#fff', border: '#d9d2c6', accent: '#9b5d32', canvas: '#f6f3ed', green: '#e5f0e5', amber: '#fff0d7', pale: '#f3f0ea' };
const card = { background: colors.paper, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20, boxShadow: '0 6px 24px #1c2a2508' };
const button = { border: `1px solid ${colors.border}`, borderRadius: 8, background: colors.paper, color: colors.ink, padding: '10px 14px', font: 'inherit', cursor: 'pointer', textAlign: 'left' };
const labelStyle = { display: 'block', color: colors.muted, fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase' };

function StatusBadge({ children, tone = 'neutral' }) {
  const background = tone === 'warning' ? colors.amber : tone === 'good' ? colors.green : colors.pale;
  return <span style={{ display: 'inline-flex', alignItems: 'center', borderRadius: 999, padding: '5px 10px', background, color: colors.ink, fontSize: 13, fontWeight: 650, lineHeight: 1.35 }}>{children}</span>;
}

export default function TenantPortal({ initialData }) {
  const [data, setData] = useState(initialData || {});
  const [form, setForm] = useState({ title: '', description: '', priority: 'normal' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [screen, setScreen] = useState('overview');
  const [selectedInvoiceIndex, setSelectedInvoiceIndex] = useState(0);
  const properties = new Map((data.properties || []).map((property) => [property.id, property]));
  const payments = data.payments || [];
  const invoices = data.invoices || [];
  const selectedInvoice = invoices[selectedInvoiceIndex] || invoices[0] || null;
  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'payments', label: 'Payments' },
    { id: 'invoices', label: 'Invoices' },
    { id: 'receipts', label: 'Receipts' },
  ];

  async function submit(event) {
    event.preventDefault(); setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/os/apartments/v1/tenant', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create_maintenance', ...form }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error?.message || 'Request could not be submitted.');
      const refreshed = await fetch('/api/os/apartments/v1/tenant', { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()); setData(refreshed); setForm({ title: '', description: '', priority: 'normal' }); setMessage('Maintenance request submitted.');
    } catch (submitError) { setError(submitError.message); } finally { setBusy(false); }
  }

  const reportedPayments = payments.filter(reportedUnverified);
  const heading = navItems.find((item) => item.id === screen)?.label || 'Overview';

  return <main style={{ minHeight: '100vh', background: colors.canvas, color: colors.ink, fontFamily: 'system-ui, sans-serif', padding: 'clamp(18px, 4vw, 40px) clamp(14px, 3vw, 24px)' }}>
    <div style={{ maxWidth: 1120, margin: '0 auto' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 18, borderBottom: `1px solid ${colors.border}`, paddingBottom: 22, marginBottom: 18 }}>
        <div><div style={{ letterSpacing: '.16em', fontSize: 12, color: colors.accent }}>KEDU APARTMENTS · TENANT PORTAL</div><h1 style={{ margin: '8px 0 0', fontSize: 'clamp(28px, 5vw, 46px)', fontWeight: 500 }}>Welcome, {data.profile?.full_name || data.principal?.displayName || 'tenant'}</h1></div>
        <a href="/OS/identity" style={{ color: colors.ink, padding: 8 }}>Identity &amp; security</a>
      </header>

      <nav aria-label="Tenant portal sections" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '4px 0 16px', marginBottom: 12 }}>
        {navItems.map((item) => <button key={item.id} type="button" onClick={() => setScreen(item.id)} aria-current={screen === item.id ? 'page' : undefined} style={{ ...button, whiteSpace: 'nowrap', background: screen === item.id ? colors.ink : colors.paper, color: screen === item.id ? colors.paper : colors.ink, borderColor: screen === item.id ? colors.ink : colors.border, fontWeight: screen === item.id ? 650 : 500 }}>{item.label}</button>)}
      </nav>
      <h2 style={{ fontSize: 24, fontWeight: 550, margin: '4px 0 18px' }}>{heading}</h2>
      {message && <p role="status" style={{ background: colors.green, padding: 14, borderRadius: 8 }}>{message}</p>}{error && <p role="alert" style={{ background: '#f6d9d2', padding: 14, borderRadius: 8 }}>{error}</p>}

      {screen === 'overview' && <>
        <section aria-label="Assigned leases" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: 16, marginBottom: 28 }}>
          {(data.leases || []).map((lease) => <article key={lease.id} style={card}><div style={{ color: colors.accent, fontSize: 12, letterSpacing: '.08em' }}>ASSIGNED UNIT</div><h3 style={{ margin: '8px 0', fontSize: 22 }}>{lease.unit_label}</h3><p style={{ color: colors.muted, margin: '0 0 12px' }}>{properties.get(lease.property_id)?.property_name || 'Property'}</p><p>Lease: {date(lease.lease_start)} – {date(lease.lease_end)}</p><p>Monthly rent: <strong>{money(lease.monthly_rent_ksh)}</strong></p><p style={{ marginBottom: 0 }}>Current balance: <strong>{money(lease.balance_ksh)}</strong></p></article>)}
          {!(data.leases || []).length && <article style={card}><h3 style={{ marginTop: 0 }}>No active lease yet</h3><p style={{ marginBottom: 0 }}>Your staff contact needs to finish assigning a unit and lease.</p></article>}
        </section>
        <section aria-label="Billing overview" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12, marginBottom: 30 }}>
          <article style={{ ...card, boxShadow: 'none' }}><span style={labelStyle}>Payment records</span><strong style={{ display: 'block', fontSize: 27, marginTop: 8 }}>{payments.length}</strong><button type="button" onClick={() => setScreen('payments')} style={{ ...button, marginTop: 12, padding: '7px 10px' }}>View payment history</button></article>
          <article style={{ ...card, boxShadow: 'none' }}><span style={labelStyle}>Invoices</span><strong style={{ display: 'block', fontSize: 27, marginTop: 8 }}>{invoices.length}</strong><button type="button" onClick={() => setScreen('invoices')} style={{ ...button, marginTop: 12, padding: '7px 10px' }}>View invoices</button></article>
          <article style={{ ...card, boxShadow: 'none' }}><span style={labelStyle}>Awaiting reconciliation</span><strong style={{ display: 'block', fontSize: 27, marginTop: 8 }}>{reportedPayments.length}</strong><button type="button" onClick={() => setScreen('receipts')} style={{ ...button, marginTop: 12, padding: '7px 10px' }}>Receipt status</button></article>
        </section>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24 }}>
          <section aria-labelledby="notices-heading"><h3 id="notices-heading">Notices</h3>{(data.notices || []).map((notice) => <article key={notice.id} style={{ ...card, margin: '12px 0', borderLeft: '4px solid #c5824f' }}><h4 style={{ marginTop: 0 }}>{notice.title}</h4><p style={{ whiteSpace: 'pre-wrap' }}>{notice.body}</p><small>Published {date(notice.published_at)}</small></article>)}{!(data.notices || []).length && <p>No current notices.</p>}</section>
          <section aria-labelledby="maintenance-heading"><h3 id="maintenance-heading">Maintenance requests</h3><form onSubmit={submit} style={{ ...card, boxShadow: 'none' }}><label style={{ display: 'block', marginBottom: 12 }}>Title<input required minLength={3} maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ display: 'block', width: '100%', padding: 10, marginTop: 5, boxSizing: 'border-box', font: 'inherit' }} /></label><label style={{ display: 'block', marginBottom: 12 }}>Description<textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} style={{ display: 'block', width: '100%', padding: 10, marginTop: 5, boxSizing: 'border-box', font: 'inherit' }} /></label><label style={{ display: 'block', marginBottom: 12 }}>Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} style={{ display: 'block', padding: 10, marginTop: 5, font: 'inherit' }}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><button disabled={busy} type="submit" style={{ ...button, background: colors.ink, color: colors.paper, border: 0, textAlign: 'center' }}>{busy ? 'Submitting…' : 'Submit request'}</button></form>{(data.maintenanceRequests || []).map((item) => <article key={item.id} style={{ borderBottom: `1px solid ${colors.border}`, padding: '14px 0' }}><strong>{item.title}</strong><div>{humanize(item.status)} · {humanize(item.priority)}</div><small>{date(item.created_at)}</small></article>)}</section>
        </div>
      </>}

      {screen === 'payments' && <section aria-label="Payment history">
        <div style={{ ...card, marginBottom: 18, background: '#fcfaf6' }}><h3 style={{ marginTop: 0 }}>Manage payments safely</h3><p style={{ marginBottom: 0 }}>This portal shows payment records but does not accept or submit payments. For current payment instructions and the correct reference, contact your property management team directly. Keep your own proof of payment until Finance confirms reconciliation.</p></div>
        <h3>Payment history</h3>
        {!payments.length ? <p style={card}>No payment records are available yet.</p> : <div style={{ display: 'grid', gap: 12 }}>{payments.map((payment) => <article key={payment.id} style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 14, alignItems: 'center' }}>
          <div><span style={labelStyle}>Period</span><strong>{date(payment.period_start)} – {date(payment.period_end)}</strong></div>
          <div><span style={labelStyle}>Amount recorded</span><strong>{money(payment.amount_ksh)}</strong></div>
          <div><span style={labelStyle}>Status</span><StatusBadge tone={reportedUnverified(payment) ? 'warning' : payment.payment_status === 'verified' ? 'good' : 'neutral'}>{paymentStatusText(payment)}</StatusBadge></div>
          <div><span style={labelStyle}>Reported</span><span>{date(payment.reported_at)}</span></div>
          {payment.report_source && <div><span style={labelStyle}>Record source</span><span>{humanize(payment.report_source)}</span></div>}
          {payment.receipt_code && <div><span style={labelStyle}>Receipt reference</span><span>{payment.receipt_code}</span></div>}
        </article>)}</div>}
      </section>}

      {screen === 'invoices' && <section aria-label="Invoices">
          {!invoices.length ? <p style={card}>No invoices are available yet.</p> : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: 18, alignItems: 'start' }}>
          <div><h3 style={{ marginTop: 0 }}>Invoice list</h3><div style={{ display: 'grid', gap: 10 }}>{invoices.map((invoice, index) => {
            const isDraft = String(invoice.status || '').toLowerCase() === 'draft';
            const active = selectedInvoice === invoice;
            return <button key={invoice.id ?? `${invoice.period_start}-${index}`} type="button" onClick={() => setSelectedInvoiceIndex(index)} aria-pressed={active} style={{ ...button, borderColor: active ? colors.accent : colors.border, boxShadow: active ? '0 0 0 2px #9b5d3230' : 'none' }}><span style={{ display: 'block', color: colors.muted, fontSize: 13 }}>{date(invoice.period_start)} – {date(invoice.period_end)}</span><strong style={{ display: 'block', margin: '5px 0' }}>{money(invoiceTotal(invoice))}</strong><StatusBadge tone={isDraft ? 'warning' : 'neutral'}>{isDraft ? 'Draft — not issued' : humanize(invoice.status)}</StatusBadge></button>;
          })}</div></div>
          {selectedInvoice && <article aria-labelledby="invoice-detail-heading" style={card}><span style={labelStyle}>Invoice detail</span><h3 id="invoice-detail-heading" style={{ margin: '6px 0 14px' }}>{date(selectedInvoice.period_start)} – {date(selectedInvoice.period_end)}</h3>
            {String(selectedInvoice.status || '').toLowerCase() === 'draft' && <p role="note" style={{ background: colors.amber, padding: 12, borderRadius: 8 }}>Draft — not issued. This is a draft record, not an issued invoice.</p>}
            <p><strong>Status:</strong> {String(selectedInvoice.status || '').toLowerCase() === 'draft' ? 'Draft — not issued' : humanize(selectedInvoice.status)}</p>
            {selectedInvoice.due_date && <p><strong>Due date:</strong> {date(selectedInvoice.due_date)}</p>}
            <h4>Line items</h4>
            {(selectedInvoice.lines || []).length ? <div style={{ display: 'grid', gap: 8 }}>{selectedInvoice.lines.map((line, index) => <div key={`${line.description}-${index}`} style={{ borderTop: `1px solid ${colors.border}`, paddingTop: 10 }}><strong>{line.description}</strong><div style={{ color: colors.muted, fontSize: 14 }}>{line.quantity} × {money(line.unit_amount_ksh)}</div><div>{money(line.line_total_ksh)}</div></div>)}</div> : <p>No line items listed.</p>}
            <p style={{ borderTop: `1px solid ${colors.border}`, paddingTop: 12, marginBottom: 0, fontSize: 18 }}><strong>Total: {money(invoiceTotal(selectedInvoice))}</strong></p>
          </article>}
        </div>}
      </section>}

      {screen === 'receipts' && <section aria-label="Receipts">
        <div style={{ ...card, marginBottom: 18, background: '#fcfaf6' }}><h3 style={{ marginTop: 0 }}>Receipt availability</h3><p style={{ marginBottom: 0 }}>Receipt downloads are unavailable until Finance verifies a payment and a receipt service is available. A reported payment is not a verified payment or an issued receipt.</p></div>
        {!payments.length ? <article style={card}><h3 style={{ marginTop: 0 }}>No receipts yet</h3><p style={{ marginBottom: 0 }}>There are no payment records to show. Receipts will appear here only when Finance verification and receipt issuance are supported.</p></article> : <div style={{ display: 'grid', gap: 12 }}><h3>Payment records and receipt status</h3>{payments.map((payment) => <article key={payment.id} style={{ ...card, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: 14, alignItems: 'center' }}>
          <div><span style={labelStyle}>Period</span><strong>{date(payment.period_start)} – {date(payment.period_end)}</strong></div>
          <div><span style={labelStyle}>Payment status</span><StatusBadge tone={reportedUnverified(payment) ? 'warning' : 'neutral'}>{paymentStatusText(payment)}</StatusBadge></div>
          <div><span style={labelStyle}>Receipt</span><span>{reportedUnverified(payment) ? 'Pending Finance reconciliation' : 'Unavailable — no receipt issued here'}</span></div>
          <button type="button" disabled aria-disabled="true" title="Receipt download is unavailable until Finance verification and a receipt endpoint are in place." style={{ ...button, opacity: 0.55, cursor: 'not-allowed', textAlign: 'center' }}>Download receipt — unavailable</button>
        </article>)}</div>}
      </section>}
    </div>
  </main>;
}
