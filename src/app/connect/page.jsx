import KeduSite from '@/components/KeduSite';
import { createPageMetadata } from '@/lib/siteMetadata';

export const metadata = createPageMetadata({
  title: 'Kwetu Connect — Community Internet Planning',
  description:
    'Discover Kwetu Connect by Kedu Holdings, a community internet offering being planned for Taveta. Pilot location, availability and pricing are not yet confirmed.',
  path: '/connect',
});

export default function ConnectPage() {
  return <KeduSite page="connect" />;
}
