import KeduSite from '@/components/KeduSite';
import { createPageMetadata } from '@/lib/siteMetadata';

export const metadata = createPageMetadata({
  title: 'Our Businesses',
  description: 'Browse Kedu Holdings businesses across property, retail, fashion, agriculture, milling, media and communications.',
  path: '/businesses',
});

export default function BusinessesPage() {
  return <KeduSite page="businesses" />;
}
