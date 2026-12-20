import { notFound, redirect } from 'next/navigation';
import KeduOsPortalClient from '../portal-client';
import { getKeduOsDemoSession } from '../../../lib/kedu-os/demo-auth';

const portals = new Set(['command', 'admin', 'workforce', 'supplier', 'customer', 'partner']);

export default async function KeduOsPortalPage({ params }) {
  const { portal } = await params;
  if (!portals.has(portal)) notFound();
  const user = await getKeduOsDemoSession();
  if (!user) redirect('/os/login');
  if (user.portal !== portal) redirect(`/os/${user.portal}`);
  return <KeduOsPortalClient user={user} portal={portal} />;
}
