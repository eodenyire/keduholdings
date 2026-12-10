import KeduSite from '@/components/KeduSite';
import { createPageMetadata } from '@/lib/siteMetadata';

export const metadata = createPageMetadata({
  title: 'Careers',
  description: 'Contact Kedu Holdings to ask about future career opportunities across its business portfolio.',
  path: '/careers',
});

export default function CareersPage() {
  return <KeduSite page="careers" />;
}
