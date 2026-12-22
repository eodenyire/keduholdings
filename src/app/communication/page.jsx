import { permanentRedirect } from 'next/navigation';

export const metadata = {
  title: 'Kedu Connect | Satellite Internet & Community Wi-Fi',
  description: 'Kedu Connect services, hotspot passes, coverage towns and installation enquiries.',
};

export default function CommunicationPage() {
  permanentRedirect('/businesses/kedu-connect');
}
