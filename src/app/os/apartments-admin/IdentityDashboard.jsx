'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { getIdentityBrowserClient } from '@/lib/kedu-identity/browser';
import styles from './admin.module.css';

const UNIT_LABELS = { single_room: 'Single room', studio_bedsitter: 'Studio bedsitter' };
const money = (value) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(value || 0));
const dateValue = (value) => value ? new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' }).format(new Date(value)) : '—';

async function sendAction(payload) {
  const response = await fetch('/api/kedu-apartments/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
  return result;
}

function Field({ label, children }) {
  return <div className={styles.field}><label><span>{label}</span>{children}</label></div>;
}

export default function IdentityDashboard({ staff: initialStaff }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState('customers');
  const [bookingModeEdit, setBookingModeEdit] = useState(null);

  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/kedu-apartments/admin', { cache: 'no-store', credentials: 'same-origin' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Apartments operations are unavailable.');
      setData(result);
    } catch (refreshError) {
      setError(refreshError.message || 'Apartments operations are unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const propertiesById = useMemo(() => new Map((data?.properties || []).map((property) => [property.id, property])), [data]);
  const applicantsById = useMemo(() => new Map((data?.applicants || []).map((applicant) => [applicant.id, applicant])), [data]);
  const inventoryById = useMemo(() => new Map((data?.inventory || []).map((item) => [item.id, item])), [data]);
  const activeInventory = (data?.inventory || []).filter((item) => item.is_active);
  const permissions = data?.permissions || {};
  const activeTab = !permissions.reviewApplicants && tab === 'customers' ? 'inventory' : tab;
  const name = data?.staff?.displayName || initialStaff?.displayName || 'Apartments staff';
  const role = data?.staff?.role || initialStaff?.role || 'Apartments staff';

  async function mutate(payload, success) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await sendAction(payload);
      setNotice(success);
      setBookingModeEdit(null);
      await refresh();
      return true;
    } catch (mutationError) {
      setError(mutationError.message || 'The request could not be completed.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const client = getIdentityBrowserClient();
    if (client) await client.auth.signOut({ scope: 'local' });
    router.replace('/OS/identity');
    router.refresh();
  }

  function reviewApplicant(applicant, approved) {
    const action = approved ? 'Approve' : 'Decline';
    if (!window.confirm(`${action} the customer application for ${applicant.full_name}? This will not create a booking or tenant assignment.`)) return;
    void mutate({ action: 'review_applicant', profileId: applicant.id, approved }, approved
      ? 'Customer application approved. The customer may now submit a room request.'
      : 'Customer application declined. No booking, payment, or receipt was created.');
  }

  function reviewRequest(request, approved, customerName) {
    const action = approved ? 'Approve and quote' : 'Decline';
    const detail = approved
      ? `Approve request ${request.request_code} for ${customerName} using its currently configured inventory rate? This creates a payable quote only; it does not confirm a booking or verify payment.`
      : `Decline request ${request.request_code} for ${customerName}? No payment will be due.`;
    if (!window.confirm(detail)) return;
    void mutate({ action: 'review_customer_request', requestId: request.id, approved }, approved
      ? 'Request approved and quoted using the configured item rate. Payment remains unverified until Finance checks the Till record.'
      : 'Customer request declined. No payment, booking, or receipt was created.');
  }

  const tabs = [
    ...(permissions.reviewApplicants ? [['customers', 'Customer applications & requests']] : []),
    ['inventory', 'Room inventory'],
  ];

  return <main className={styles.dashboard}>
    <header className={styles.topbar}>
      <Link className={styles.brandLockupSmall} href="/" aria-label="Kedu Holdings">
        <span className={styles.brandMark} aria-hidden="true">K</span><span>KEDU <small>APARTMENTS</small></span>
      </Link>
      <div className={styles.topbarRight}>
        <span className={styles.roleBadge}>{role.replaceAll('_', ' ')}</span>
        <span className={styles.loginDescription}>{name}</span>
        <Link className={styles.secondaryButton} href="/os/apartments-staff">Staff portal</Link>
        <button className={styles.signOutButton} type="button" onClick={signOut}><LogOut size={14} /> Sign out</button>
      </div>
    </header>
    <div className={styles.dashboardContent}>
      <section className={styles.pageHeading}>
        <div><p className={styles.eyebrow}>KEDU IDENTITY · PRIVATE STAFF WORKSPACE</p><h1>Apartments customer operations</h1><p>Review customer applications and booking requests, and explicitly configure furnished short-stay items where your assigned role permits.</p></div>
        <button className={styles.secondaryButton} type="button" onClick={refresh} disabled={loading}><RefreshCw size={14} /> Refresh</button>
      </section>
      {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}
      {notice && <div className={styles.notice} role="status">{notice}</div>}
      <div className={styles.notice}><strong>Review and payment boundary:</strong> applications and requests remain pending until reviewed. Approval of a request creates a payable quote only. This dashboard does not reconcile Till payments, create receipts, or write legacy booking records.</div>
      {loading && !data ? <div className={styles.loadingState}>Checking Kedu Identity access and loading Apartments records…</div> : data && <>
        <section className={styles.metricGrid} aria-label="Apartments summary">
          <Metric label="Active room groups" value={activeInventory.length} hint="Configured inventory items" />
          <Metric label="Available monthly rooms" value={activeInventory.filter((item) => item.booking_mode !== 'short_stay').reduce((sum, item) => sum + Number(item.available_units || 0), 0)} hint="Existing records; no rates or occupancy inferred" />
        </section>
        <nav className={styles.tabs} aria-label="Apartments operations sections">
          {tabs.map(([key, label]) => <button key={key} className={`${styles.tab} ${activeTab === key ? styles.tabActive : ''}`} type="button" onClick={() => setTab(key)}>{label}</button>)}
        </nav>
        {activeTab === 'customers' && permissions.reviewApplicants && <CustomerReviewPanel
          applicants={data.applicants || []}
          requests={data.customerRequests || []}
          applicantsById={applicantsById}
          inventoryById={inventoryById}
          propertiesById={propertiesById}
          busy={busy}
          onReviewApplicant={reviewApplicant}
          onReviewRequest={reviewRequest}
        />}
        {activeTab === 'inventory' && <InventoryPanel
          properties={data.properties || []}
          inventory={data.inventory || []}
          canManage={permissions.manageInventory}
          busy={busy}
          bookingModeEdit={bookingModeEdit}
          setBookingModeEdit={setBookingModeEdit}
          onSave={(values) => mutate({ action: 'configure_booking_mode', ...values,
            nightlyRateKsh: values.bookingMode === 'short_stay' ? Number(values.nightlyRateKsh) : null,
          }, values.bookingMode === 'short_stay'
            ? 'Inventory configured as furnished short-stay stock at the explicitly entered nightly rate.'
            : 'Inventory remains monthly-only; no nightly price is configured.')}
        />}
      </>}
      <p className={styles.footerNote}><ShieldCheck size={13} /> Access is checked on the server using the active Kedu Identity principal, confirmed email, AAL2 MFA, membership, Apartments assignment, and scoped permissions. Finance and legacy booking actions are not exposed here.</p>
    </div>
  </main>;
}

function Metric({ label, value, hint }) {
  return <article className={styles.metricCard}><span className={styles.metricLabel}>{label}</span><strong className={styles.metricValue}>{value ?? '—'}</strong><p className={styles.metricHint}>{hint}</p></article>;
}

function CustomerReviewPanel({ applicants, requests, applicantsById, inventoryById, propertiesById, busy, onReviewApplicant, onReviewRequest }) {
  const pendingApplicants = applicants.filter((applicant) => applicant.applicant_status === 'pending_review');
  const pendingRequests = requests.filter((request) => request.request_status === 'pending_review');
  return <div className={styles.twoColumns}>
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Customer applications</h2><p>Approving an application allows the customer to submit a room request. It does not create an Identity staff or tenant assignment.</p></div></div>
      {!applicants.length ? <div className={styles.emptyState}>No customer applications have been submitted.</div> : <div className={styles.propertyGrid}>
        {applicants.map((applicant) => <article className={styles.propertyCard} key={applicant.id}>
          <div className={styles.panelHeader}><h3>{applicant.full_name}</h3><span className={`${styles.pill} ${applicant.applicant_status === 'pending_review' ? styles.pillPending : ''}`}>{applicant.applicant_status.replaceAll('_', ' ')}</span></div>
          <p>{applicant.email}<br />{applicant.phone}</p>
          <p className={styles.metricHint}>Applied {dateValue(applicant.created_at)}{applicant.reviewed_at ? ` · reviewed ${dateValue(applicant.reviewed_at)}` : ''}</p>
          {applicant.applicant_status === 'pending_review' && <div className={styles.formActions}>
            <button className={styles.primaryButton} type="button" disabled={busy} onClick={() => onReviewApplicant(applicant, true)}>Approve customer</button>
            <button className={styles.dangerButton} type="button" disabled={busy} onClick={() => onReviewApplicant(applicant, false)}>Decline</button>
          </div>}
        </article>)}
      </div>}
      {!pendingApplicants.length && applicants.length > 0 && <p className={styles.footerNote}>No customer applications are awaiting review.</p>}
    </section>
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Room booking requests</h2><p>Request approval uses the rate configured on the selected inventory item. It creates a payable quote only.</p></div></div>
      {!requests.length ? <div className={styles.emptyState}>No customer room requests have been submitted.</div> : <div className={styles.tableWrap}><table className={styles.table}>
        <thead><tr><th>Customer / reference</th><th>Item / stay</th><th>Requested dates</th><th>Rate / quote</th><th>Review state</th></tr></thead><tbody>
          {requests.map((request) => {
            const applicant = applicantsById.get(request.customer_profile_id);
            const item = inventoryById.get(request.inventory_id);
            const property = item ? propertiesById.get(item.property_id) : null;
            const isMonthly = request.stay_type === 'monthly';
            const customerName = applicant?.full_name || 'Customer';
            const applicantApproved = applicant?.applicant_status === 'approved';
            return <tr key={request.id}>
              <td><strong>{request.request_code}</strong><br />{customerName}<br /><small>{applicant?.phone || applicant?.email || ''}</small></td>
              <td>{property?.property_name || 'Archived / unknown'}<br /><small>{UNIT_LABELS[item?.unit_type] || 'Room'} · {isMonthly ? 'unfurnished monthly' : 'furnished short stay'}</small></td>
              <td>{request.start_date}<br />to {request.end_date}{isMonthly && <><br /><small>{request.requested_months} months</small></>}</td>
              <td>{money(request.rate_ksh)} / {isMonthly ? 'month' : 'night'}<br /><strong>{request.quoted_amount_ksh ? money(request.quoted_amount_ksh) : 'Quote on approval'}</strong></td>
              <td>{request.request_status === 'pending_review' ? <div className={styles.formActions}>
                <button className={styles.primaryButton} type="button" disabled={busy || !applicantApproved} title={!applicantApproved ? 'Approve the customer application first' : ''} onClick={() => onReviewRequest(request, true, customerName)}>Approve &amp; quote</button>
                <button className={styles.dangerButton} type="button" disabled={busy} onClick={() => onReviewRequest(request, false, customerName)}>Decline</button>
              </div> : <><span className={`${styles.pill} ${request.request_status === 'payment_due' ? styles.pillPending : ''}`}>{request.request_status.replaceAll('_', ' ')}</span>{request.request_status === 'payment_submitted' && <p className={styles.footerNote}>Payment status remains unverified; Finance reconciliation is separate.</p>}</>}</td>
            </tr>;
          })}
        </tbody>
      </table></div>}
      {!pendingRequests.length && requests.length > 0 && <p className={styles.footerNote}>No room booking requests are awaiting review.</p>}
    </section>
  </div>;
}

function InventoryPanel({ properties, inventory, canManage, busy, bookingModeEdit, setBookingModeEdit, onSave }) {
  const unitLabel = (item) => UNIT_LABELS[item.unit_type] || item.unit_type || 'Room';
  return <section className={styles.panel}>
    <div className={styles.panelHeader}><div><h2><Building2 size={16} /> Inventory and stay types</h2><p>Furnished items are short-stay stock only after an authorized staff member explicitly configures the stay type and nightly price. No rate is inferred from monthly rent.</p></div></div>
    {!properties.length ? <div className={styles.emptyState}>No property records are available.</div> : <div className={styles.propertyGrid}>
      {properties.map((property) => {
        const groups = inventory.filter((item) => item.property_id === property.id);
        return <article className={styles.propertyCard} key={property.id}>
          <div className={styles.panelHeader}><h3>{property.property_name}</h3><span className={`${styles.pill} ${property.is_active ? '' : styles.pillArchived}`}>{property.is_active ? 'Active' : 'Archived'}</span></div>
          <p className={styles.propertyAddress}>{property.directions}</p>
          <p className={styles.metricHint}>{(property.shared_amenities || []).join(' · ')}</p>
          {groups.map((item) => <div className={styles.inventoryLine} key={item.id}>
            <span>{unitLabel(item)} · {item.booking_mode === 'short_stay' ? 'furnished short stay' : 'monthly-only'}{item.furnished ? ' · furnished' : ' · unfurnished'}</span>
            <strong>{item.available_units} available · {item.occupied_units} occupied / {item.total_units}{item.booking_mode === 'short_stay' ? ` · ${item.nightly_rate_ksh ? `${money(item.nightly_rate_ksh)}/night` : 'nightly price not set'}` : ` · ${money(item.monthly_rent_ksh)}/month`}</strong>
            {canManage && item.is_active && property.is_active && <button className={styles.compactButton} type="button" disabled={busy} onClick={() => setBookingModeEdit({ inventoryId: item.id, bookingMode: item.booking_mode || 'monthly', furnished: item.furnished === true, nightlyRateKsh: item.nightly_rate_ksh ? String(item.nightly_rate_ksh) : '' })}>Configure stay type</button>}
          </div>)}
          {!groups.length && <p className={styles.emptyState}>No inventory group is registered for this property.</p>}
        </article>;
      })}
    </div>}
    {!canManage && <p className={styles.footerNote}>Your Identity assignment permits inventory view only; an inventory manager must configure stay types.</p>}
    {canManage && bookingModeEdit && <section className={styles.panel} style={{ marginTop: 15 }}>
      <div className={styles.panelHeader}><div><h2>Configure customer booking type</h2><p>Changing the stay type is blocked while unresolved customer requests or active bookings exist.</p></div><button className={styles.signOutButton} type="button" onClick={() => setBookingModeEdit(null)}>Close</button></div>
      <form onSubmit={(event) => { event.preventDefault(); onSave(bookingModeEdit); }}>
        <div className={styles.formGrid}>
          <Field label="Booking type"><select value={bookingModeEdit.bookingMode} onChange={(event) => setBookingModeEdit((current) => ({ ...current, bookingMode: event.target.value, furnished: event.target.value === 'short_stay' ? current.furnished : false, nightlyRateKsh: event.target.value === 'short_stay' ? current.nightlyRateKsh : '' }))}><option value="monthly">Unfurnished monthly rental</option><option value="short_stay">Furnished short stay</option></select></Field>
          {bookingModeEdit.bookingMode === 'short_stay' && <>
            <Field label="Nightly price (KSh)"><input type="number" min="1" step="1" required value={bookingModeEdit.nightlyRateKsh} onChange={(event) => setBookingModeEdit((current) => ({ ...current, nightlyRateKsh: event.target.value }))} /></Field>
            <label className={styles.metricHint}><input type="checkbox" required checked={bookingModeEdit.furnished} onChange={(event) => setBookingModeEdit((current) => ({ ...current, furnished: event.target.checked }))} /> This inventory item is furnished and set aside for short stays</label>
          </>}
        </div>
        <p className={styles.footerNote}>Saving a stay type does not create a booking, payment, invoice, receipt, or change occupancy. Monthly inventory continues to use its existing explicitly configured monthly rate.</p>
        <div className={styles.formActions}><button className={styles.primaryButton} disabled={busy} type="submit">Save stay type and price</button><button className={styles.secondaryButton} type="button" onClick={() => setBookingModeEdit(null)}>Cancel</button></div>
      </form>
    </section>}
  </section>;
}
