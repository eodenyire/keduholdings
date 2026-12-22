import { redirect } from 'next/navigation';
import Link from 'next/link';
import KeduPropertiesAdminDashboard from './dashboard';
import { getKeduPropertiesAdminContext } from '@/lib/kedu-properties/server';
import styles from '../apartments-admin/admin.module.css';

export const dynamic = 'force-dynamic';

function AccessState({ title, message }) {
  return <main className={styles.centeredPage}><section className={styles.accessCard}>
    <span className={styles.brandMark} aria-hidden="true">K</span>
    <p className={styles.eyebrow}>KEDU PROPERTIES · ADMIN</p><h1>{title}</h1><p>{message}</p>
    <Link className={styles.secondaryButton} href="/os/kedu-properties-admin/login">Return to sign in</Link>
  </section></main>;
}

export default async function KeduPropertiesAdminPage() {
  const access = await getKeduPropertiesAdminContext();
  if (!access.configured) return <AccessState title="Admin services are not configured" message="This private register needs the Supabase server and authentication configuration. No sample property records are shown." />;
  if (!access.authenticated) redirect('/os/kedu-properties-admin/login');
  if (access.reason === 'staff_access_unavailable') return <AccessState title="Admin setup is incomplete" message="The Kedu Properties staff-access table is unavailable. Apply the reviewed Kedu Properties migration and provision an authorized staff account." />;
  if (!access.staff) return <AccessState title="Staff access required" message="This signed-in account has not been granted Kedu Properties portfolio access. Ask an authorized administrator to provision it." />;
  return <KeduPropertiesAdminDashboard staff={{ displayName: access.staff.display_name, role: access.staff.role }} />;
}
