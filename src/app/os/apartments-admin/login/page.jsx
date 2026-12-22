import ApartmentAdminLoginForm from '../login-form';
import Link from 'next/link';
import styles from '../admin.module.css';

export const dynamic = 'force-dynamic';

export default function ApartmentsAdminLoginPage() {
  return <main className={styles.centeredPage}>
    <section className={styles.loginCard}>
      <Link className={styles.brandLockup} href="/" aria-label="Kedu Holdings home">
        <span className={styles.brandMark} aria-hidden="true">K</span>
        <span>KEDU <small>HOLDINGS</small></span>
      </Link>
      <p className={styles.eyebrow}>KEDU APARTMENTS · STAFF PORTAL</p>
      <h1>Sign in to operations</h1>
      <p className={styles.loginDescription}>Use your provisioned Kedu staff account. Apartment access is granted separately from sign-in.</p>
      <ApartmentAdminLoginForm />
      <p className={styles.loginFootnote}>No staff access? Ask a group administrator to provision your account. There is no public registration.</p>
    </section>
  </main>;
}
