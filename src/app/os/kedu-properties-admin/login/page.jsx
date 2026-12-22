import Link from 'next/link';
import KeduPropertiesLoginForm from '../login-form';
import styles from '../../apartments-admin/admin.module.css';

export const dynamic = 'force-dynamic';

export default function KeduPropertiesAdminLoginPage() {
  return <main className={styles.centeredPage}>
    <section className={styles.loginCard}>
      <Link className={styles.brandLockup} href="/" aria-label="Kedu Holdings home">
        <span className={styles.brandMark} aria-hidden="true">K</span><span>KEDU <small>HOLDINGS</small></span>
      </Link>
      <p className={styles.eyebrow}>KEDU PROPERTIES · STAFF PORTAL</p>
      <h1>Sign in to the portfolio register</h1>
      <p className={styles.loginDescription}>Use a provisioned staff account. Kedu Properties access is separate from Apartments access.</p>
      <KeduPropertiesLoginForm />
      <p className={styles.loginFootnote}>No staff access? Ask an authorized Kedu Properties administrator to provision your account. There is no public registration.</p>
    </section>
  </main>;
}
