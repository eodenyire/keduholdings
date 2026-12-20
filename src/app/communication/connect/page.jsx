import ConnectEntry from './entry';

export const metadata = {
  title: 'Kwetu Connect | Kedu Holdings',
  description: 'Customer Wi-Fi access and staff operations entry for Kwetu Connect by Kedu Holdings.',
};

export default async function ConnectPage({ searchParams }) {
  const params = await searchParams;
  const site = ['chala', 'taveta', 'wundanyi', 'voi', 'mwatate'].includes(params?.site) ? params.site : 'chala';
  return <ConnectEntry initialSite={site} initialSsid={String(params?.ssid || '').slice(0, 80)} />;
}
