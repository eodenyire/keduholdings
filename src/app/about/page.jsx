import KeduSite from '@/components/KeduSite';
import { createPageMetadata } from '@/lib/siteMetadata';

export const metadata = createPageMetadata({
  title: 'About Kedu Holdings',
  description: 'Learn about Kedu Holdings Limited, its Taveta headquarters and diverse business portfolio.',
  path: '/about',
});

export default function AboutPage() {
  return <KeduSite page="about" />;
}
