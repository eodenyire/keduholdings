'use client';

import { useMemo, useState } from 'react';
import {
  Banknote, BadgeCheck, CheckCircle2, CircleAlert, FileText,
  RotateCcw, ShieldCheck, WalletCards,
} from 'lucide-react';
import styles from './KeduRidesPaymentsDemo.module.css';

const INITIAL_TRANSACTIONS = [
  { id: 'KD-INV-DEMO-4101', route: 'Chala Town → Voi', amount: 850, method: 'M-PESA · demo', status: 'paid', reference: 'SIM-MPESA-8F2N', date: '21 Dec 2026', source: 'Sample finance ledger' },
  { id: 'KD-INV-DEMO-4102', route: 'Taveta Town → Voi', amount: 550, method: 'M-PESA · demo', status: 'pending', reference: 'SIM-MPESA-6M1Q', date: '21 Dec 2026', source: 'Sample finance ledger' },
  { id: 'KD-INV-DEMO-4103', route: 'Taveta Town local', amount: 220, method: 'Cash · demo', status: 'paid', reference: 'SIM-CASH-3T7A', date: '20 Dec 2026', source: 'Sample finance ledger' },
  { id: 'KD-INV-DEMO-4104', route: 'Voi → Taveta Town', amount: 2_600, method: 'M-PESA · demo', status: 'failed', reference: 'SIM-MPESA-2P9C', date: '20 Dec 2026', source: 'Sample finance ledger' },
  { id: 'KD-INV-DEMO-4105', route: 'Mwatate → Wundanyi', amount: 1_600, method: 'M-PESA · demo', status: 'reversed', reference: 'SIM-REV-5L3B', date: '19 Dec 2026', source: 'Sample finance ledger' },
];

const FILTERS = [
  { id: 'all', label: 'All records' },
  { id: 'paid', label: 'Paid' },
  { id: 'pending', label: 'Pending' },
  { id: 'attention', label: 'Exceptions' },
];

function formatKes(amount) {
  return `KSh ${Number(amount || 0).toLocaleString('en-KE')}`;
}

