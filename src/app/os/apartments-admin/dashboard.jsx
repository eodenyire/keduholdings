'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { Archive, Building2, Download, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import styles from './admin.module.css';

const UNIT_LABELS = { single_room: 'Single room', studio_bedsitter: 'Studio bedsitter' };
const CATEGORY_LABELS = {
  repairs: 'Repairs', utilities: 'Utilities', cleaning: 'Cleaning', security: 'Security',
  supplies: 'Supplies', staff_pay: 'Staff pay', taxes_fees: 'Taxes & fees', other: 'Other',
};
const money = (value) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(Number(value || 0));
const dateValue = (value) => value ? new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' }).format(new Date(value)) : '—';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

let supabaseClient;
function getSupabaseClient() {
  if (!supabaseClient && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    supabaseClient = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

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

function Field({ label, children, full = false }) {
  return <div className={`${styles.field} ${full ? styles.fieldFull : ''}`}><label>{label}</label>{children}</div>;
}

function currencyOrDash(value) {
  return value === null || value === undefined ? 'Restricted' : money(value);
}

export default function ApartmentAdminDashboard({ staff: initialStaff }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('inventory');
  const [inventoryEdit, setInventoryEdit] = useState(null);
  const [propertyEdit, setPropertyEdit] = useState(null);
  const [bookingModeEdit, setBookingModeEdit] = useState(null);
  const [newProperty, setNewProperty] = useState({ propertyName: '', directions: '', unitType: 'single_room', units: '0', monthlyRentKsh: '' });
  const [newBooking, setNewBooking] = useState({ inventoryId: '', customerName: '', customerPhone: '', customerEmail: '', months: '1' });
  const [newExpense, setNewExpense] = useState({ propertyId: '', category: 'staff_pay', payee: '', amountKsh: '', description: '', incurredOn: today() });
  const [paymentInputs, setPaymentInputs] = useState({});

  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/kedu-apartments/admin', { cache: 'no-store', credentials: 'same-origin' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Apartments admin service is unavailable.');
      setData(result);
    } catch (refreshError) {
      setError(refreshError.message || 'Apartments admin service is unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const propertiesById = useMemo(() => new Map((data?.properties || []).map((property) => [property.id, property])), [data]);
  const bookingsById = useMemo(() => new Map((data?.bookings || []).map((booking) => [booking.id, booking])), [data]);
  const applicantsById = useMemo(() => new Map((data?.applicants || []).map((applicant) => [applicant.id, applicant])), [data]);
  const activeInventory = useMemo(() => (data?.inventory || []).filter((item) => item.is_active), [data]);

  async function mutate(payload, success) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await sendAction(payload);
      setNotice(success);
      await refresh();
      return true;
    } catch (mutationError) {
      setError(mutationError.message || 'The request could not be completed.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function downloadSlip(bookingId, code) {
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/kedu-apartments/admin/bookings/${encodeURIComponent(bookingId)}/slip`, { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'The booking slip could not be downloaded.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `kedu-apartments-booking-${String(code || '').replace(/[^A-Z0-9-]/g, '')}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice('Pending-payment booking slip downloaded. It is not a paid receipt or confirmed room assignment.');
    } catch (downloadError) {
      setError(downloadError.message || 'The booking slip could not be downloaded.');
    }
  }

  async function signOut() {
    const client = getSupabaseClient();
    if (client) await client.auth.signOut();
    router.replace('/os/apartments-admin/login');
    router.refresh();
  }

  const permissions = data?.permissions || {};
  const name = data?.staff?.displayName || initialStaff?.displayName || 'Staff';
  const role = data?.staff?.role || initialStaff?.role || 'staff';

  function updatePaymentInput(paymentId, field, value) {
    setPaymentInputs((current) => ({ ...current, [paymentId]: { ...(current[paymentId] || {}), [field]: value } }));
  }

  const tabs = [
    ['inventory', 'Room inventory'],
    ['bookings', 'Bookings & slips'],
    ...(permissions.reviewApplicants ? [['customers', 'Customer applications & requests']] : []),
    ...(permissions.manageFinance ? [['payments', 'Payment verification'], ['expenses', 'Staff expenses']] : []),
  ];

  return <main className={styles.dashboard}>
    <header className={styles.topbar}>
      <Link className={styles.brandLockupSmall} href="/" aria-label="Kedu Holdings">
        <span className={styles.brandMark} aria-hidden="true">K</span><span>KEDU <small>APARTMENTS</small></span>
      </Link>
      <div className={styles.topbarRight}>
        <span className={styles.roleBadge}>{role.replaceAll('_', ' ')}</span>
        <span className={styles.loginDescription}>{name}</span>
        <button className={styles.signOutButton} type="button" onClick={signOut}><LogOut size={14} /> Sign out</button>
      </div>
    </header>
    <div className={styles.dashboardContent}>
      <section className={styles.pageHeading}>
        <div><p className={styles.eyebrow}>PRIVATE STAFF WORKSPACE</p><h1>Apartments operations</h1><p>Manage property and room counts, record staff expenses, and reconcile Till payments against the statement before revenue or occupancy updates.</p></div>
        <button className={styles.secondaryButton} type="button" onClick={refresh} disabled={loading}><RefreshCw size={14} /> Refresh</button>
      </section>
      {error && <div className={`${styles.notice} ${styles.noticeError}`} role="alert">{error}</div>}
      {notice && <div className={styles.notice} role="status">{notice}</div>}
      <div className={styles.notice}><strong>Reconciliation rule:</strong> customer-supplied M-PESA references are evidence only. Revenue and occupied-room counts change only after a finance/group admin confirms the matching Till transaction. Booking slips are pending-payment documents, not paid receipts or confirmed room assignments.</div>
      {loading && !data ? <div className={styles.loadingState}>Loading protected Apartments records…</div> : data && <>
        <section className={styles.metricGrid} aria-label="Apartments summary">
          <Metric label="Total active rooms" value={data.metrics.totalRooms} hint="Across active inventory groups" />
          <Metric label="Available rooms" value={data.metrics.availableRooms} hint={`${data.metrics.occupiedRooms} currently marked occupied`} />
          <Metric label="Verified revenue" value={currencyOrDash(data.metrics.verifiedRevenueKsh)} hint={data.metrics.monthToDateRevenueKsh === null ? 'Finance role required' : `${money(data.metrics.monthToDateRevenueKsh)} verified this month`} />
          <Metric label="Recorded expenses" value={currencyOrDash(data.metrics.recordedExpensesKsh)} hint={data.metrics.pendingPaymentChecks === null ? 'Finance role required' : `${data.metrics.pendingPaymentChecks} payment checks pending`} />
        </section>
        <nav className={styles.tabs} aria-label="Apartments admin sections">
          {tabs.map(([key, label]) => <button key={key} className={`${styles.tab} ${tab === key ? styles.tabActive : ''}`} type="button" onClick={() => setTab(key)}>{label}</button>)}
        </nav>
        {tab === 'inventory' && <InventoryPanel
          data={data} propertiesById={propertiesById} inventory={activeInventory} busy={busy}
          newProperty={newProperty} setNewProperty={setNewProperty}
          inventoryEdit={inventoryEdit} setInventoryEdit={setInventoryEdit}
          bookingModeEdit={bookingModeEdit} setBookingModeEdit={setBookingModeEdit}
          propertyEdit={propertyEdit} setPropertyEdit={setPropertyEdit}
          onRegister={() => mutate({ action: 'register_property', ...newProperty, units: Number(newProperty.units), monthlyRentKsh: Number(newProperty.monthlyRentKsh), sharedAmenities: ['Gated fence', 'Borehole', 'Solar-powered lights'] }, 'Property and starting room group added to the register.')}
          onUpdate={() => mutate({ action: 'update_inventory', ...inventoryEdit, totalUnits: Number(inventoryEdit.totalUnits), monthlyRentKsh: Number(inventoryEdit.monthlyRentKsh) }, 'Room count and monthly rent updated.')}
          onConfigureBookingMode={() => mutate({ action: 'configure_booking_mode', ...bookingModeEdit, nightlyRateKsh: bookingModeEdit.bookingMode === 'short_stay' ? Number(bookingModeEdit.nightlyRateKsh) : null }, bookingModeEdit.bookingMode === 'short_stay' ? 'Inventory is furnished short-stay stock with its configured nightly rate.' : 'Inventory remains monthly-only; no nightly price is published.')}
          onUpdateProperty={async () => {
            const sharedAmenities = propertyEdit.sharedAmenities.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
            const saved = await mutate({ action: 'update_property', propertyId: propertyEdit.propertyId, propertyName: propertyEdit.propertyName, directions: propertyEdit.directions, sharedAmenities }, 'Property listing details saved to the database.');
            if (saved) setPropertyEdit(null);
          }}
          onArchive={async (action, id, name) => { if (window.confirm(`Archive ${name}? It will be hidden from active inventory but its financial history will remain.`)) await mutate({ action, id }, `${name} archived; financial history retained.`); }}
          canManage={permissions.manageInventory}
        />}
        {tab === 'bookings' && <BookingsPanel
          bookings={data.bookings} inventory={data.inventory} propertiesById={propertiesById}
          newBooking={newBooking} setNewBooking={setNewBooking} busy={busy}
          canCreate={permissions.createBookings}
          onCreate={() => mutate({ action: 'create_booking', ...newBooking, months: Number(newBooking.months) }, 'Booking created with payment pending. Download its slip from the list below.')}
          onDownload={downloadSlip}
        />}
        {tab === 'customers' && permissions.reviewApplicants && <CustomerJourneyPanel
          applicants={data.applicants || []} requests={data.customerRequests || []} inventory={data.inventory}
          propertiesById={propertiesById} applicantsById={applicantsById} busy={busy}
          onReviewApplicant={(profileId, approved) => mutate({ action: 'review_applicant', profileId, approved }, approved ? 'Customer application approved. The customer can now request a listing.' : 'Customer application declined.')}
          onReviewRequest={(requestId, approved) => mutate({ action: 'review_customer_request', requestId, approved }, approved ? 'Request approved. The customer can now view payment instructions.' : 'Customer request declined; no payment is due.')}
        />}
        {tab === 'payments' && permissions.manageFinance && <PaymentsPanel
          payments={data.payments} bookingsById={bookingsById} inputs={paymentInputs} updateInput={updatePaymentInput} busy={busy}
          onEvidence={(payment) => mutate({ action: 'record_payment_evidence', bookingId: payment.booking_id, paymentProof: paymentInputs[payment.id]?.proof || '', customerReference: paymentInputs[payment.id]?.customerReference || '' }, 'Customer-supplied evidence recorded as unverified.')}
          onVerify={(payment) => mutate({ action: 'verify_payment', paymentId: payment.id, tillReference: paymentInputs[payment.id]?.tillReference || '', reconciled: paymentInputs[payment.id]?.reconciled === true }, 'Till payment verified. Room inventory and verified revenue updated once.')}
        />}
        {tab === 'payments' && permissions.manageFinance && <CustomerPaymentsPanel
          payments={data.customerPayments || []} requests={data.customerRequests || []} applicantsById={applicantsById}
          inputs={paymentInputs} updateInput={updatePaymentInput} busy={busy}
          onVerify={(payment) => mutate({ action: 'verify_customer_payment', paymentId: payment.id, tillReference: paymentInputs[payment.id]?.tillReference || '', reconciled: paymentInputs[payment.id]?.reconciled === true }, 'Customer payment verified against the Till. The request is confirmed and a receipt reference is generated.')}
        />}
        {tab === 'expenses' && permissions.manageFinance && <ExpensesPanel
          expenses={data.expenses} properties={data.properties.filter((property) => property.is_active)}
          form={newExpense} setForm={setNewExpense} busy={busy}
          onSubmit={() => mutate({ action: 'record_expense', ...newExpense, amountKsh: Number(newExpense.amountKsh), propertyId: newExpense.propertyId || null }, 'Expense saved to the audited Apartments register.')}
        />}
      </>}
      <p className={styles.footerNote}><ShieldCheck size={13} /> Only authenticated staff with an active Apartments-specific role can use this workspace. No browser-local demo records are used. The initial owner-confirmed register is 10 Chala single rooms, 9 Taveta Town bedsitters, and 10 Half London single rooms.</p>
    </div>
  </main>;
}

function Metric({ label, value, hint }) {
  return <article className={styles.metricCard}><span className={styles.metricLabel}>{label}</span><strong className={styles.metricValue}>{value ?? '—'}</strong><p className={styles.metricHint}>{hint}</p></article>;
}

function InventoryPanel({ data, propertiesById, inventory, busy, newProperty, setNewProperty, inventoryEdit, setInventoryEdit, bookingModeEdit, setBookingModeEdit, propertyEdit, setPropertyEdit, onRegister, onUpdate, onConfigureBookingMode, onUpdateProperty, onArchive, canManage }) {
  return <div className={styles.twoColumns}>
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Property register</h2><p>Room quantities are grouped by type. Paid verification moves one room from available to occupied.</p></div></div>
      <div className={styles.propertyGrid}>
        {data.properties.map((property) => {
          const groups = data.inventory.filter((item) => item.property_id === property.id);
          return <article className={styles.propertyCard} key={property.id}>
            <div className={styles.panelHeader}><h3>{property.property_name}</h3><span className={`${styles.pill} ${property.is_active ? '' : styles.pillArchived}`}>{property.is_active ? 'Active' : 'Archived'}</span></div>
            <p className={styles.propertyAddress}>{property.directions}</p>
            <p className={styles.metricHint}>{(property.shared_amenities || []).join(' · ')}</p>
            {groups.map((group) => <div className={styles.inventoryLine} key={group.id}>
              <span>{UNIT_LABELS[group.unit_type] || group.unit_type} · {group.booking_mode === 'short_stay' ? 'furnished short stay' : 'monthly-only'}</span>
              <strong>{group.available_units} available · {group.occupied_units} occupied / {group.total_units}{group.booking_mode === 'short_stay' ? ` · ${money(group.nightly_rate_ksh)}/night` : ` · ${money(group.monthly_rent_ksh)}/month`}</strong>
            </div>)}
            {canManage && property.is_active && <div className={styles.formActions}>
              <button className={styles.compactButton} type="button" onClick={() => setPropertyEdit({ propertyId: property.id, propertyName: property.property_name, directions: property.directions, sharedAmenities: (property.shared_amenities || []).join('\n') })}>Edit listing details</button>
              {groups.map((group) => <button key={group.id} className={styles.compactButton} type="button" onClick={() => setInventoryEdit({ inventoryId: group.id, totalUnits: String(group.total_units), monthlyRentKsh: String(group.monthly_rent_ksh) })}>Adjust {UNIT_LABELS[group.unit_type] || 'rooms'}</button>)}
              {groups.map((group) => <button key={`mode-${group.id}`} className={styles.compactButton} type="button" onClick={() => setBookingModeEdit({ inventoryId: group.id, bookingMode: group.booking_mode || 'monthly', furnished: group.furnished === true, nightlyRateKsh: group.nightly_rate_ksh ? String(group.nightly_rate_ksh) : '' })}>Configure stay type</button>)}
              <button className={styles.dangerButton} type="button" onClick={() => onArchive('archive_property', property.id, property.property_name)}><Archive size={12} /> Archive</button>
            </div>}
          </article>;
        })}
        {!data.properties.length && <div className={styles.emptyState}>No property records are available. Apply the database migration to seed the confirmed locations.</div>}
      </div>
      {canManage && propertyEdit && <section className={styles.panel} style={{ marginTop: 15 }}>
        <div className={styles.panelHeader}><div><h2>Edit property listing details</h2><p>Name, directions, and amenities are saved to the Supabase property register and appear on the public listing.</p></div><button className={styles.signOutButton} type="button" onClick={() => setPropertyEdit(null)}>Close</button></div>
        <form onSubmit={(event) => { event.preventDefault(); onUpdateProperty(); }}>
          <div className={styles.formGrid}>
            <Field label="Property name"><input maxLength="120" required value={propertyEdit.propertyName} onChange={(event) => setPropertyEdit((current) => ({ ...current, propertyName: event.target.value }))} /></Field>
            <Field label="Directions"><input maxLength="500" required value={propertyEdit.directions} onChange={(event) => setPropertyEdit((current) => ({ ...current, directions: event.target.value }))} /></Field>
            <Field label="Amenities · one per line" full><textarea maxLength="1000" value={propertyEdit.sharedAmenities} onChange={(event) => setPropertyEdit((current) => ({ ...current, sharedAmenities: event.target.value }))} /></Field>
          </div>
          <div className={styles.formActions}><button className={styles.primaryButton} type="submit" disabled={busy}>Save listing details</button><button className={styles.secondaryButton} type="button" onClick={() => setPropertyEdit(null)}>Cancel</button></div>
        </form>
      </section>}
      {canManage && inventoryEdit && <section className={styles.panel} style={{ marginTop: 15 }}>
        <div className={styles.panelHeader}><div><h2>Adjust room count or rent</h2><p>Occupied rooms cannot be removed from the register.</p></div><button className={styles.signOutButton} type="button" onClick={() => setInventoryEdit(null)}>Close</button></div>
        <form onSubmit={(event) => { event.preventDefault(); onUpdate(); }}>
          <div className={styles.formGrid}>
            <Field label="Total rooms"><input type="number" min="0" step="1" required value={inventoryEdit.totalUnits} onChange={(event) => setInventoryEdit((current) => ({ ...current, totalUnits: event.target.value }))} /></Field>
            <Field label="Monthly rent (KSh)"><input type="number" min="1" step="1" required value={inventoryEdit.monthlyRentKsh} onChange={(event) => setInventoryEdit((current) => ({ ...current, monthlyRentKsh: event.target.value }))} /></Field>
          </div>
          <div className={styles.formActions}><button className={styles.primaryButton} disabled={busy} type="submit">Save inventory</button><button className={styles.dangerButton} type="button" onClick={() => onArchive('archive_inventory', inventoryEdit.inventoryId, 'this room group')}><Archive size={12} /> Archive room group</button></div>
        </form>
      </section>}
      {canManage && bookingModeEdit && <section className={styles.panel} style={{ marginTop: 15 }}>
        <div className={styles.panelHeader}><div><h2>Configure customer booking type</h2><p>Existing inventory stays monthly-only until a manager explicitly sets it aside as furnished short-stay stock and enters a nightly price.</p></div><button className={styles.signOutButton} type="button" onClick={() => setBookingModeEdit(null)}>Close</button></div>
        <form onSubmit={(event) => { event.preventDefault(); onConfigureBookingMode(); }}>
          <div className={styles.formGrid}>
            <Field label="Booking type"><select value={bookingModeEdit.bookingMode} onChange={(event) => setBookingModeEdit((current) => ({ ...current, bookingMode: event.target.value, furnished: event.target.value === 'short_stay' ? current.furnished : false, nightlyRateKsh: event.target.value === 'short_stay' ? current.nightlyRateKsh : '' }))}><option value="monthly">Unfurnished monthly rental</option><option value="short_stay">Furnished short stay</option></select></Field>
            {bookingModeEdit.bookingMode === 'short_stay' && <>
              <Field label="Nightly price (KSh)"><input type="number" min="1" step="1" required value={bookingModeEdit.nightlyRateKsh} onChange={(event) => setBookingModeEdit((current) => ({ ...current, nightlyRateKsh: event.target.value }))} /></Field>
              <label className={styles.metricHint}><input type="checkbox" required checked={bookingModeEdit.furnished} onChange={(event) => setBookingModeEdit((current) => ({ ...current, furnished: event.target.checked }))} /> This inventory group is furnished and set aside for short stays</label>
            </>}
          </div>
          <p className={styles.footerNote}>Occupied monthly inventory cannot be converted to short stays. Save makes the configured price public for this selected item; it does not create a booking.</p>
          <div className={styles.formActions}><button className={styles.primaryButton} disabled={busy} type="submit">Save stay type and price</button><button className={styles.secondaryButton} type="button" onClick={() => setBookingModeEdit(null)}>Cancel</button></div>
        </form>
      </section>}
    </section>
    {canManage && <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2><Building2 size={16} /> Register a property</h2><p>Add an active property and its first room group.</p></div></div>
      <form onSubmit={(event) => { event.preventDefault(); onRegister(); }}>
        <div className={styles.formGrid}>
          <Field label="Property name"><input maxLength="120" required value={newProperty.propertyName} onChange={(event) => setNewProperty((current) => ({ ...current, propertyName: event.target.value }))} /></Field>
          <Field label="Directions"><input maxLength="500" required value={newProperty.directions} onChange={(event) => setNewProperty((current) => ({ ...current, directions: event.target.value }))} /></Field>
          <Field label="Room type"><select value={newProperty.unitType} onChange={(event) => setNewProperty((current) => ({ ...current, unitType: event.target.value }))}><option value="single_room">Single room</option><option value="studio_bedsitter">Studio bedsitter</option></select></Field>
          <Field label="Starting rooms"><input type="number" min="0" step="1" required value={newProperty.units} onChange={(event) => setNewProperty((current) => ({ ...current, units: event.target.value }))} /></Field>
          <Field label="Monthly rent (KSh)"><input type="number" min="1" step="1" required value={newProperty.monthlyRentKsh} onChange={(event) => setNewProperty((current) => ({ ...current, monthlyRentKsh: event.target.value }))} /></Field>
        </div>
        <p className={styles.metricHint}>Default shared amenities: gated fence, borehole, solar-powered lights.</p>
        <div className={styles.formActions}><button className={styles.primaryButton} type="submit" disabled={busy}>Add property and rooms</button></div>
      </form>
      {canManage && <p className={styles.footerNote}>Use archive instead of deleting. Active customer and payment records remain retained for audit.</p>}
      {inventory.length === 0 && propertiesById.size > 0 && <p className={styles.footerNote}>No active room groups are currently registered.</p>}
    </section>}
    {!canManage && <section className={styles.panel}><h2>Inventory access</h2><p className={styles.footerNote}>This staff role can view the current room register but cannot change it.</p></section>}
  </div>;
}

function BookingsPanel({ bookings, inventory, propertiesById, newBooking, setNewBooking, busy, canCreate, onCreate, onDownload }) {
  const inventoryMap = useMemo(() => new Map(inventory.map((item) => [item.id, item])), [inventory]);
  const bookableInventory = inventory.filter((item) => item.is_active && item.available_units > 0);
  return <div className={styles.twoColumns}>
    {canCreate && <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Record a booking enquiry</h2><p>For a customer assisted by staff. This does not reserve a unit until payment is reconciled.</p></div></div>
      <form onSubmit={(event) => { event.preventDefault(); onCreate(); }}>
        <div className={styles.formGrid}>
          <Field label="Customer name"><input maxLength="120" required value={newBooking.customerName} onChange={(event) => setNewBooking((current) => ({ ...current, customerName: event.target.value }))} /></Field>
          <Field label="Customer phone"><input type="tel" maxLength="30" required value={newBooking.customerPhone} onChange={(event) => setNewBooking((current) => ({ ...current, customerPhone: event.target.value }))} /></Field>
          <Field label="Email (optional)"><input type="email" maxLength="254" value={newBooking.customerEmail} onChange={(event) => setNewBooking((current) => ({ ...current, customerEmail: event.target.value }))} /></Field>
          <Field label="Room group"><select required value={newBooking.inventoryId} onChange={(event) => setNewBooking((current) => ({ ...current, inventoryId: event.target.value }))}><option value="">Select room group</option>{bookableInventory.map((item) => <option key={item.id} value={item.id}>{propertiesById.get(item.property_id)?.property_name} · {UNIT_LABELS[item.unit_type]} · {money(item.monthly_rent_ksh)}/month · {item.available_units} available</option>)}</select></Field>
          <Field label="Rental term (months)"><input type="number" min="1" max="36" step="1" required value={newBooking.months} onChange={(event) => setNewBooking((current) => ({ ...current, months: event.target.value }))} /></Field>
        </div>
        <div className={styles.formActions}><button className={styles.primaryButton} type="submit" disabled={busy || bookableInventory.length === 0}>Create pending booking</button></div>
        <p className={styles.footerNote}>Short-stay/nightly rates are not configured. Only the confirmed monthly rent appears here. Customer sign-in and direct online booking are not enabled by this staff tool.</p>
      </form>
    </section>}
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Booking records</h2><p>Download a Kedu-branded slip while payment is pending.</p></div></div>
      {!bookings.length ? <div className={styles.emptyState}>No booking records yet.</div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Reference / customer</th><th>Room group</th><th>Term / total</th><th>Status</th><th>Slip</th></tr></thead><tbody>
        {bookings.map((booking) => {
          const group = inventoryMap.get(booking.inventory_id);
          const property = group ? propertiesById.get(group.property_id) : null;
          return <tr key={booking.id}><td><strong>{booking.booking_code}</strong><br />{booking.customer_name}<br /><small>{booking.customer_phone}</small></td><td>{property?.property_name || 'Archived / unknown'}<br /><small>{group ? UNIT_LABELS[group.unit_type] : 'Unit group not active'}</small></td><td>{booking.requested_months} month{booking.requested_months === 1 ? '' : 's'}<br /><strong>{money(Number(booking.monthly_rent_ksh) * Number(booking.requested_months))}</strong></td><td><span className={`${styles.pill} ${booking.booking_status !== 'paid' ? styles.pillPending : ''}`}>{booking.booking_status.replaceAll('_', ' ')}</span></td><td>{booking.booking_status === 'pending_payment' ? <button className={styles.compactButton} type="button" onClick={() => onDownload(booking.id, booking.booking_code)}><Download size={12} /> PDF</button> : '—'}</td></tr>;
        })}
      </tbody></table></div>}
    </section>
  </div>;
}

function CustomerJourneyPanel({ applicants, requests, inventory, propertiesById, applicantsById, busy, onReviewApplicant, onReviewRequest }) {
  const inventoryById = useMemo(() => new Map(inventory.map((item) => [item.id, item])), [inventory]);
  const pendingApplicants = applicants.filter((applicant) => applicant.applicant_status === 'pending_review');
  const pendingRequests = requests.filter((request) => request.request_status === 'pending_review');
  return <div className={styles.twoColumns}>
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Customer applications</h2><p>Approve a customer before they can request a listing. This does not create an Identity membership or tenant portal assignment.</p></div></div>
      {!applicants.length ? <div className={styles.emptyState}>No customer applications have been submitted.</div> : <div className={styles.propertyGrid}>
        {applicants.map((applicant) => <article className={styles.propertyCard} key={applicant.id}>
          <div className={styles.panelHeader}><h3>{applicant.full_name}</h3><span className={`${styles.pill} ${applicant.applicant_status === 'pending_review' ? styles.pillPending : ''}`}>{applicant.applicant_status.replaceAll('_', ' ')}</span></div>
          <p>{applicant.email}<br />{applicant.phone}</p>
          <p className={styles.metricHint}>Applied {dateValue(applicant.created_at)}{applicant.reviewed_at ? ` · reviewed ${dateValue(applicant.reviewed_at)}` : ''}</p>
          {applicant.applicant_status === 'pending_review' && <div className={styles.formActions}><button className={styles.primaryButton} type="button" disabled={busy} onClick={() => onReviewApplicant(applicant.id, true)}>Approve customer</button><button className={styles.dangerButton} type="button" disabled={busy} onClick={() => { if (window.confirm(`Decline customer application for ${applicant.full_name}?`)) onReviewApplicant(applicant.id, false); }}>Decline</button></div>}
        </article>)}
      </div>}
      {!pendingApplicants.length && applicants.length > 0 && <p className={styles.footerNote}>No customer applications are awaiting review.</p>}
    </section>
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Room requests</h2><p>Check the requested dates, item, capacity and configured rate. Approval creates a payable quote; decline creates no payment request.</p></div></div>
      {!requests.length ? <div className={styles.emptyState}>No customer room requests have been submitted.</div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Customer / reference</th><th>Listing / stay</th><th>Dates</th><th>Item rate / approved amount</th><th>Review</th></tr></thead><tbody>
        {requests.map((request) => {
          const applicant = applicantsById.get(request.customer_profile_id);
          const group = inventoryById.get(request.inventory_id);
          const property = group ? propertiesById.get(group.property_id) : null;
          const monthly = request.stay_type === 'monthly';
          return <tr key={request.id}>
            <td><strong>{request.request_code}</strong><br />{applicant?.full_name || 'Customer'}<br /><small>{applicant?.phone || applicant?.email}</small></td>
            <td>{property?.property_name || 'Archived / unknown'}<br /><small>{UNIT_LABELS[group?.unit_type] || 'Room'} · {monthly ? 'unfurnished monthly' : 'furnished short stay'}</small></td>
            <td>{request.start_date}<br />to {request.end_date}{monthly && <><br /><small>{request.requested_months} months</small></>}</td>
            <td>{money(request.rate_ksh)} / {monthly ? 'month' : 'night'}<br /><strong>{request.quoted_amount_ksh ? money(request.quoted_amount_ksh) : 'Set on approval'}</strong></td>
            <td>{request.request_status === 'pending_review' ? <div className={styles.formActions}><button className={styles.primaryButton} type="button" disabled={busy || applicant?.applicant_status !== 'approved'} title={applicant?.applicant_status !== 'approved' ? 'Approve the customer application first' : ''} onClick={() => onReviewRequest(request.id, true)}>Approve &amp; quote</button><button className={styles.dangerButton} type="button" disabled={busy} onClick={() => { if (window.confirm(`Decline request ${request.request_code}?`)) onReviewRequest(request.id, false); }}>Decline</button></div> : <span className={`${styles.pill} ${request.request_status === 'payment_due' ? styles.pillPending : ''}`}>{request.request_status.replaceAll('_', ' ')}</span>}</td>
          </tr>;
        })}
      </tbody></table></div>}
      {!pendingRequests.length && requests.length > 0 && <p className={styles.footerNote}>No customer room requests are awaiting review.</p>}
    </section>
  </div>;
}

function CustomerPaymentsPanel({ payments, requests, applicantsById, inputs, updateInput, busy, onVerify }) {
  const requestById = useMemo(() => new Map(requests.map((request) => [request.id, request])), [requests]);
  return <section className={styles.panel}>
    <div className={styles.panelHeader}><div><h2>Customer booking payment evidence</h2><p>Customer evidence is unverified until it is matched to Till 155684. A receipt reference is created only when verification succeeds.</p></div></div>
    {!payments.length ? <div className={styles.emptyState}>No customer payment evidence has been submitted.</div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Request / customer</th><th>Approved amount</th><th>Customer evidence</th><th>Finance Till check</th><th>Status</th></tr></thead><tbody>
      {payments.map((payment) => {
        const request = requestById.get(payment.booking_request_id);
        const applicant = request ? applicantsById.get(request.customer_profile_id) : null;
        const values = inputs[payment.id] || {};
        const pending = payment.payment_status === 'pending_verification';
        return <tr key={payment.id}>
          <td><strong>{request?.request_code || 'Customer request'}</strong><br />{applicant?.full_name || 'Customer'}<br /><small>{applicant?.email}</small></td>
          <td><strong>{money(payment.amount_ksh)}</strong><br /><small>Till {payment.till_number}</small></td>
          <td>{payment.payment_proof}<br /><small>Customer reference (unverified): {payment.customer_supplied_reference || 'Not supplied'}</small></td>
          <td>{pending ? <><input aria-label="Finance-verified customer Till reference" placeholder="Reference from Till statement" value={values.tillReference || ''} onChange={(event) => updateInput(payment.id, 'tillReference', event.target.value)} /><label className={styles.metricHint}><input type="checkbox" checked={values.reconciled === true} onChange={(event) => updateInput(payment.id, 'reconciled', event.target.checked)} /> I matched the amount/reference against Till 155684</label><button className={styles.primaryButton} type="button" disabled={busy || !(values.tillReference || '').trim() || values.reconciled !== true} onClick={() => onVerify(payment)}><ShieldCheck size={13} /> Verify payment</button></> : <>{payment.admin_verified_reference}<br /><small>{dateValue(payment.verified_at)}</small></>}</td>
          <td><span className={`${styles.pill} ${pending ? styles.pillPending : ''}`}>{pending ? 'pending verification' : 'verified'}</span>{!pending && <><br /><small>Receipt {payment.receipt_code}</small></>}</td>
        </tr>;
      })}
    </tbody></table></div>}
    <p className={styles.footerNote}>A customer-entered reference is not proof of payment. Verify against the actual Till statement. No Daraja checkout, invoice, or downloadable receipt is produced by this page.</p>
  </section>;
}

function PaymentsPanel({ payments, bookingsById, inputs, updateInput, busy, onEvidence, onVerify }) {
  return <section className={styles.panel}>
    <div className={styles.panelHeader}><div><h2>Manual Till reconciliation</h2><p>Reconcile each customer claim against Kedu Till 155684 before verifying. Verification updates revenue and occupancy once.</p></div></div>
    {!payments.length ? <div className={styles.emptyState}>No payment records yet. Payments are created with staff-recorded bookings.</div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Booking / customer</th><th>Amount</th><th>Customer evidence (unverified)</th><th>Admin Till reference</th><th>Status / action</th></tr></thead><tbody>
      {payments.map((payment) => {
        const booking = bookingsById.get(payment.booking_id);
        const values = inputs[payment.id] || {};
        const pending = payment.payment_status === 'pending_verification';
        return <tr key={payment.id}>
          <td><strong>{booking?.booking_code || payment.receipt_code}</strong><br />{booking?.customer_name || 'Customer'}</td>
          <td><strong>{money(payment.amount_ksh)}</strong><br /><small>Till {payment.till_number || '155684'}</small></td>
          <td>{pending ? <><div>{payment.payment_proof}</div>{payment.customer_supplied_reference && <small>Customer-supplied reference (unverified): {payment.customer_supplied_reference}</small>}<input aria-label="Customer payment evidence" placeholder="Record customer evidence / message" value={values.proof || ''} onChange={(event) => updateInput(payment.id, 'proof', event.target.value)} /><input aria-label="Customer-supplied M-PESA reference" placeholder="Customer M-PESA reference (unverified)" value={values.customerReference || ''} onChange={(event) => updateInput(payment.id, 'customerReference', event.target.value)} /><button className={styles.compactButton} disabled={busy || !(values.proof || '').trim()} type="button" onClick={() => onEvidence(payment)}>Save unverified evidence</button></> : <><span className={styles.pill}>Verified by admin</span><br /><small>Ref: {payment.admin_verified_reference}</small><br /><small>{dateValue(payment.verified_at)}</small></>}</td>
          <td>{pending ? <><input aria-label="Admin-verified Till reference" placeholder="Reference from Kedu Till 155684 statement" value={values.tillReference || ''} onChange={(event) => updateInput(payment.id, 'tillReference', event.target.value)} /><label className={styles.metricHint}><input type="checkbox" checked={values.reconciled === true} onChange={(event) => updateInput(payment.id, 'reconciled', event.target.checked)} /> I checked this amount/reference against the Till statement</label></> : payment.admin_verified_reference}</td>
          <td>{pending ? <button className={styles.primaryButton} type="button" disabled={busy || !(values.tillReference || '').trim() || values.reconciled !== true} onClick={() => onVerify(payment)}><ShieldCheck size={13} /> Verify payment</button> : <span className={styles.pill}>Verified</span>}</td>
        </tr>;
      })}
    </tbody></table></div>}
    <p className={styles.footerNote}>Customer-entered receipt codes are never treated as payment. Only the authorized staff member&apos;s verified Till reference is counted as revenue. No Daraja or automatic M-PESA reconciliation is connected.</p>
  </section>;
}

function ExpensesPanel({ expenses, properties, form, setForm, busy, onSubmit }) {
  return <div className={styles.twoColumns}>
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Record staff or property expense</h2><p>Staff pay, caretaker/security/cleaning costs, maintenance and other operating expenses.</p></div></div>
      <p className={styles.footerNote}>This saves an expense record only. It does not transfer funds or calculate payroll.</p>
      <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <div className={styles.formGrid}>
          <Field label="Expense category"><select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>{Object.entries(CATEGORY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
          <Field label="Property (optional)"><select value={form.propertyId} onChange={(event) => setForm((current) => ({ ...current, propertyId: event.target.value }))}><option value="">All properties / overhead</option>{properties.map((property) => <option key={property.id} value={property.id}>{property.property_name}</option>)}</select></Field>
          <Field label="Payee / staff name"><input maxLength="160" required value={form.payee} onChange={(event) => setForm((current) => ({ ...current, payee: event.target.value }))} /></Field>
          <Field label="Amount (KSh)"><input type="number" min="1" step="1" required value={form.amountKsh} onChange={(event) => setForm((current) => ({ ...current, amountKsh: event.target.value }))} /></Field>
          <Field label="Date incurred"><input type="date" required value={form.incurredOn} onChange={(event) => setForm((current) => ({ ...current, incurredOn: event.target.value }))} /></Field>
          <Field label="Details" full><textarea maxLength="2000" required value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Work period, expense details, or payroll note" /></Field>
        </div>
        <div className={styles.formActions}><button className={styles.primaryButton} type="submit" disabled={busy}>Save expense</button></div>
      </form>
    </section>
    <section className={styles.panel}>
      <div className={styles.panelHeader}><div><h2>Recent expense records</h2><p>Entries are audit logged and retained.</p></div></div>
      {!expenses.length ? <div className={styles.emptyState}>No expense records yet.</div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Date / category</th><th>Payee / detail</th><th>Amount</th></tr></thead><tbody>{expenses.map((expense) => <tr key={expense.id}><td>{dateValue(expense.incurred_on)}<br /><small>{CATEGORY_LABELS[expense.expense_category] || expense.expense_category}</small></td><td><strong>{expense.payee}</strong><br /><small>{properties.find((item) => item.id === expense.property_id)?.property_name || 'Group / unassigned'}</small><br /><small>{expense.description}</small></td><td><strong>{money(expense.amount_ksh)}</strong></td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
