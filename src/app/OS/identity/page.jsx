import IdentityPage from '../../os/identity/IdentityPage';
import { getIdentityRequestContext } from '@/lib/kedu-identity/server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Kedu Identity | Kedu OS',
  robots: { index: false, follow: false },
};

export default async function CanonicalIdentityPage() {
  const context = await getIdentityRequestContext();
  return <IdentityPage context={context} />;
}