function makeReference(prefix) {
  return `${prefix}-${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

function statusLabel(status) {
  return {
    paid: 'Paid · demo',
    pending: 'Pending · demo',
    failed: 'Failed · demo',
    reversed: 'Reversed · simulated',
  }[status] || 'Unknown';
}

export default function KeduRidesPaymentsDemo({ customerPayments = [] }) {
  const [ledger, setLedger] = useState(INITIAL_TRANSACTIONS);
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(INITIAL_TRANSACTIONS[0].id);
  const [notice, setNotice] = useState('');

  const browserReceipts = useMemo(() => customerPayments.map((receipt) => ({
    id: receipt.invoiceNumber || receipt.reference,
    route: `${receipt.origin} → ${receipt.destination}`,
    amount: receipt.amount,
    method: receipt.paymentMethod === 'mpesa' ? 'M-PESA · demo' : 'Cash · demo',
    status: 'paid',
    reference: receipt.paymentReference,
    date: receipt.completedAt,
    source: 'Customer demo receipt · this browser',
    readOnly: true,
  })), [customerPayments]);

  const allTransactions = useMemo(() => {
    const browserIds = new Set(browserReceipts.map((item) => item.id));
    return [...browserReceipts, ...ledger.filter((item) => !browserIds.has(item.id))];
  }, [browserReceipts, ledger]);

  const visibleTransactions = useMemo(() => allTransactions.filter((item) => {
    if (filter === 'attention') return item.status === 'failed' || item.status === 'reversed';
    return filter === 'all' || item.status === filter;
  }), [allTransactions, filter]);

  const selected = visibleTransactions.find((item) => item.id === selectedId) || visibleTransactions[0] || allTransactions[0];
  const paidTotal = allTransactions.filter((item) => item.status === 'paid').reduce((sum, item) => sum + item.amount, 0);
  const pendingTotal = allTransactions.filter((item) => item.status === 'pending').reduce((sum, item) => sum + item.amount, 0);
  const exceptionCount = allTransactions.filter((item) => item.status === 'failed' || item.status === 'reversed').length;

  function updateSelected(nextStatus, message, referencePrefix) {
    if (!selected || selected.readOnly) return;
    setLedger((items) => items.map((item) => item.id === selected.id
      ? { ...item, status: nextStatus, reference: referencePrefix ? makeReference(referencePrefix) : item.reference }
      : item));
    setNotice(message);
  }

  return <section className={styles.module} aria-labelledby="rides-billing-title">
    <div className={styles.moduleHeader}>
      <div>
        <p className={styles.kicker}>PAYMENTS & BILLING · SANDBOX</p>
        <h3 id="rides-billing-title">Trace every sample fare from checkout to receipt.</h3>
        <p>Review fictional ride invoices and walk through reconciliation, retry and reversal controls without a payment-provider connection.</p>
      </div>
      <span className={styles.sandboxBadge}><ShieldCheck size={14} /> DEMO LEDGER ONLY</span>
    </div>

    <div className={styles.disclosure} role="note">
      <CircleAlert size={17} aria-hidden="true" />
      <p><strong>No live money movement.</strong> This preview sends no M-PESA/STK request, asks for no phone number or PIN, processes no card or cash, and creates no tax invoice or payout. References and totals are fictional; ledger changes reset when this page reloads.</p>
    </div>

    <div className={styles.metrics} aria-label="Demo billing summary">
      <article><span className={styles.metricIcon}><WalletCards size={16} /></span><div><strong>{formatKes(paidTotal)}</strong><small>paid sample receipts</small></div></article>
      <article><span className={styles.metricIcon}><Banknote size={16} /></span><div><strong>{formatKes(pendingTotal)}</strong><small>pending sample fares</small></div></article>
      <article><span className={styles.metricIcon}><FileText size={16} /></span><div><strong>{allTransactions.length}</strong><small>sample billing records</small></div></article>
      <article><span className={styles.metricIcon}><CircleAlert size={16} /></span><div><strong>{exceptionCount}</strong><small>failed or reversed demos</small></div></article>
    </div>

    <div className={styles.workspace}>
      <div className={styles.workspaceTop}>
        <div className={styles.filters} role="tablist" aria-label="Filter billing records">
          {FILTERS.map((item) => <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} className={filter === item.id ? styles.activeFilter : ''} onClick={() => { setFilter(item.id); setNotice(''); }}>
            {item.label}<span>{item.id === 'all' ? allTransactions.length : item.id === 'attention' ? exceptionCount : allTransactions.filter((record) => record.status === item.id).length}</span>
          </button>)}
        </div>
        <span className={styles.localTag}>BROWSER-ONLY STATE</span>
      </div>

      {notice && <p className={styles.notice} role="status"><CheckCircle2 size={15} />{notice}</p>}

      <div className={styles.contentGrid}>
        <div className={styles.recordList}>
          <div className={styles.listHeading}><div><strong>Payment ledger</strong><small>Fictional routes · sample totals only</small></div><span>{visibleTransactions.length} records</span></div>
          {visibleTransactions.length === 0 && <p className={styles.emptyState}>No sample billing records in this filter.</p>}
          {visibleTransactions.map((item) => <button type="button" key={item.id} className={`${styles.recordButton} ${selected?.id === item.id ? styles.selectedRecord : ''}`} aria-pressed={selected?.id === item.id} onClick={() => { setSelectedId(item.id); setNotice(''); }}>
            <span className={styles.invoiceIcon}><FileText size={16} /></span>
            <span className={styles.recordMain}><strong>{item.id}</strong><small>{item.route} · {item.method}</small></span>
            <span className={`${styles.status} ${styles[`status_${item.status}`]}`}>{statusLabel(item.status)}</span>
            <b className={styles.amount}>{formatKes(item.amount)}</b>
          </button>)}
          <p className={styles.listFoot}>Customer demo receipts from this browser appear at the top as read-only records. Sample finance-ledger actions do not alter any real account.</p>
        </div>

        {selected && <article className={styles.detailCard}>
          <div className={styles.detailHeader}><span className={styles.detailIcon}><FileText size={18} /></span><div><p className={styles.kicker}>{selected.readOnly ? 'CUSTOMER RECEIPT · BROWSER ONLY' : 'SAMPLE BILLING RECORD'}</p><h4>{selected.id}</h4><small>{selected.route}</small></div><span className={`${styles.status} ${styles[`status_${selected.status}`]}`}>{statusLabel(selected.status)}</span></div>
          <div className={styles.amountCard}><small>Sample fare amount</small><strong>{formatKes(selected.amount)}</strong><span>{selected.method}</span></div>
          <dl className={styles.detailRows}>
            <div><dt>Billing reference</dt><dd>{selected.id}</dd></div>
            <div><dt>Payment reference</dt><dd>{selected.reference || 'No demo reference'}</dd></div>
            <div><dt>Recorded</dt><dd>{selected.date || 'Sample date'}</dd></div>
            <div><dt>Record source</dt><dd>{selected.source}</dd></div>
          </dl>

          {!selected.readOnly && <div className={styles.actions}>
            {selected.status === 'pending' && <button type="button" className={styles.actionButton} onClick={() => updateSelected('paid', 'Sample record marked reconciled in this browser only. No provider was contacted and no funds were received.', 'SIM-RECON')}><BadgeCheck size={15} /> Mark demo as reconciled</button>}
            {selected.status === 'failed' && <button type="button" className={styles.actionButton} onClick={() => updateSelected('pending', 'Sample checkout returned to pending for a fictional retry. No customer was contacted.', 'SIM-RETRY')}><RotateCcw size={15} /> Retry sample checkout</button>}
            {selected.status === 'paid' && <button type="button" className={styles.reverseButton} onClick={() => updateSelected('reversed', 'A simulated reversal was recorded in the sample ledger only. No refund or transfer occurred.', 'SIM-REV')}><RotateCcw size={15} /> Record demo reversal</button>}
            {selected.status === 'reversed' && <p className={styles.closedState}><CheckCircle2 size={14} /> This sample record is already marked reversed.</p>}
          </div>}
          {selected.readOnly && <p className={styles.closedState}><CheckCircle2 size={14} /> Customer receipt is read-only in the sample finance console.</p>}
          <div className={styles.detailNote}><ShieldCheck size={15} /><span>Reconciliation, retry and reversal buttons update only fictional browser state. They do not contact M-PESA, change an external ledger, refund a rider or settle a driver.</span></div>
        </article>}
      </div>
    </div>
    <p className={styles.moduleFoot}><ShieldCheck size={14} /> Demo workflow only · no real invoice, payment, refund, reconciliation, commission calculation or driver settlement is created.</p>
  </section>;
}
