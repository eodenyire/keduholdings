'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { getIdentityBrowserClient } from '@/lib/kedu-identity/browser';
import styles from '../identity.module.css';

function AcceptInvitationClient() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const client = getIdentityBrowserClient();
  const [message, setMessage] = useState('Sign in with the email address that received this invitation. An authenticator check is required.');
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [factor, setFactor] = useState(null);
  const [challengeId, setChallengeId] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [needsMfa, setNeedsMfa] = useState(false);
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
    if (client) {
      client.auth.getUser().then(({ data }) => setSignedIn(Boolean(data?.user)));
      const { data: listener } = client.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session?.user)));
      return () => listener.subscription.unsubscribe();
    }
  }, [client]);
  async function google() {
    if (!client) return;
    setBusy(true);
    const redirectTo = new URL(`/OS/identity/accept?token=${encodeURIComponent(token)}`, window.location.origin).toString();
    const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, scopes: 'openid email profile' } });
    if (error) { setMessage('Google sign-in could not be started. Please try again.'); setBusy(false); }
  }
  async function setupMfa() {
    const { data: factors, error: factorError } = await client.auth.mfa.listFactors();
    if (factorError) throw new Error();
    const verified = [...(factors?.totp ?? []), ...(factors?.phone ?? [])].find((item) => item.status === 'verified');
    if (verified) {
      const { data, error } = await client.auth.mfa.challenge({ factorId: verified.id });
      if (error || !data?.id) throw new Error();
      setFactor(verified); setChallengeId(data.id); setMessage('Enter the current code from your authenticator app to continue.'); setNeedsMfa(true); return;
    }
    const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Kedu Identity authenticator' });
    if (error || !data?.id || !data?.totp?.secret) throw new Error();
    setFactor({ id: data.id }); setQrCode(data.totp.qr_code); setSecret(data.totp.secret); setMessage('Set up an authenticator app, scan the QR code, then enter its current code.'); setNeedsMfa(true);
  }
  async function submitToken() {
    const response = await fetch('/api/os/identity/v1/invitations/accept', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ token }) });
    const result = await response.json();
    if (response.ok) { setMessage('Invitation accepted. Your Kedu Identity access is now active.'); setNeedsMfa(false); setAccepted(true); return; }
    if (result.error === 'mfa_required' && !needsMfa) { await setupMfa(); return; }
    if (result.error === 'mfa_required') { setMessage('Your security check is not complete. Enter a current authenticator code.'); return; }
    setMessage('We could not accept this invitation. Check the invited verified email, link validity, and that the invitation has not already been used or revoked.');
  }
  async function accept() {
    if (!client || !token) return;
    setBusy(true); setMessage('Checking your invitation securely…');
    try { await submitToken(); } catch { setMessage('We could not continue securely. Please try again or contact your Kedu administrator.'); }
    setBusy(false);
  }
  async function verifyAndAccept(event) {
    event.preventDefault();
    if (!factor?.id || !code.trim()) return;
    setBusy(true); setMessage('Verifying your authenticator…');
    try {
      let challenge = challengeId;
      if (!challenge) {
        const { data, error } = await client.auth.mfa.challenge({ factorId: factor.id });
        if (error || !data?.id) throw new Error();
        challenge = data.id;
      }
      const { error } = await client.auth.mfa.verify({ factorId: factor.id, challengeId: challenge, code: code.trim() });
      if (error) { setMessage('That code could not be verified. Check your authenticator and try again.'); setBusy(false); return; }
      setCode(''); setMessage('Security check passed. Completing your invitation…');
      await submitToken();
    } catch { setMessage('We could not verify your authenticator. Please try again.'); }
    setBusy(false);
  }
  return <main className={styles.page}><meta name="referrer" content="no-referrer" /><header className={styles.topbar}><Link href="/os" className={styles.brand}><span className={styles.brandMark}>K</span><span>KEDU <b>OS</b></span></Link><span className={styles.environment}>KEDU IDENTITY</span></header><div className={styles.content}><Link href="/OS/identity" className={styles.back}>Back to Identity sign in</Link><section className={styles.acceptCard}><span className={styles.stateLabel}>KEDU IDENTITY · INVITATION</span><h1 className={styles.authTitle}>Accept your invitation</h1><p className={styles.authCopy}>{message}</p>{accepted ? <Link className={styles.submitButton} href="/os/apartments-staff">Open Kedu Apartments staff portal</Link> : needsMfa ? <form className={styles.authForm} onSubmit={verifyAndAccept}>{qrCode && <Image className={styles.qrCode} src={qrCode} alt="Authenticator setup QR code" width={164} height={164} unoptimized />} {secret && <><p className={styles.authCopy}>If needed, enter this setup key in your authenticator app:</p><code className={styles.secretCode}>{secret}</code></>}<label htmlFor="invite-mfa-code">Authenticator code</label><input id="invite-mfa-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required minLength={6} maxLength={10} /><button className={styles.submitButton} type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Verify and accept'}</button></form> : !signedIn ? <><button className={styles.googleButton} type="button" disabled={busy || token.length !== 64} onClick={google}><span className={styles.googleMark}>G</span> Continue with Google</button><Link className={styles.textButton} href="/OS/identity" target="_blank" rel="noreferrer">Sign in or create an account with email and password in a new tab, then return here.</Link></> : <button className={styles.submitButton} type="button" disabled={busy || token.length !== 64} onClick={accept}>{busy ? 'Checking…' : 'Accept invitation'}</button>}<p className={styles.acceptHelp}>For your protection, the link only works for the invited verified email, expires after seven days, and cannot be reused.</p></section></div></main>;
}

export default function AcceptInvitationPage() {
  return <Suspense fallback={<main className={styles.page}><div className={styles.content}>Preparing invitation…</div></main>}><AcceptInvitationClient /></Suspense>;
}
