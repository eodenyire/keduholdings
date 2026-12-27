import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getApartmentsWorkerContext } from '@/lib/kedu-identity/apartments-staff';
import StaffAccessManager from './StaffAccessManager';
import styles from './staff.module.css';

export const dynamic = 'force-dynamic';

function State({ title, message }) {
  return <main className={styles.page}><p className={styles.kicker}>KEDU APARTMENTS · STAFF PORTAL</p><section className={styles.card}><h1>{title}</h1><p>{message}</p><p><Link href="/OS/identity">Go to Kedu Identity sign in</Link></p></section></main>;
}

export default async function ApartmentsStaffPage() {
  const context = await getApartmentsWorkerContext();
  if (context.status === 'unauthenticated') redirect('/OS/identity');
  if (context.status === 'mfa_required') return <State title="Complete your security check" message="Sign in to Kedu Identity and complete the required authenticator check before viewing Apartments access." />;
  if (context.status === 'setup_required') return <State title="Apartments access setup is pending" message="The Kedu Apartments role and property catalog has not been enabled yet. Contact the Identity administrator." />;
  if (context.status !== 'ok') return <State title="No active Apartments assignment" message="Your Kedu Identity account does not currently have an active Kedu Apartments staff role. Ask an authorized Apartments administrator to invite or assign you." />;
  const isManager = context.assignments.some((assignment) => ['apartments_admin', 'apartments_manager'].includes(assignment.roleKey));
  return <main className={styles.page}>
    <header className={styles.header}><div><p className={styles.kicker}>KEDU APARTMENTS · STAFF PORTAL</p><h1>Welcome, {context.principal.displayName}</h1><p>You are signed in with Kedu Identity. Your access is limited to the assigned properties and duties below.</p></div><nav><Link href="/OS/identity">Kedu Identity</Link></nav></header>
    <section className={styles.card}><h2>Your active assignments</h2>{context.assignments.map((assignment) => <div className={styles.inviteRow} key={`${assignment.roleKey}:${assignment.scopeKey}`}><div><strong>{assignment.roleLabel}</strong><small>{assignment.scopeName}</small></div><span>{assignment.permissions.length} permitted actions</span></div>)}</section>
    <section className={styles.card}><h2>Your work area</h2><p>Your account and scoped Apartments access are active. Work queues are being added next; until then, this portal confirms the role and property access assigned to your Identity account.</p><p>For safety, this staff portal does not expose booking customer details, payment records, or finance data unless a separate authorized workflow is implemented.</p></section>
    {isManager && <StaffAccessManager />}
  </main>;
}
