import { redirect } from 'next/navigation';
import Link from 'next/link';
import ApartmentAdminDashboard from './dashboard';
import { getApartmentAdminContext } from '@/lib/kedu-apartments/server';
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
  const access = await getApartmentAdminContext();
  if (!access.configured) {
    return <AccessState title="Admin services are not configured" message="This private dashboard needs the Kedu Supabase authentication and server database credentials before it can load. No demo data is shown here." />;
  }
  if (!access.authenticated) redirect('/os/apartments-admin/login');
  if (access.reason === 'staff_access_unavailable') {
    return <AccessState title="Admin setup is incomplete" message="The Apartments staff-access table is unavailable. Apply the reviewed Apartments database migration and explicitly grant access to authorized staff before using this dashboard." />;
  }
  if (!access.staff) {
    return <AccessState title="Staff access required" message="This authenticated account has not been granted Kedu Apartments access. Contact a group administrator to provision an authorized staff role." action={<Link className={styles.secondaryButton} href="/os/apartments-admin/login">Return to sign in</Link>} />;
  }
  return <ApartmentAdminDashboard staff={{ displayName: access.staff.display_name, role: access.staff.role }} />;
}
