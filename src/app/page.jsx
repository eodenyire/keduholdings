import KeduSite from '@/components/KeduSite';
import { createPageMetadata } from '@/lib/siteMetadata';

export const metadata = {
  ...createPageMetadata({
    title: 'Kedu Holdings',
    description: 'Discover Kedu Holdings Limited, a Kenyan business group headquartered in Chala Town, Taveta, Taita Taveta County.',
    path: '/',
  }),
  title: { absolute: 'Kedu Holdings | Building businesses. Growing together.' },
};

export default function HomePage() {
  return <KeduSite page="home" />;
}
