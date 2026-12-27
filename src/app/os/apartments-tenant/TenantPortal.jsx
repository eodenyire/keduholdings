'use client';

import { useState } from 'react';

const money = (value) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(value || 0));
const date = (value) => value ? new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' }).format(new Date(value)) : '—';

export default function TenantPortal({ initialData }) {
  const [data, setData] = useState(initialData); const [form, setForm] = useState({ title: '', description: '', priority: 'normal' }); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const properties = new Map((data.properties || []).map((p) => [p.id, p]));
  async function submit(event) {
    event.preventDefault(); setBusy(true); setMessage(''); setError('');
    try {
      const response = await fetch('/api/os/apartments/v1/tenant', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create_maintenance', ...form }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error?.message || 'Request could not be submitted.');
      const refreshed = await fetch('/api/os/apartments/v1/tenant', { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()); setData(refreshed); setForm({ title: '', description: '', priority: 'normal' }); setMessage('Maintenance request submitted.');
    } catch (submitError) { setError(submitError.message); } finally { setBusy(false); }
  }
  return <main style={{ minHeight: '100vh', background: '#f6f3ed', color: '#1c2a25', fontFamily: 'system-ui, sans-serif', padding: '32px 20px' }}>
    <div style={{ maxWidth: 1120, margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, borderBottom: '1px solid #d9d2c6', paddingBottom: 24, marginBottom: 32 }}><div><div style={{ letterSpacing: '.16em', fontSize: 12, color: '#9b5d32' }}>KEDU APARTMENTS · TENANT PORTAL</div><h1 style={{ margin: '8px 0 0', fontSize: 'clamp(28px, 5vw, 48px)', fontWeight: 500 }}>Welcome, {data.profile?.full_name || data.principal?.displayName || 'tenant'}</h1></div><a href="/OS/identity" style={{ color: '#1c2a25' }}>Identity &amp; security</a></header>
      {message && <p style={{ background: '#dcebdc', padding: 14 }}>{message}</p>}{error && <p role="alert" style={{ background: '#f6d9d2', padding: 14 }}>{error}</p>}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(250px,1fr))', gap: 16, marginBottom: 28 }}>{(data.leases || []).map((lease) => <article key={lease.id} style={{ background: '#fff', padding: 22, borderRadius: 12, boxShadow: '0 6px 24px #1c2a2510' }}><div style={{ color: '#9b5d32', fontSize: 12, letterSpacing: '.08em' }}>ASSIGNED UNIT</div><h2 style={{ margin: '8px 0' }}>{lease.unit_label}</h2><p>{properties.get(lease.property_id)?.property_name || 'Property'}</p><p>Lease: {date(lease.lease_start)} – {date(lease.lease_end)}</p><p>Monthly rent: <strong>{money(lease.monthly_rent_ksh)}</strong></p><p>Current balance: <strong>{money(lease.balance_ksh)}</strong></p></article>)}{!(data.leases || []).length && <article style={{ background: '#fff', padding: 22, borderRadius: 12 }}><h2>No active lease yet</h2><p>Your staff contact needs to finish assigning a unit and lease.</p></article>}</section>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 24 }}>
        <section><h2>Notices</h2>{(data.notices || []).map((notice) => <article key={notice.id} style={{ background: '#fff', padding: 18, margin: '12px 0', borderLeft: '4px solid #c5824f' }}><h3 style={{ marginTop: 0 }}>{notice.title}</h3><p style={{ whiteSpace: 'pre-wrap' }}>{notice.body}</p><small>Published {date(notice.published_at)}</small></article>)}{!(data.notices || []).length && <p>No current notices.</p>}</section>
        <section><h2>Maintenance requests</h2><form onSubmit={submit} style={{ background: '#fff', padding: 18, borderRadius: 12 }}><label style={{ display: 'block', marginBottom: 12 }}>Title<input required minLength={3} maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ display: 'block', width: '100%', padding: 10, marginTop: 5, boxSizing: 'border-box' }} /></label><label style={{ display: 'block', marginBottom: 12 }}>Description<textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} style={{ display: 'block', width: '100%', padding: 10, marginTop: 5, boxSizing: 'border-box' }} /></label><label style={{ display: 'block', marginBottom: 12 }}>Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} style={{ display: 'block', padding: 10, marginTop: 5 }}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><button disabled={busy} type="submit" style={{ background: '#1c2a25', color: '#fff', padding: '11px 16px', border: 0, borderRadius: 6 }}>{busy ? 'Submitting…' : 'Submit request'}</button></form>{(data.maintenanceRequests || []).map((item) => <article key={item.id} style={{ borderBottom: '1px solid #d9d2c6', padding: '14px 0' }}><strong>{item.title}</strong><div>{item.status.replaceAll('_', ' ')} · {item.priority}</div><small>{date(item.created_at)}</small></article>)}</section>
      </div>
    </div>
  </main>;
}
