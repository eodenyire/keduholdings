'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import styles from '../apartments-admin/admin.module.css';

let browserClient;
function getBrowserClient() {
  if (!browserClient && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    browserClient = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  }
  return browserClient;
}

export default function KeduPropertiesLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  async function submit(event) {
    event.preventDefault();
    setError('');
    const client = getBrowserClient();
    if (!client) { setError('Staff sign-in is not configured yet.'); return; }
    setBusy(true);
    const { error: signInError } = await client.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (signInError) { setError('Sign-in could not be completed. Check your staff account details or contact the system administrator.'); return; }
    router.replace('/os/kedu-properties-admin');
    router.refresh();
  }

  return <form className={styles.loginForm} onSubmit={submit}>
    <label htmlFor="properties-admin-email">Staff email</label>
    <input id="properties-admin-email" name="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
    <label htmlFor="properties-admin-password">Password</label>
    <input id="properties-admin-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
    {error && <p className={styles.formError} role="alert">{error}</p>}
    {!configured && <p className={styles.formError} role="status">Supabase sign-in is not configured for this deployment.</p>}
    <button className={styles.primaryButton} type="submit" disabled={!configured || busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button>
  </form>;
}
