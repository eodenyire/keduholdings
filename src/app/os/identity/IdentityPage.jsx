'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Building2, Fingerprint, ShieldCheck } from 'lucide-react';
import { getIdentityBrowserClient } from '@/lib/kedu-identity/browser';
import InvitationManager from './InvitationManager';
import IdentityDirectory from './IdentityDirectory';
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

export default function KeduIdentityPage({ context, nextPath = '', recoveryCallback = false, recoveryError = false, recoveryDone = false, oauthError = false }) {
  const router = useRouter();
  const client = getIdentityBrowserClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [formMode, setFormMode] = useState('sign_in');
  const [code, setCode] = useState('');
  const [step, setStep] = useState(recoveryCallback ? 'recover_password' : context?.mode === 'mfa_required' ? 'checking' : 'sign_in');
  const [factor, setFactor] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(recoveryError
    ? 'That password-reset link could not be verified or has expired. Request a new link and try again.'
    : recoveryDone
      ? 'Your password has been reset. Sign in with the new password and complete your security check.'
      : oauthError ? 'That sign-in or email-confirmation link could not be completed. Please try again or request a fresh link.' : '');
  const [isError, setIsError] = useState(recoveryError || oauthError);
  const bootstrapAttempted = useRef(false);

  useEffect(() => {
    if (context?.mode === 'mfa_required' && client && !recoveryCallback) void prepareMfa();
    // The server mode changes only on a route refresh; this effect prepares the verified factor challenge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context?.mode]);

  useEffect(() => {
    if (recoveryCallback || recoveryError || recoveryDone || oauthError) {
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }, [oauthError, recoveryCallback, recoveryDone, recoveryError]);

  function setNotice(text, error = false) {
    setMessage(text);
    setIsError(error);
  }

  async function prepareMfa() {
    if (!client) return;
    setBusy(true);
    setNotice('');
    // Admin-created accounts carry a temporary password that must be
    // changed before MFA enrollment or any other access is granted.
    const { data: sessionData } = await client.auth.getUser();
    if (sessionData?.user?.user_metadata?.kedu_password_change_required === true) {
      setBusy(false);
      setStep('change_password');
      return;
    }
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

  async function changeTemporaryPassword(event) {
    event.preventDefault();
    if (!client) return;
    if (newPassword.length < 12) return setNotice('Choose a new password of at least 12 characters.', true);
    if (newPassword !== confirmPassword) return setNotice('The new passwords do not match.', true);
    setBusy(true);
    setNotice('');
    const { error } = await client.auth.updateUser({ password: newPassword, data: { kedu_password_change_required: false } });
    setBusy(false);
    if (error) return setNotice('Your password could not be changed. Please try again.', true);
    setNewPassword('');
    setConfirmPassword('');
    setNotice('Password changed. Now set up your authenticator to finish securing your account.', false);
    await prepareMfa();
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

  async function requestPasswordReset(event) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setNotice('');
    const redirectTo = new URL('/OS/identity/auth/callback?mode=recovery', window.location.origin).toString();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    setBusy(false);
    if (error) return setNotice('We couldn’t send a reset link right now. Please try again later or contact your Kedu administrator.', true);
    setFormMode('sign_in');
    setNotice('If an account exists for that email, password-reset instructions have been sent. Check your inbox and follow the link to continue.', false);
  }

  async function finishPasswordRecovery(event) {
    event.preventDefault();
    if (!client) return;
    if (newPassword.length < 12) return setNotice('Choose a new password of at least 12 characters.', true);
    if (newPassword !== confirmPassword) return setNotice('The new passwords do not match.', true);
    setBusy(true);
    setNotice('');
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      setBusy(false);
      return setNotice('Your password could not be reset. Request a fresh link and try again.', true);
    }
    await client.auth.signOut({ scope: 'local' });
    setBusy(false);
    setNewPassword('');
    setConfirmPassword('');
    setStep('sign_in');
    setFormMode('sign_in');
    setNotice('Your password has been reset. Sign in with the new password and complete your security check.', false);
    router.refresh();
  }

  async function signUp(event) {
    event.preventDefault();
    if (!client) return;
    if (password.length < 12) return setNotice('Choose a password of at least 12 characters.', true);
    setBusy(true);
    setNotice('');
    const emailRedirectTo = new URL('/OS/identity/auth/callback', window.location.origin).toString();
    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo, data: { full_name: fullName.trim() } },
    });
    if (data?.session) await client.auth.signOut();
    setBusy(false);
    setPassword('');
    if (error) return setNotice('We could not start account creation. Check the details and try again.', true);
    setFormMode('sign_in');
    setNotice('Check your email for a confirmation link. Confirm your address, then return here to sign in and set up MFA.', false);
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

  useEffect(() => {
    if (context?.mode !== 'bootstrap_available' || bootstrapAttempted.current) return;
    bootstrapAttempted.current = true;
    void bootstrapFirstAdmin();
    // The ref makes the one-time client request idempotent across rerenders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context?.mode]);

  const unavailable = context?.mode === 'sign_in_unavailable' || !client;
  const authorized = context?.mode === 'authorized' && context?.principal;
  const canOpenAnyApartmentsPortal = (context?.memberships ?? []).some(({ tenant }) => tenant.canOpenApartmentsTenant || tenant.canOpenApartmentsStaff);
  const safeNextPath = ['/businesses/kedu-apartments', '/os/apartments-admin'].includes(nextPath) ? nextPath : '';

  useEffect(() => {
    if (authorized && safeNextPath) router.replace(safeNextPath);
  }, [authorized, router, safeNextPath]);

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
            {step === 'recover_password' ? (
              <>
                <span className={styles.stateLabel}><ShieldCheck size={13} /> ACCOUNT RECOVERY</span>
                <h2 className={styles.authTitle}>Choose a new password</h2>
                <p className={styles.authCopy}>Set a new password of at least 12 characters. Afterward, sign in again and complete your usual MFA security check before opening a Kedu portal.</p>
                <form className={styles.authForm} onSubmit={finishPasswordRecovery}>
                  <label htmlFor="identity-recovery-password">New password</label>
                  <input id="identity-recovery-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={12} maxLength={256} />
                  <label htmlFor="identity-recovery-confirm-password">Confirm new password</label>
                  <input id="identity-recovery-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} maxLength={256} />
                  <button className={styles.submitButton} type="submit" disabled={busy || !client}>{busy ? 'Updating…' : 'Reset password'}</button>
                </form>
              </>
            ) : authorized ? (
              <>
                <span className={styles.stateLabel}>SIGNED IN</span>
                <h2 className={styles.authTitle}>Welcome, {context.principal.displayName}</h2>
                <p className={styles.signedInNote}>You’re signed in to Kedu Identity. This profile reflects the portals and account tools enabled for your active assignments.</p>
                <p className={styles.authCopy}>Your account has active access to:</p>
                <ul className={styles.tenantList}>
                  {context.memberships.map(({ id, tenant }) => <li key={id}><Building2 size={15} /><span>{tenant.displayName}</span></li>)}
                </ul>
                <div className={styles.portalLinks}>
                  <p className={styles.authCopy}>Portals currently available to your account:</p>
                  {context.memberships.map(({ id, tenant }) => <div key={`portals-${id}`}>
                    {tenant.canOpenApartmentsTenant && <p className={styles.authCopy}><Link href="/os/apartments-tenant">Open Kedu Apartments tenant portal</Link></p>}
                    {tenant.canOpenApartmentsStaff && <p className={styles.authCopy}><Link href="/os/apartments-staff">Open Kedu Apartments staff portal</Link></p>}
                  </div>)}
                  {!canOpenAnyApartmentsPortal && <p className={styles.authCopy}>No Kedu Apartments portal is currently assigned to this account.</p>}
                  <p className={styles.authCopy}><Link href="/businesses/kedu-apartments">Continue to Kedu Apartments customer bookings</Link></p>
                </div>
                {context.memberships.map(({ id, tenant }) => (
                  <div key={id}>
                    {tenant.canViewDirectory && <IdentityDirectory tenantId={tenant.id} />}
                    {tenant.canManageInvitations && <InvitationManager tenantId={tenant.id} />}
                  </div>
                ))}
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
                <p className={styles.authCopy}>Use the email confirmation link sent to your address, then return here and sign in again. Your access remains protected until verification and MFA are complete.</p>
                <button type="button" className={styles.secondaryButton} onClick={signOut}>Sign out</button>
              </>
            ) : context?.mode === 'bootstrap_available' ? (
              <>
                <span className={styles.stateLabel}>FIRST ADMINISTRATOR SETUP</span>
                <h2 className={styles.authTitle}>Set up Kedu Identity</h2>
                <p className={styles.authCopy}>Your confirmed account for {email || 'eodenyire@gmail.com'} is completing the one-time first administrator setup after MFA. This grants access only to Kedu Identity, not to any business application.</p>
                {isError && <button type="button" className={styles.submitButton} disabled={busy} onClick={bootstrapFirstAdmin}>{busy ? 'Retrying…' : 'Retry administrator setup'}</button>}
                <button type="button" className={styles.secondaryButton} onClick={signOut}>Sign out</button>
              </>
            ) : context?.mode === 'access_pending' ? (
              <>
                <span className={styles.stateLabel}>ACCOUNT REVIEW</span>
                <h2 className={styles.authTitle}>Access not active</h2>
                <p className={styles.authCopy}>Your Identity account is secure, but no business or tenant access has been granted. If you are applying to book with Kedu Apartments, continue to submit your customer application for staff review.</p>
                <p className={styles.authCopy}><Link href="/businesses/kedu-apartments">Continue to Kedu Apartments customer bookings</Link></p>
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
            ) : step === 'change_password' ? (
              <>
                <span className={styles.stateLabel}><ShieldCheck size={13} /> ACCOUNT SECURITY</span>
                <h2 className={styles.authTitle}>Change your temporary password</h2>
                <p className={styles.authCopy}>Your Kedu administrator created this account with a temporary password. Choose your own new password to continue — it must be at least 12 characters.</p>
                <form className={styles.authForm} onSubmit={changeTemporaryPassword}>
                  <label htmlFor="identity-new-password">New password</label>
                  <input id="identity-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={12} maxLength={256} />
                  <label htmlFor="identity-confirm-password">Confirm new password</label>
                  <input id="identity-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} maxLength={256} />
                  <button className={styles.submitButton} type="submit" disabled={busy}>{busy ? 'Changing…' : 'Change password and continue'}</button>
                </form>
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
                <h2 className={styles.authTitle}>{formMode === 'sign_up' ? 'Create your account' : formMode === 'reset_password' ? 'Reset your password' : 'Sign in to Kedu Identity'}</h2>
                <p className={styles.authCopy}>{formMode === 'sign_up' ? 'Create a Kedu Identity login to start a Kedu Apartments customer application. Email confirmation and an authenticator check are required; account creation does not grant tenant or staff access.' : 'Tenants and staff sign in with their existing Kedu Identity account. New customers can create an account, then submit a separate application for Apartments staff review.'}</p>
                {formMode === 'sign_in' && <ol className={styles.firstSignInSteps}>
                  <li>First, confirm your email if you received a confirmation link.</li>
                  <li>Sign in below with your temporary password.</li>
                  <li>Choose a new password (at least 12 characters), then set up an authenticator app.</li>
                  <li>Open your portal from the welcome page after verification.</li>
                </ol>}
                {formMode === 'reset_password' ? (
                  <p className={styles.authCopy}>Enter the email address on your Kedu Identity account. If it matches an account, we’ll send a secure reset link.</p>
                ) : <>
                  <p className={styles.authCopy}>Use email and password, or continue with Google. A new login does not create an Identity membership, tenant assignment, booking, or payment.</p>
                  <button type="button" className={styles.googleButton} disabled={busy || !client} onClick={signInWithGoogle}>
                    <span className={styles.googleMark} aria-hidden="true">G</span> Continue with Google
                  </button>
                  <div className={styles.authDivider}><span>OR USE EMAIL AND PASSWORD</span></div>
                </>}
                <form className={styles.authForm} onSubmit={formMode === 'sign_up' ? signUp : formMode === 'reset_password' ? requestPasswordReset : signIn}>
                  {formMode === 'sign_up' && <>
                    <label htmlFor="identity-full-name">Name</label>
                    <input id="identity-full-name" type="text" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={160} />
                  </>}
                  <label htmlFor="identity-email">Email address</label>
                  <input id="identity-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={320} />
                  {formMode !== 'reset_password' && <>
                    <label htmlFor="identity-password">Password</label>
                    <input id="identity-password" type="password" autoComplete={formMode === 'sign_up' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={formMode === 'sign_up' ? 12 : 1} maxLength={256} />
                  </>}
                  <button className={styles.submitButton} type="submit" disabled={busy || !client}>{busy ? 'Please wait…' : formMode === 'sign_up' ? 'Create account' : formMode === 'reset_password' ? 'Send reset link' : 'Continue securely'}</button>
                </form>
                {formMode === 'sign_in' && <button type="button" className={styles.textButton} disabled={busy} onClick={() => { setPassword(''); setNotice(''); setFormMode('reset_password'); }}>Forgot password?</button>}
                {formMode === 'sign_in' && <button type="button" className={styles.textButton} disabled={busy} onClick={() => { setPassword(''); setNotice(''); setFormMode('sign_up'); }}>Create a customer account</button>}
                {formMode !== 'sign_in' && <button type="button" className={styles.textButton} disabled={busy} onClick={() => { setPassword(''); setNotice(''); setFormMode('sign_in'); }}>Back to sign in</button>}
                {formMode === 'sign_in' && <p className={styles.authCopy}>Existing tenants and staff should use their assigned account. Prospective customers may create a login, then submit an Apartments application for review.</p>}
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
