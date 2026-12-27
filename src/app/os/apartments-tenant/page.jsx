import { redirect } from 'next/navigation';
import { getTenantPortalData } from '@/lib/kedu-apartments/tenant-portal';
import TenantPortal from './TenantPortal';

export const dynamic = 'force-dynamic';

export default async function ApartmentsTenantPage() {
  const result = await getTenantPortalData();
  if (result.status === 'unauthenticated') redirect('/OS/identity?next=/os/apartments-tenant');
  if (result.status !== 'ok') return <main style={{ maxWidth: 720, margin: '8rem auto', padding: 24, fontFamily: 'system-ui' }}><p style={{ color: '#7b3f00', letterSpacing: '.08em' }}>KEDU APARTMENTS</p><h1>Tenant access is not available</h1><p>{result.status === 'mfa_required' ? 'Complete Identity MFA, then return to this portal.' : 'Ask Kedu Apartments staff to confirm your invitation and active lease assignment.'}</p></main>;
  return <TenantPortal initialData={result} />;
}
