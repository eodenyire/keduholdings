import { redirect } from 'next/navigation';
import Link from 'next/link';
import ApartmentAdminDashboard from './IdentityDashboard';
import { getApartmentsIdentityAdminContext } from '@/lib/kedu-apartments/server';
import styles from './admin.module.css';

export const dynamic = 'force-dynamic';

function AccessState({ title, message, action }) {
  return <main className={styles.centeredPage}>
    <section className={styles.accessCard}>
      <span className={styles.brandMark} aria-hidden="true">K</span>
      <p className={styles.eyebrow}>KEDU APARTMENTS · ADMIN</p>
      <h1>{title}</h1>
      <p>{message}</p>
      {action}
    </section>
  </main>;
}

export default async function ApartmentsAdminPage() {
  const access = await getApartmentsIdentityAdminContext();
  if (access.status === 'unauthenticated') redirect('/OS/identity?next=/os/apartments-admin');
  if (access.status === 'mfa_required') {
    return <AccessState title="Complete your Kedu Identity security check" message="Use your Kedu Identity authenticator check (AAL2) before opening Apartments operations." action={<Link className={styles.secondaryButton} href="/OS/identity?next=/os/apartments-admin">Continue to Kedu Identity</Link>} />;
  }
  if (access.status === 'forbidden') {
    return <AccessState title="Apartments operations access required" message="This dashboard requires active Kedu Identity permissions for the Kedu Apartments scope. Ask an Identity administrator to review your existing assignment; no legacy staff account can grant access." action={<Link className={styles.secondaryButton} href="/os/apartments-staff">Open staff portal</Link>} />;
  }
  if (access.status !== 'ok') {
    return <AccessState title="Apartments operations is temporarily unavailable" message="The Identity authorization or Kedu Holdings database service could not be verified. Try again later or contact the system administrator." />;
  }
  const role = access.assignments.map((assignment) => assignment.roleLabel).filter(Boolean).join(', ') || 'Apartments staff';
  return <ApartmentAdminDashboard staff={{ displayName: access.principal.displayName, role }} />;
}
