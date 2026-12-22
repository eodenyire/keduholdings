import { redirect } from 'next/navigation';
import { getRideAuthContext, staffAllowed } from '@/lib/kedu-rides/server';
import RidesDispatchClient from './rides-dispatch-client';

export default async function KeduRidesDispatchPage() {
  const context = await getRideAuthContext();
  if (!staffAllowed(context)) redirect('/communication/admin/login?next=/os/kedu-rides-dispatch');
  return <RidesDispatchClient displayName={context.profile.full_name} />;
}
