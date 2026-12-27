import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getApartmentsWorkerContext } from '@/lib/kedu-identity/apartments-staff';
import StaffAccessManager from './StaffAccessManager';
import WorkQueue from './WorkQueue';
import LegacyAccountLinker from './LegacyAccountLinker';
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
  const canCreate = Boolean(context.canCreateIdentities) || isManager;
  return <main className={styles.page}>
    <header className={styles.header}><div><p className={styles.kicker}>KEDU APARTMENTS · STAFF PORTAL</p><h1>Welcome, {context.principal.displayName}</h1><p>You are signed in with Kedu Identity. Your access is limited to the assigned properties and duties below.</p></div><nav><Link href="/OS/identity">Kedu Identity</Link></nav></header>
    {context.canOpenOperationsDashboard && <section className={styles.card}><h2>Apartments customer operations</h2><p>Review customer applications and booking requests, and manage configured inventory where your role allows.</p><p><Link href="/os/apartments-admin">Open Apartments operations dashboard</Link></p></section>}
    {canCreate && <section className={styles.card}><h2>Create a tenant or staff identity</h2><p>Create a tenant or staff account directly in Kedu Identity, or send them an invitation. Accounts are managed in one place and work across Kedu businesses.</p><p><Link href="/OS/identity">Open Kedu Identity admin</Link></p></section>}
    <section className={styles.card}><h2>Your active assignments</h2>{context.assignments.map((assignment) => <div className={styles.inviteRow} key={`${assignment.roleKey}:${assignment.scopeKey}`}><div><strong>{assignment.roleLabel}</strong><small>{assignment.scopeName}</small></div><span>{assignment.permissions.length} permitted actions</span></div>)}</section>
    <WorkQueue />
    <LegacyAccountLinker />
    {canCreate && <StaffAccessManager />}
  </main>;
}
