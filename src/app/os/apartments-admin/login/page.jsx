import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function ApartmentsAdminLoginPage() {
  redirect('/OS/identity?next=/os/apartments-admin');
}
