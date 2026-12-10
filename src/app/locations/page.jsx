import KeduSite from '@/components/KeduSite';
import { createPageMetadata } from '@/lib/siteMetadata';

export const metadata = createPageMetadata({
  title: 'Locations',
  description: 'Find Kedu Holdings at its headquarters in Chala Town, Taveta, and explore the listed Swahili Threads locations.',
  path: '/locations',
});

export default function LocationsPage() {
  return <KeduSite page="locations" />;
}
