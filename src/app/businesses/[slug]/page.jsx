import KeduSite from '@/components/KeduSite';
import { notFound, permanentRedirect } from 'next/navigation';
import { createPageMetadata } from '@/lib/siteMetadata';

const catalogue = {
  'kedu-apartments': ['Kedu Apartments | Chala Town Rooms', 'Explore Kedu Apartments single rooms in Chala Town, Taveta. View illustrative room images, register interest, request a callback, or preview a booking journey for a nightly stay or monthly rental. Availability and final terms are confirmed by Kedu.'],
  'kedu-properties': ['Kedu Properties', 'Learn about Kedu Properties and contact Kedu Holdings about property portfolio enquiries.'],
  'kedu-general-shop': ['Kedu General Shop demo storefront', 'Browse fictional groceries and household essentials, sample prices and a demo offer. Try sign-in-gated cart, delivery or collection, and no-charge checkout. No real orders or payments.'],
  'kedu-hardware': ['Kedu Hardware demo catalogue', 'Browse fictional cement, reinforcing bars, roofing and masonry samples with units, specifications, bulk tiers and sample stock. Try the sign-in-gated cart, local-only quote simulation and no-charge checkout.'],
  'kedu-agrovet': ['Kedu Agrovet demo storefront', 'Explore fictional sample agricultural-input listings and try a simulated cart and checkout. Products, prices and stock are demonstration data only; no real orders or charges.'],
  'kedu-electronics': ['Kedu Electronics', 'Kedu Electronics is enquiry-only while its product catalogue and operating details are being confirmed with Kedu.'],
  'swahili-threads': ['Swahili Threads', 'Discover Swahili Threads and contact Kedu for current collection and outlet details.'],
  'kedu-farms': ['Kedu Farms demo produce catalogue', 'Browse fictional sample produce and try a sign-in-gated, no-charge order simulation. Ask Kedu Farms separately to confirm actual crops, harvest availability, prices and supply terms.'],
  'kedu-foods': ['Kedu Foods demo menu', 'Explore a fictional full-meal menu and a delivery-led preparation-kitchen concept. Sample prices, checkout, delivery fees and Kedu Logistics tracking are simulations only; no real order or charge.'],
  'kedu-bites': ['Kedu Bites snack demo menu', 'Explore fictional groundnuts, doughnuts, chips, meat choma, kebabs, smokies and samosas with sample group rates. Delivery, Kedu Logistics tracking, sign-in and no-charge checkout are simulations only; no real order or charge.'],
  'kedu-cyber': ['Kedu Cyber demo catalogue & print portal', 'Explore illustrative cyber-service categories and sample prices for the Taveta, Mwatate, Wundanyi and Voi target areas. Sign-in, local-only file selection and payment are simulated; no real order or charge.'],
  'kedu-technologies': ['Kedu Technologies | Software & Digital Solutions', 'Explore Kedu Technologies services in software, AI, cloud, cybersecurity, data, networking, digital experiences, managed IT, technology consulting and training. Service availability is confirmed per engagement.'],
  'kedu-connect': ['Kedu Connect | Satellite Internet & Wi-Fi in Taita Taveta', 'Satellite internet setup, community Wi-Fi passes at 10 Mbps, wireless coverage and wired networking in Taveta, Wundanyi, Voi and Mwatate.'],
  'kedu-logistics': ['Kedu Logistics | Vehicle Quotes & Transport Requests', 'Request current KES quotes for tractor with trailer, Isuzu FRR, tuk-tuk and double-cabin transport. Rates and availability require confirmation; representative vehicle images are stock photos. No online payment or confirmed booking is provided.'],
  'kedu-warehouses': ['Kedu Warehouses | Planned Cold & Dry Storage in Taveta', 'Kedu is planning cold storage in Chala Town for tomatoes and other perishables, plus a dry-goods warehouse for maize, ndengu and beans. Facility details remain unconfirmed.'],
  'kedu-rides': ['Kedu Rides mobility concept', 'Preview the Kedu Rides local and scheduled Taita Taveta journey concept. Routes, vehicles, fares and bookings are illustrative; no live ride service or payment is active.'],
  'kedu-safaris': ['Kedu Safaris: Trip Planning in Taveta, Kenya', 'Plan a trip with Kedu Safaris in Taveta, Kenya. Compare flight and hotel options, organize an itinerary, and get passport or visa application guidance.'],
  'kedu-industries': ['Kedu Industries | future manufacturing concepts', 'Explore planning-stage concepts for construction inputs, workshop fabrication, cleaning products and resource recovery. No live production, products, prices or orders are confirmed.'],
  'kedu-energy': ['Kedu Energy | planned within Kedu Industries', 'Kedu Energy is a future division planned within Kedu Industries. Alternative fuels and resource-recovery ideas are concepts only; no current services or products are confirmed.'],
  'kedu-fashions': ['Kedu Fashions', 'Learn about Kedu Fashions, a fashion business in the Kedu Holdings portfolio.'],
  'kedu-brands': ['Kedu Brands | Branding, Print & Merchandise', 'Explore Kedu Brands services for uniforms, promotional merchandise, print, signage and vehicle graphics. View indicative Kenyan market references and request a tailored Kedu quote.'],
  'kedu-adverts': ['Kedu Adverts | Campaigns & Media', 'Explore illustrative Kedu Adverts campaign tiers and concept showcase, then prepare a quote, order brief or consultation request. Sample rates are not approved Kedu prices; no campaign placement, payment or booking is confirmed online.'],
  'kedu-millers': ['Kedu Millers flour & oilseed-processing concept', 'Explore illustrative Kedu Millers concepts for maize flour, multigrain porridge blends, sunflower and groundnut oil, customer-specified milling, sample wholesale pricing and simulated no-charge ordering. No plant or products are confirmed live.'],
};

const legacySlugs = ['kedu-communication', 'kwetu-connect'];

export function generateStaticParams() {
  return [...Object.keys(catalogue), ...legacySlugs].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  if (legacySlugs.includes(slug)) return { title: 'Kedu Connect', alternates: { canonical: '/businesses/kedu-connect' } };
  const item = catalogue[slug];
  if (!item) {
    return { title: 'Page not found', robots: { index: false, follow: false } };
  }
  const path = `/businesses/${slug}`;
  return createPageMetadata({ title: item[0], description: item[1], path });
}

export default async function BusinessDetailPage({ params }) {
  const { slug } = await params;
  if (legacySlugs.includes(slug)) permanentRedirect('/businesses/kedu-connect');
  if (!catalogue[slug]) notFound();
  return <KeduSite page="business" slug={slug} />;
}
