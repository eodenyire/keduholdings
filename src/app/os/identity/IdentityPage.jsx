'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Building2, Fingerprint, ShieldCheck } from 'lucide-react';
import { getIdentityBrowserClient } from '@/lib/kedu-identity/browser';
import InvitationManager from './InvitationManager';
import styles from './identity.module.css';

function BrandHeader() {
  return (
    <header className={styles.topbar}>
      <Link href="/os" className={styles.brand} aria-label="Kedu OS home">
        <span className={styles.brandMark}>K</span><span>KEDU <b>OS</b></span>
      </Link>
      <nav className={styles.topNav} aria-label="Identity navigation">
        <Link href="/os">Command center</Link><span aria-current="page">Identity</span>
      </nav>
      <span className={styles.environment}><i /> KEDU IDENTITY</span>
    </header>
  );
}

function Message({ children, error = false }) {
  return <p role={error ? 'alert' : 'status'} className={error ? styles.errorMessage : styles.statusMessage}>{children}</p>;
}

export default function KeduIdentityPage({ context }) {
  const router = useRouter();
  const client = getIdentityBrowserClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState(context?.mode === 'mfa_required' ? 'checking' : 'sign_in');
  const [factor, setFactor] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (context?.mode === 'mfa_required' && client) void prepareMfa();
    // The server mode changes only on a route refresh; this effect prepares the verified factor challenge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context?.mode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('oauth') === 'error') {
      setNotice('Google sign-in could not be completed. Please try again.', true);
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }, []);

  function setNotice(text, error = false) {
    setMessage(text);
    setIsError(error);
  }

  async function prepareMfa() {
    if (!client) return;
    setBusy(true);
    setNotice('');
    const { data, error } = await client.auth.mfa.listFactors();
    setBusy(false);
    if (error) return setNotice('We could not continue securely. Please try again or contact your administrator.', true);
    const verified = [...(data?.totp ?? []), ...(data?.phone ?? [])].find((item) => item.status === 'verified');
    if (!verified) {
      setFactor(null);
      setStep('enroll');
      return;
    }
    setFactor(verified);
    const { data: challengeData, error: challengeError } = await client.auth.mfa.challenge({ factorId: verified.id });
    if (challengeError || !challengeData?.id) return setNotice('We could not start your security check. Please try again.', true);
    setEnrollment((current) => ({ ...current, challengeId: challengeData.id }));
    setStep('mfa');
  }

  async function signIn(event) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setNotice('');
    const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return setNotice('We couldn’t sign you in. Check your details or contact your Kedu administrator.', true);
    setPassword('');
    await prepareMfa();
  }

  async function signInWithGoogle() {
    if (!client) return;
    setBusy(true);
    setNotice('');
    const redirectTo = new URL('/OS/identity/auth/callback', window.location.origin).toString();
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, scopes: 'openid email profile' },
    });
    if (error) {
      setBusy(false);
      setNotice('Google sign-in is not available right now. Please try again or contact your Kedu administrator.', true);
    }
  }

  async function beginEnrollment() {
    if (!client) return;
    setBusy(true);
    setNotice('');
    const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Kedu Identity authenticator' });
    setBusy(false);
    if (error || !data?.id || !data?.totp?.secret) return setNotice('We could not set up your authenticator. Please contact your administrator.', true);
    setFactor({ id: data.id, factor_type: 'totp' });
    setEnrollment({ secret: data.totp.secret, qrCode: data.totp.qr_code, challengeId: null });
    setStep('enroll_verify');
  }

  async function verifyMfa(event) {
    event.preventDefault();
    if (!client || !factor?.id || !code.trim()) return;
    setBusy(true);
    setNotice('');
    let challengeId = enrollment?.challengeId;
    if (!challengeId) {
      const { data, error } = await client.auth.mfa.challenge({ factorId: factor.id });
      if (error || !data?.id) {
        setBusy(false);
        return setNotice('We could not start your security check. Please try again.', true);
      }
      challengeId = data.id;
    }
    const { error } = await client.auth.mfa.verify({ factorId: factor.id, challengeId, code: code.trim() });
    setBusy(false);
    if (error) return setNotice('That security code could not be verified. Check the code and try again.', true);
    setCode('');
    setEnrollment(null);
    router.refresh();
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
    setFactor(null);
    setEnrollment(null);
    setStep('sign_in');
    router.refresh();
  }

  async function bootstrapFirstAdmin() {
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch('/api/os/identity/v1/bootstrap', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        setBusy(false);
        setNotice('First administrator access is ready.');
        router.refresh();
        return;
      }
    } catch {
      // Keep bootstrap failures generic; no access is granted on a failed request.
    }
    setBusy(false);
    setNotice('First administrator setup could not be completed. No access was granted.', true);
  }

  const unavailable = context?.mode === 'sign_in_unavailable' || !client;
  const authorized = context?.mode === 'authorized' && context?.principal;

  return (
    <main className={styles.page}>
      <BrandHeader />
      <div className={styles.content}>
        <Link href="/os" className={styles.back}><ArrowLeft size={15} /> Back to Kedu OS</Link>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>KEDU TECHNOLOGIES · KEDU OS</p>
            <h1>One identity.<br /><em>Access with purpose.</em></h1>
            <p className={styles.intro}>Secure access for Kedu Holdings. Sign in with an account provided by your Kedu administrator.</p>
            <div className={styles.heroLinks}><span className={styles.internalTag}><Building2 size={14} /> Kedu Holdings first</span></div>
          </div>

          <aside className={styles.authCard}>
            {authorized ? (
              <>
                <span className={styles.stateLabel}>SIGNED IN</span>
                <h2 className={styles.authTitle}>Welcome, {context.principal.displayName}</h2>
                <p className={styles.authCopy}>Your account has active access to:</p>
                <ul className={styles.tenantList}>
                  {context.memberships.map(({ id, tenant }) => <li key={id}><Building2 size={15} /><span>{tenant.displayName}</span></li>)}
                </ul>
                {context.memberships.map(({ id, tenant }) => <InvitationManager key={id} tenantId={tenant.id} />)}
                <button type="button" className={styles.secondaryButton} onClick={signOut}>Sign out</button>
              </>
            ) : unavailable ? (
              <>
                <span className={styles.stateLabel}>KEDU IDENTITY</span>
                <h2 className={styles.authTitle}>Sign-in unavailable</h2>
                <p className={styles.authCopy}>Sign-in is temporarily unavailable. Please contact your Kedu administrator.</p>
              </>
            ) : context?.mode === 'service_unavailable' ? (
              <>
                <span className={styles.stateLabel}>KEDU IDENTITY</span>
                <h2 className={styles.authTitle}>We’re unable to continue</h2>
                <p className={styles.authCopy}>Please try again later or contact your Kedu administrator. No access has been granted.</p>
                <button type="button" className={styles.secondaryButton} onClick={signOut}>Sign out</button>
              </>
            ) : context?.mode === 'verification_required' ? (
              <>
                <span className={styles.stateLabel}>EMAIL VERIFICATION</span>
                <h2 className={styles.authTitle}>Verify your work email</h2>
                <p className={styles.authCopy}>Use the verification link sent with your Kedu invitation, then return here. Contact your Kedu administrator if you need a new invitation.</p>
                <button type="button" className={styles.secondaryButton} onClick={signOut}>Sign out</button>
              </>
            ) : context?.mode === 'bootstrap_available' ? (
              <>
                <span className={styles.stateLabel}>FIRST ADMINISTRATOR SETUP</span>
                <h2 className={styles.authTitle}>Set up Kedu Identity</h2>
                <p className={styles.authCopy}>Your verified Google account is eligible to create the first Kedu Identity administrator. This grants access only to Kedu Identity, not to any business application.</p>
                <button type="button" className={styles.submitButton} disabled={busy} onClick={bootstrapFirstAdmin}>{busy ? 'Setting up…' : 'Create first administrator'}</button>
                <button type="button" className={styles.secondaryButton} onClick={signOut}>Sign out</button>
              </>
            ) : context?.mode === 'access_pending' ? (
              <>
                <span className={styles.stateLabel}>ACCOUNT REVIEW</span>
                <h2 className={styles.authTitle}>Access not active</h2>
                <p className={styles.authCopy}>Your sign-in is recognized, but there is no active Kedu Identity membership for this account. Contact your Kedu administrator.</p>
                <button type="button" className={styles.secondaryButton} onClick={signOut}>Sign out</button>
              </>
            ) : step === 'enroll' || step === 'enroll_verify' ? (
              <>
                <span className={styles.stateLabel}><Fingerprint size={13} /> ACCOUNT SECURITY</span>
                <h2 className={styles.authTitle}>Set up an authenticator</h2>
                <p className={styles.authCopy}>An authenticator app is required to protect your Kedu account.</p>
                {step === 'enroll' ? (
                  <button type="button" className={styles.submitButton} disabled={busy} onClick={beginEnrollment}>{busy ? 'Preparing…' : 'Set up authenticator'}</button>
                ) : (
                  <form className={styles.authForm} onSubmit={verifyMfa}>
                    {enrollment?.qrCode && <Image className={styles.qrCode} src={enrollment.qrCode} alt="Authenticator setup QR code" width={164} height={164} unoptimized />}
                    <p className={styles.authCopy}>If you cannot scan the code, enter this setup key in your authenticator app:</p>
                    <code className={styles.secretCode}>{enrollment?.secret}</code>
                    <label htmlFor="identity-enrollment-code">Verification code</label>
                    <input id="identity-enrollment-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} required minLength={6} maxLength={10} />
                    <button className={styles.submitButton} type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Verify and continue'}</button>
                  </form>
                )}
              </>
            ) : step === 'checking' ? (
              <>
                <span className={styles.stateLabel}><ShieldCheck size={13} /> ACCOUNT SECURITY</span>
                <h2 className={styles.authTitle}>Preparing your security check</h2>
                <p className={styles.authCopy}>Please wait while we verify your sign-in.</p>
              </>
            ) : step === 'mfa' ? (
              <>
                <span className={styles.stateLabel}><ShieldCheck size={13} /> ACCOUNT SECURITY</span>
                <h2 className={styles.authTitle}>Verify it’s you</h2>
                <p className={styles.authCopy}>Enter the current code from your authenticator app.</p>
                <form className={styles.authForm} onSubmit={verifyMfa}>
                  <label htmlFor="identity-mfa-code">Verification code</label>
                  <input id="identity-mfa-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} required minLength={6} maxLength={10} />
                  <button className={styles.submitButton} type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Verify and continue'}</button>
                </form>
              </>
            ) : (
              <>
                <span className={styles.stateLabel}>KEDU IDENTITY</span>
                <h2 className={styles.authTitle}>Sign in</h2>
                <p className={styles.authCopy}>Sign in with Google or a Kedu-provided account. Organization access is checked securely on the server.</p>
                <button type="button" className={styles.googleButton} disabled={busy || !client} onClick={signInWithGoogle}>
                  <span className={styles.googleMark} aria-hidden="true">G</span> Continue with Google
                </button>
                <div className={styles.authDivider}><span>OR USE YOUR KEDU ACCOUNT</span></div>
                <form className={styles.authForm} onSubmit={signIn}>
                  <label htmlFor="identity-email">Work email</label>
                  <input id="identity-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={320} />
                  <label htmlFor="identity-password">Password</label>
                  <input id="identity-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={256} />
                  <button className={styles.submitButton} type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Continue securely'}</button>
                </form>
              </>
            )}
            {message && <Message error={isError}>{message}</Message>}
          </aside>
        </section>
        <section className={styles.securityNotice}>
          <ShieldCheck size={18} /><p><strong>Organization access is checked before Identity account details are shown.</strong> Kedu Holdings access remains limited to accounts with active membership.</p>
        </section>
        <footer className={styles.footer}><span>KEDU IDENTITY · KEDU OS</span><span>Internal-first · tenant-ready by design</span></footer>
      </div>
    </main>
  );
}
