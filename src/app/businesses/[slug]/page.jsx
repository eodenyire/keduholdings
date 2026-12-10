import KeduSite from '@/components/KeduSite';
import { notFound } from 'next/navigation';
import { createPageMetadata } from '@/lib/siteMetadata';

const catalogue = {
  'kedu-apartments': ['Kedu Apartments', 'Learn about Kedu Apartments, part of the Kedu Holdings portfolio, and contact the team about property enquiries.'],
  'kedu-general-shop': ['Kedu General Shop', 'Contact Kedu General Shop for current product and service information.'],
  'kedu-hardware': ['Kedu Hardware', 'Contact Kedu Hardware for current building-supply and trade enquiries.'],
  'kedu-agrovet': ['Kedu Agrovet', 'Contact Kedu Agrovet for current agricultural-input information.'],
  'swahili-threads': ['Swahili Threads', 'Discover Swahili Threads and contact Kedu for current collection and outlet details.'],
  'kedu-cyber': ['Kedu Cyber', 'Contact Kedu for current information about Kedu Cyber services in Taveta town.'],
  'kedu-farms': ['Kedu Farms', 'Learn about Kedu Farms, with three farms noted in the group portfolio.'],
  'kedu-fashions': ['Kedu Fashions', 'Learn about Kedu Fashions, a fashion business in the Kedu Holdings portfolio.'],
  'kedu-brands': ['Kedu Brands', 'Learn about Kedu Brands, a named business in the Kedu Holdings portfolio.'],
  'kedu-adverts': ['Kedu Adverts', 'Learn about Kedu Adverts, a named business in the Kedu Holdings portfolio.'],
  'kedu-communication': ['Kedu Communication', 'Learn about Kedu Communication, a named business in the Kedu Holdings portfolio.'],
  'kedu-millers': ['Kedu Millers', 'Learn about Kedu Millers and contact Kedu for current business enquiries.'],
};

export function generateStaticParams() {
  return Object.keys(catalogue).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const item = catalogue[slug];
  if (!item) {
    return { title: 'Page not found', robots: { index: false, follow: false } };
  }
  const path = `/businesses/${slug}`;
  return createPageMetadata({ title: item[0], description: item[1], path });
}

export default async function BusinessDetailPage({ params }) {
  const { slug } = await params;
  if (!catalogue[slug]) notFound();
  return <KeduSite page="business" slug={slug} />;
}
