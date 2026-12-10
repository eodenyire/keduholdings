import KeduSite from '@/components/KeduSite';

export const metadata = {
  title: 'Page not found',
  description: 'The page you requested could not be found on the Kedu Holdings website.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <KeduSite page="not-found" />;
}
