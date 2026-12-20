'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { ArrowLeft } from 'lucide-react';
import styles from '../../communication.module.css';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export default function StaffLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const configured = Boolean(supabaseUrl && supabaseAnonKey);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!configured) return;
    setBusy(true);
    try {
      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) throw loginError;
      router.replace('/communication/admin');
      router.refresh();
    } catch {
      setError('Sign-in failed. Check your staff account, or ask the Communication Division administrator to confirm your access.');
    } finally {
      setBusy(false);
    }
  }

  return <main className={styles.adminPage}>
    <header className={styles.adminTop}><Link href="/communication" className={styles.adminBrand}><span className={styles.adminBrandMark}>K</span> KWETU COMMUNICATION</Link><div className={styles.adminTopActions}><Link href="/communication"><ArrowLeft size={13} /> Back to communications</Link></div></header>
    <form className={styles.adminLogin} onSubmit={submit}>
      <small className={styles.eyebrow}><span /> STAFF ACCESS</small>
      <h1>Network command centre</h1>
      <p>Sign in with your Kedu staff account. Admin access is restricted by assigned role and location.</p>
      {!configured && <div className={styles.readinessBox}><h3>Staff authentication is not configured yet</h3><p>The Kedu Supabase project is paused and the production authentication settings are not connected to this deployment. No staff account can sign in until those are set up.</p></div>}
      {configured && <>
        <label>Work email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        {error && <p className={styles.adminLoginError} role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button>
      </>}
      <p>Staff access is not the same as a customer Wi-Fi login. Ask an administrator to create your staff profile and assign your role.</p>
      <p>Just exploring? <Link href="/communication/admin/demo">Open the read-only staff demo</Link> with fictional sample records.</p>
    </form>
  </main>;
}
