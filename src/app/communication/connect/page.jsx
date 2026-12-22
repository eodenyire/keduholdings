import ConnectEntry from './entry';

export const metadata = {
  title: 'Kedu Connect | Kedu Holdings',
  description: 'Customer Wi-Fi access and staff operations entry for Kedu Connect by Kedu Holdings.',
};

export default async function ConnectPage({ searchParams }) {
  const params = await searchParams;
  const site = ['taveta', 'voi', 'wundanyi', 'mwatate'].includes(params?.site) ? params.site : 'taveta';
  return <ConnectEntry initialSite={site} initialSsid={String(params?.ssid || '').slice(0, 80)} />;
}
