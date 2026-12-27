import IdentityPage from '../../os/identity/IdentityPage';
import { getIdentityRequestContext } from '@/lib/kedu-identity/server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Kedu Identity | Kedu OS',
  robots: { index: false, follow: false },
};

export default async function CanonicalIdentityPage({ searchParams }) {
  const [context, params] = await Promise.all([getIdentityRequestContext(), searchParams]);
  const requestedNext = typeof params?.next === 'string' ? params.next : '';
  const nextPath = ['/businesses/kedu-apartments', '/os/apartments-admin'].includes(requestedNext) ? requestedNext : '';
  return (
    <IdentityPage
      context={context}
      nextPath={nextPath}
      recoveryCallback={params?.recovery === '1'}
      recoveryError={params?.recovery_error === '1'}
      recoveryDone={params?.recovery_done === '1'}
      oauthError={params?.oauth === 'error'}
    />
  );
}
