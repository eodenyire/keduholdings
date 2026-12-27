'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './staff.module.css';

async function api(method = 'GET') {
  const response = await fetch('/api/os/apartments/v1/legacy-link', { method, credentials: 'same-origin', cache: 'no-store' });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error?.message || 'The account link could not be verified.');
  return body;
}

export default function LegacyAccountLinker() {
  const [state, setState] = useState('loading');
  const [linkedAt, setLinkedAt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function refresh() {
    setError('');
    try {
      const result = await api();
      setState(result.linked ? 'linked' : 'unlinked');
      setLinkedAt(result.linkedAt || null);
    } catch (loadError) {
      setState('unlinked');
      setError(loadError.message);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api().then((result) => {
      if (cancelled) return;
      setState(result.linked ? 'linked' : 'unlinked');
      setLinkedAt(result.linkedAt || null);
    }).catch((loadError) => {
      if (cancelled) return;
      setState('unlinked');
      setError(loadError.message);
    });
    return () => { cancelled = true; };
  }, []);

  async function linkAccounts() {
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await api('POST');
      setState('linked');
      setMessage(result.alreadyLinked ? 'These accounts are already linked.' : 'Both accounts are now explicitly linked. Existing legacy IDs and records were preserved.');
      await refresh();
    } catch (linkError) { setError(linkError.message); }
    finally { setBusy(false); }
  }

  return <section className={styles.card}>
    <h2>Existing Apartments account</h2>
    {state === 'loading' ? <p className={styles.empty}>Checking your account link…</p> : state === 'linked'
      ? <p className={styles.success}>This Identity account is linked to one legacy Apartments Auth account{linkedAt ? ` since ${new Date(linkedAt).toLocaleDateString()}` : ''}. The crosswalk uses immutable user IDs, not email matching.</p>
      : <>
        <p>Your older Apartments sign-in uses a separate Supabase Auth project. To connect it, first sign in to that existing account in this browser; then return and verify both live sessions below. The bridge never requests either password.</p>
        <p><Link href="/os/apartments-admin/login" target="_blank" rel="noreferrer">Open the existing Apartments sign-in in another tab</Link></p>
        <p className={styles.warning}>A link is created only when the current Kedu Identity session and the current legacy Apartments Auth session are both valid. Email addresses are not compared or used to merge accounts.</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {message && <p className={styles.success} role="status">{message}</p>}
        <div className={styles.pagination}><button className={styles.primary} type="button" disabled={busy} onClick={linkAccounts}>{busy ? 'Verifying both sessions…' : 'Verify and link these accounts'}</button><button className={styles.secondary} type="button" disabled={busy} onClick={refresh}>Refresh status</button></div>
      </>}
  </section>;
}
