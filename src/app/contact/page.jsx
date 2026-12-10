import KeduSite from '@/components/KeduSite';
import { createPageMetadata } from '@/lib/siteMetadata';

export const metadata = createPageMetadata({
  title: 'Contact Kedu Holdings',
  description: 'Call or WhatsApp Kedu Holdings on 0115036535 or send an enquiry to the team in Taveta.',
  path: '/contact',
});

export default function ContactPage() {
  return <KeduSite page="contact" />;
}
