'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import KeduStorefront from './KeduStorefront';
import KeduElectronics from './KeduElectronics';
import KeduFarms from './KeduFarms';
import KeduAgrovet from './KeduAgrovet';
import KeduGeneralShop from './KeduGeneralShop';
import KeduHardware from './KeduHardware';
import KeduApartmentsExperience from './KeduApartmentsExperience';
import KeduRidesExperience from './KeduRidesExperience';
import KeduFoodsExperience from './KeduFoods';
import KeduBitesExperience from './KeduBites';
import KeduCyber from './KeduCyber';
import KeduIndustries from './KeduIndustries';
import KeduMillers from './KeduMillers';
import KeduBrands from './KeduBrands';
import KeduAdvertsExperience from './KeduAdvertsExperience';
import KeduLogisticsExperience from './KeduLogisticsExperience';
import KeduWarehousesExperience from './KeduWarehousesExperience';
import KeduSafarisExperience from './KeduSafarisExperience';
import KeduTechnologiesExperience from './KeduTechnologiesExperience';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Building2, Check, Compass, Factory, Flower2, Globe2,
  Leaf, Menu, MapPin, MessageCircle, Monitor, Phone,
  ShoppingBag, Sparkles, Store, Truck, Utensils, Warehouse, Wheat, Wifi, X, Zap,
} from 'lucide-react';

const phoneDisplay = '0115 036 535';
const whatsappNumber = '254115036535';
const waLink = `https://wa.me/${whatsappNumber}`;

const businesses = [
  { slug: 'kedu-apartments', name: 'Kedu Apartments', division: 'Properties & hospitality', icon: Building2, summary: 'Browse six furnished apartments, about 10 Chala rooms, 18 Taveta bedsitters, 10 Half London rooms and illustrative short stays across six named towns.', detail: 'Explore the owner-provided rental counts and two monthly rents, view schematic inside/outside galleries, and preview monthly-rent or short-stay totals. Exact unit addresses, photographs, live availability and unprovided rates are not verified. Sign-in, booking and M-PESA are demo simulations only.', image: '/images/hero-taveta.webp', imageAlt: 'Warm morning over a green East African landscape', label: 'Property', stage: 'Illustrative listings · simulated booking only' },
  { slug: 'kedu-properties', name: 'Kedu Properties', division: 'Properties & hospitality', icon: Building2, summary: 'Property ownership, rental and real-estate development within the wider portfolio.', detail: 'Kedu Properties is identified as the group’s broader property line. Specific assets, services and operating status are confirmed directly; availability and rental terms are not published here.', image: '/images/hero-taveta.webp', imageAlt: 'Illustrative landscape near Taveta', label: 'Property', stage: 'Portfolio details to be confirmed' },
  { slug: 'kedu-general-shop', name: 'Kedu General Shop', division: 'Retail & trade', icon: Store, summary: 'Browse a fictional catalogue of groceries and household essentials, with a sample offer and simulated order journey.', detail: 'An illustrative demo storefront with fictional pantry staples, cooking and household listings, sample pack sizes, prices, stock counts and one sample offer.', image: '/images/general-shop-demo-store.webp', imageAlt: 'Generated illustrative interior of a fictional neighbourhood general shop', label: 'Retail', stage: 'Demo catalogue · fictional sample data' },
  { slug: 'kedu-hardware', name: 'Kedu Hardware', division: 'Retail & trade', icon: Building2, summary: 'Browse a fictional building-materials catalogue with cement, reinforcing bars, roofing and masonry supplies.', detail: 'An illustrative demo catalogue with fictional product descriptions, sample dimensions and units, prices, stock counts and bulk price tiers. Try the sign-in-gated cart, delivery or collection, and a simulated quote preview.', image: '/images/hardware-demo-yard.webp', imageAlt: 'Generated illustrative building-materials yard with blank cement sacks and bundles of steel reinforcing bars', label: 'Trade', stage: 'Demo catalogue · fictional sample data' },
  { slug: 'kedu-agrovet', name: 'Kedu Agrovet', division: 'Retail & trade', icon: Leaf, summary: 'Browse a fictional catalogue of agricultural inputs and test a simulated customer order journey.', detail: 'An illustrative demo storefront with fictional seeds, crop-nutrition and animal-health listings, sample pack sizes, prices and stock counts.', image: '/images/agrovet-demo-store.webp', imageAlt: 'Generated illustrative demo scene of an agricultural supply shop', label: 'Agriculture', stage: 'Demo catalogue · fictional sample data' },
  { slug: 'kedu-electronics', name: 'Kedu Electronics', division: 'Retail & trade', icon: Monitor, summary: 'Browse a fictional electronics catalogue and try a sign-in-gated sample order with Kedu Logistics demo tracking.', detail: 'Explore generated, unbranded device imagery and sample phones, laptops, televisions and audio products. Specifications, prices, stock, colours and warranty examples are fictional; checkout and logistics tracking are browser-only simulations.', image: '/images/electronics-demo-showroom.webp', imageAlt: 'Generated illustrative consumer-electronics showroom with an unbranded television, laptop and smartphone', label: 'Technology', stage: 'Demo catalogue · fictional sample data' },
  { slug: 'swahili-threads', name: 'Swahili Threads', division: 'Fashion & lifestyle', icon: ShoppingBag, summary: 'A fashion label with locations listed in Taveta Town, Nairobi, Utawala, Kyaole, Voi and Mombasa.', detail: 'Discover Swahili Threads, Kedu’s fashion retail line. Contact the team for current collections and verified outlet details; online checkout is not yet available.', image: '/images/fashion.webp', imageAlt: 'Illustrative fashion display in a boutique', label: 'Fashion' },
  { slug: 'kedu-fashions', name: 'Kedu Fashions', division: 'Fashion & lifestyle', icon: ShoppingBag, summary: 'A fashion business complementing the Swahili Threads portfolio.', detail: 'Kedu Fashions is a complementary fashion line within the Kedu group. Brand positioning, product ranges and availability will be shared as they are confirmed.', image: '/images/fashion.webp', imageAlt: 'Fashion garments displayed in a light-filled boutique', label: 'Fashion' },
  { slug: 'kedu-farms', name: 'Kedu Farms', division: 'Agriculture & food', icon: Flower2, summary: 'Browse a fictional produce catalogue to try a sample order, then ask Kedu to confirm what the three portfolio farms actually have available.', detail: 'The sample catalogue demonstrates public produce browsing, a sign-in-gated cart and simulated no-charge checkout. Crops, prices, quantities, stock, images and sample fulfilment options are fictional; verified farm and harvest information remains available only by direct enquiry.', image: '/images/agriculture.webp', imageAlt: 'Illustrative crops in an agricultural landscape', label: 'Farming', stage: 'Fictional demo catalogue · ask about actual availability' },
  { slug: 'kedu-foods', name: 'Kedu Foods', division: 'Agriculture & food', icon: Wheat, summary: 'A delivery-led full-meal preparation concept with small dine-in corners and Kedu Logistics fulfilment.', detail: 'Preview a clearly fictional full-meal menu, sample prices and browser-only checkout. The preparation-hub model, small seating concept, delivery planning areas and Kedu Logistics handoff are explained on the page; no kitchen, menu, price or live coverage is confirmed.', image: '/images/kedu-foods-pilau.webp', imageAlt: 'Illustrative stock photograph of a pilau-style meal; not a verified Kedu Foods product', label: 'Full meals', stage: 'Demo meal menu · fictional sample data' },
  { slug: 'kedu-bites', name: 'Kedu Bites', division: 'Agriculture & food', icon: Utensils, summary: 'A snack-only concept for groundnuts, doughnuts, chips, meat choma, kebabs, smokies and samosas, with planned group supplies and delivery.', detail: 'Explore a fictional snack menu and group-supply examples for schools, hospitals, workplaces, towns and homes. Kedu Bites is distinct from Kedu Foods, which focuses on complete meal plates. No joint, live menu, price, stock or delivery coverage is confirmed; checkout and Kedu Logistics tracking are simulations only.', image: '/images/agriculture.webp', imageAlt: 'Illustrative agricultural landscape used as a portfolio backdrop, not a Kedu Bites premises', label: 'Snacks', stage: 'Fictional snack menu · demo ordering only' },
  { slug: 'kedu-millers', name: 'Kedu Millers', division: 'Agriculture & food', icon: Factory, summary: 'Explore grain milling, packaged flour concepts, customer-specified milling and sunflower or groundnut oilseed processing.', detail: 'The concept storefront covers maize flour for ugali and other household uses, chapati and porridge flour ideas, sample multi-grain blends, customer-specified milling, and oilseed pressing. All products, formulations, prices, plant details, capacity and availability remain illustrative or unverified.', image: '/images/agriculture.webp', imageAlt: 'Illustrative agricultural landscape; not a Kedu Millers plant or product photo', label: 'Milling', stage: 'Concept storefront · sample catalogue and simulated ordering' },
  { slug: 'kedu-cyber', name: 'Kedu Cyber', division: 'Technology & communications', icon: Zap, summary: 'Explore a sample cyber-service catalogue, price guide, design mock-ups and print-portal demo for Taveta, Mwatate, Wundanyi and Voi.', detail: 'Kedu Cyber is a named Kedu portfolio business. This page demonstrates a customer-facing service and price catalogue with a sign-in-gated document-upload and payment journey. Branches, actual prices, opening hours, live service availability and collection arrangements have not been confirmed.', image: '/images/kedu-cyber-printing-stock.jpg', imageAlt: 'Illustrative stock photo of a worker using an office printer; not Kedu staff or premises', label: 'Cyber services', stage: 'Illustrative service catalogue · branches and rates unconfirmed' },
  { slug: 'kedu-technologies', name: 'Kedu Technologies', division: 'Technology & digital solutions', icon: Monitor, summary: 'Software, AI and automation, cloud, cybersecurity, data and analytics, networking, digital experiences, managed IT, consulting and training for individuals, businesses and institutions.', detail: 'Kedu Technologies is the technology, software and digital solutions business of Kedu Holdings. It designs, builds, deploys, integrates, maintains and supports technology solutions for individuals, small businesses, enterprises and institutions. Quadritech remains a separate technology venture; it is not another name for Kedu Technologies.', image: '/images/kedu-technologies-digital-solutions.webp', imageAlt: 'Illustrative digital transformation artwork representing AI, cloud infrastructure and cybersecurity; not Kedu staff or offices', label: 'Digital solutions', stage: 'Ten service divisions · scope and availability confirmed per engagement' },
  { slug: 'kedu-communication', name: 'Kedu Communication', division: 'Technology & communications', icon: MessageCircle, summary: 'Telecommunications and internet connectivity within the wider group.', detail: 'Kedu Communication is part of the group’s technology and communications portfolio. Service details can be confirmed by contacting Kedu Holdings.', image: '/images/hero-taveta.webp', imageAlt: 'East African landscape at sunrise', label: 'Communications' },
  { slug: 'kwetu-connect', name: 'Kwetu Connect', division: 'Technology & communications', icon: Wifi, summary: 'A community internet product in planning, with a measured Taveta pilot under consideration.', detail: 'Kwetu Connect is Kedu Communication’s proposed community-connectivity product. It is in planning; any pilot location, approvals, packages, pricing and start date will be shared only after the required service, network and upstream checks are complete.', image: '/images/hero-taveta.webp', imageAlt: 'Illustrative landscape in the Taveta region', label: 'Product brand', href: '/connect' },
  { slug: 'kedu-brands', name: 'Kedu Brands', division: 'Media & branding', icon: Sparkles, summary: 'Branding for team uniforms, promotional merchandise, business print, signage and vehicle graphics.', detail: 'Kedu Brands is ready to discuss branding jobs, with shops and equipment available as shared by Kedu. Browse service options, an illustrative Kenyan price guide and sample visual concepts, then prepare a quote request. Final Kedu pricing, materials and production timing are confirmed per job.', image: '/images/kedu-cyber-printing-stock.jpg', imageAlt: 'Illustrative stock photograph of print production; not Kedu Brands equipment, staff or premises', label: 'Branding', stage: 'Branding enquiries open · final quote required' },
  { slug: 'kedu-adverts', name: 'Kedu Adverts', division: 'Media & branding', icon: Globe2, summary: 'Explore illustrative campaign tiers and concept work, then prepare a quote, order brief or consultation request.', detail: 'Kedu Adverts is a named portfolio business. This page demonstrates how its campaign packages, portfolio showcase and customer request journey could work. Sample prices, campaign visuals, past client work and media placements are not verified; all final scope, rates and availability require confirmation by Kedu.', image: '/images/hero-taveta.webp', imageAlt: 'Illustrative landscape near Taveta; no advertising placement is represented', label: 'Advertising', stage: 'Prototype rate card · sample prices only · requests require confirmation' },
  { slug: 'kedu-logistics', name: 'Kedu Logistics', division: 'Logistics & mobility', icon: Truck, summary: 'Request current quotes for tractor with trailer, Isuzu FRR, tuk-tuk and double-cabin transport enquiries.', detail: 'Kedu Logistics is a named portfolio line. This page helps customers request a written quote for four vehicle categories. Fleet ownership, routes, rates, availability and operating status are not independently confirmed; all details must be agreed directly with Kedu.', image: '/images/logistics/tractor-trailer.webp', imageAlt: 'Representative stock image of a semi-trailer truck; not a verified Kedu vehicle', label: 'Logistics', stage: 'Quote request only · rates & availability require confirmation' },
  { slug: 'kedu-warehouses', name: 'Kedu Warehouses', division: 'Logistics & mobility', icon: Warehouse, summary: 'Planned Chala Town cold storage for tomatoes and perishables, alongside a dry-goods warehouse concept for maize, ndengu and beans.', detail: 'Kedu is establishing cold storage in Chala Town for tomatoes and other perishable goods. A separate large dry-goods warehouse is planned for maize, ndengu and beans, with the intended role of holding surplus supply for later sale as demand changes.', image: '/images/hero-taveta.webp', imageAlt: 'Illustrative landscape near Taveta', label: 'Warehousing', stage: 'Planned facilities · operating details to be confirmed' },
  { slug: 'kedu-rides', name: 'Kedu Rides', division: 'Logistics & mobility', icon: Truck, summary: 'A Taita Taveta-first mobility concept for landmark-based local pickups and scheduled town-to-town journeys.', detail: 'Explore a customer ride simulator and connected operations preview. Routes, vehicles, fares, drivers, ETAs and availability are sample data only; Kedu Rides is not accepting live ride requests.', image: '/images/hero-taveta.webp', imageAlt: 'Illustrative landscape near Taveta; no Kedu fleet is represented', label: 'Mobility', stage: 'Planning concept · no live rides or dispatch' },
  { slug: 'kedu-safaris', name: 'Kedu Safaris', division: 'Tourism', icon: Compass, summary: 'Plan trips, holidays and safaris with flight, hotel, itinerary and travel-document assistance.', detail: 'Kedu Safaris helps travelers compare flight and hotel options, coordinate bookings after the customer approves the terms, and organize itineraries. The team can also guide travelers to official passport, visa, entry, and travel-health information.', image: '/images/hero-taveta.webp', imageAlt: 'Illustrative landscape in the Taveta region', label: 'Tourism', stage: 'Trip planning and booking assistance · request current options' },
  { slug: 'kedu-industries', name: 'Kedu Industries', division: 'Industry & energy', icon: Factory, summary: 'Explore Kedu’s future manufacturing vision across construction materials and equipment, workshop fabrication, household cleaning products and resource-recovery concepts.', detail: 'Kedu Industries is a planning-stage portfolio line. These are intended areas to explore; no manufacturing site, production line, equipment, capacity, specifications, certifications, prices or active operations are confirmed. Kedu Energy is planned as a future division within Industries.', image: '/images/kedu-industries-fabrication.webp', imageAlt: 'Illustrative stock photo of welders in an unrelated workshop; not Kedu premises or staff', label: 'Manufacturing', stage: 'Planning-stage manufacturing vision · no live products or operations' },
  { slug: 'kedu-energy', name: 'Kedu Energy', division: 'Industry & energy', icon: Zap, summary: 'A future energy division planned within Kedu Industries, exploring alternative-fuel and resource-recovery concepts.', detail: 'Kedu Energy is planned to emerge from Kedu Industries. No fuel products, processing, energy services, pricing, approvals or operating status are confirmed. Any future products or environmental claims will require appropriate technical and performance evidence.', image: '/images/kedu-industries-material-recovery.webp', imageAlt: 'Illustrative stock photo of recycled plastic material; not Kedu material or operations', label: 'Future division', stage: 'Planned within Kedu Industries · details unconfirmed' },
];

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/businesses', label: 'Businesses' },
  { to: '/locations', label: 'Locations' },
  { to: '/careers', label: 'Careers' },
  { to: '/contact', label: 'Contact' },
  { to: '/os', label: 'Kedu OS' },
];

function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = () => setOpen(false);
  const isTechnologiesPage = pathname.startsWith('/businesses/kedu-technologies');
  const portalHref = isTechnologiesPage ? '#tech-client-portal' : '/os/login';
  const portalLabel = isTechnologiesPage ? 'Client portal · planned' : 'Portal sign in';
  return <>
    <div className="topline"><div className="wrap topline-inner"><span>ROOTED IN TAITA. BUILDING FOR WHAT’S NEXT.</span><a href={`tel:+${whatsappNumber}`}><Phone size={13} /> <span>Call Kedu</span></a></div></div>
    <header className="site-header">
      <div className="wrap header-inner">
        <Link className="brand" href="/" onClick={close} aria-label="Kedu Holdings home">
          <span className="brand-mark" aria-hidden="true"><span>K</span></span>
          <span className="brand-name">KEDU<span>HOLDINGS</span></span>
        </Link>
        <nav className={`main-nav ${open ? 'nav-open' : ''}`} aria-label="Main navigation">
          {navItems.map(item => <Link key={item.to} href={item.to} className={(item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)) ? 'active' : ''} onClick={close}>{item.label}</Link>)}
          <Link className="nav-mobile-cta" href={portalHref} onClick={close}>{portalLabel} <ArrowUpRight size={16} /></Link>
        </nav>
        <Link className="button button-navy header-cta" href={portalHref}>{portalLabel} <ArrowUpRight size={16} /></Link>
        <button className="menu-toggle" type="button" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
    </header>
    {open && <button className="nav-scrim" aria-label="Close navigation menu" onClick={close} />}
  </>;
}

function SiteFooter() {
  return <footer className="site-footer">
    <div className="wrap footer-main">
      <div className="footer-brand-col">
        <Link className="brand brand-light" href="/" aria-label="Kedu Holdings home"><span className="brand-mark" aria-hidden="true"><span>K</span></span><span className="brand-name">KEDU<span>HOLDINGS</span></span></Link>
        <p>A growing Kenyan business group rooted in Taveta, spanning property, trade, food, fashion, technology, communications, media, logistics, tourism, industry and energy.</p>
        <a className="footer-phone" href={`tel:+${whatsappNumber}`}><Phone size={15} /> {phoneDisplay}</a>
      </div>
      <div><h3>Explore</h3><Link href="/about">About Kedu</Link><Link href="/businesses">Our businesses</Link><Link href="/locations">Locations</Link><Link href="/careers">Careers</Link><Link href="/os">Kedu OS portals</Link></div>
      <div><h3>Discover</h3><Link href="/businesses/swahili-threads">Swahili Threads</Link><Link href="/businesses/kedu-apartments">Kedu Apartments</Link><Link href="/businesses/kedu-farms">Kedu Farms</Link><Link href="/businesses/kedu-millers">Kedu Millers</Link><Link href="/connect">Kwetu Connect</Link></div>
      <div className="footer-contact"><h3>Start a conversation</h3><p>For customer, supplier and partnership enquiries, reach the Kedu team directly.</p><a className="footer-wa" href={waLink} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp Kedu <ArrowUpRight size={15} /></a></div>
    </div>
    <div className="wrap footer-bottom"><span>© {new Date().getFullYear()} Kedu Holdings Limited</span><span>Chala Town · Taveta · Taita Taveta, Kenya</span><span className="footer-note">A Kedu group company</span></div>
  </footer>;
}

function PageShell({ children }) {
  return <><SiteHeader /><main>{children}</main><SiteFooter /></>;
}

function Eyebrow({ children, light = false }) { return <div className={`eyebrow ${light ? 'eyebrow-light' : ''}`}><span />{children}</div>; }
function SectionTitle({ eyebrow, title, text, light = false, action }) {
  return <div className={`section-title ${light ? 'section-title-light' : ''}`}>
    <div>{eyebrow && <Eyebrow light={light}>{eyebrow}</Eyebrow>}<h2>{title}</h2>{text && <p>{text}</p>}</div>
    {action}
  </div>;
}
function PrimaryLink({ href, children, light = false }) { return <Link className={`text-link ${light ? 'text-link-light' : ''}`} href={href}>{children}<ArrowUpRight size={17} /></Link>; }
function BusinessCard({ business, featured = false }) {
  const Icon = business.icon;
  return <Link className={`business-card ${featured ? 'business-card-featured' : ''}`} href={business.href || `/businesses/${business.slug}`}>
    <div className="business-card-image"><Image src={business.image} alt={business.imageAlt} fill sizes="(max-width: 760px) 100vw, 33vw" /><span className="business-card-label">Illustrative image</span><span className="card-arrow"><ArrowUpRight size={17} /></span></div>
    <div className="business-card-copy"><div className="card-icon"><Icon size={19} strokeWidth={1.65} /></div><span className="business-division">{business.division}</span><h3>{business.name}</h3>{business.stage && <span className="business-stage">{business.stage}</span>}<p>{business.summary}</p><span className="card-discover">Discover <ArrowRight size={14} /></span></div>
  </Link>;
}

function HomePage() {
  const featured = ['swahili-threads', 'kedu-apartments', 'kedu-hardware', 'kedu-farms'].map((slug) => businesses.find((business) => business.slug === slug)).filter(Boolean);
  return <>
    <section className="hero">
      <div className="hero-bg" aria-hidden="true"><Image src="/images/hero-taveta.webp" alt="" fill priority sizes="100vw" /></div>
      <div className="hero-overlay" />
      <div className="wrap hero-inner">
        <Eyebrow light>A DIVERSIFIED KENYAN BUSINESS GROUP</Eyebrow>
        <h1>Rooted in Taita.<br /><em>Growing beyond</em><br />boundaries.</h1>
        <p className="hero-copy">A growing Kenyan group building across trade, agriculture and food, fashion, property, technology, media, logistics, tourism, industry and energy.</p>
        <div className="hero-actions"><Link className="button button-gold" href="/businesses">Explore our businesses <ArrowRight size={17} /></Link><Link className="button button-outline-light" href="/about">Discover Kedu</Link></div>
        <div className="hero-location"><MapPin size={15} /><span>Chala Town · Taveta · Kenya</span></div>
      </div>
      <div className="hero-caption"><span>01 / 06</span><span>Illustrative regional landscape</span><span className="caption-rule" /></div>
    </section>

    <section className="intro-strip"><div className="wrap intro-grid"><p className="intro-overline">ONE GROUP.<br />MANY POSSIBILITIES.</p><p className="intro-text">Kedu Holdings brings together independent businesses with a shared ambition: build enduring enterprises and create value for the communities we serve.</p><Link className="round-link" href="/about" aria-label="Read about Kedu"><ArrowDownRight size={21} /></Link></div></section>

    <section className="section portfolio-section"><div className="wrap">
      <SectionTitle eyebrow="OUR PORTFOLIO" title="A diverse group,\nconnected by purpose." text="Explore the businesses and brands that make up the Kedu ecosystem." action={<PrimaryLink href="/businesses">View all businesses</PrimaryLink>} />
      <div className="division-grid">
        <Link className="division-card division-property" href="/businesses#properties-hospitality"><span className="division-no">01</span><Building2 size={22} /><h3>Properties &<br />Hospitality</h3><span className="division-count">Apartments · Properties</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-retail" href="/businesses#retail-trade"><span className="division-no">02</span><Store size={22} /><h3>Retail &<br />Trade</h3><span className="division-count">Shop · Hardware · Agrovet · Electronics</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-fashion" href="/businesses#fashion-lifestyle"><span className="division-no">03</span><ShoppingBag size={22} /><h3>Fashion &<br />Lifestyle</h3><span className="division-count">Swahili Threads · Kedu Fashions</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-agri" href="/businesses#agriculture-food"><span className="division-no">04</span><Leaf size={22} /><h3>Agriculture &<br />Food</h3><span className="division-count">Farms · Foods · Bites · Millers</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-media" href="/businesses#technology-communications"><span className="division-no">05</span><Wifi size={22} /><h3>Technology &<br />Communications</h3><span className="division-count">Technologies · Cyber · Communication · Kwetu Connect</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-retail" href="/businesses#media-branding"><span className="division-no">06</span><Sparkles size={22} /><h3>Media &<br />Branding</h3><span className="division-count">Kedu Brands · Kedu Adverts</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-agri" href="/businesses#logistics-mobility"><span className="division-no">07</span><Truck size={22} /><h3>Logistics &<br />Mobility</h3><span className="division-count">Logistics · Warehouses · Rides</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-fashion" href="/businesses#tourism"><span className="division-no">08</span><Compass size={22} /><h3>Tourism</h3><span className="division-count">Kedu Safaris</span><ArrowUpRight className="division-arrow" size={18} /></Link>
        <Link className="division-card division-industry" href="/businesses#industry-energy"><span className="division-no">09</span><Factory size={22} /><h3>Industry &<br />Energy</h3><span className="division-count">Industries · Energy</span><ArrowUpRight className="division-arrow" size={18} /></Link>
      </div>
    </div></section>

    <section className="section featured-section"><div className="wrap">
      <SectionTitle eyebrow="MEET THE BUSINESSES" title="Local roots. Forward motion." text="From everyday essentials to agriculture and fashion, each Kedu business serves a distinct need." action={<PrimaryLink href="/businesses">Browse the portfolio</PrimaryLink>} />
      <div className="featured-grid">{featured.map((business, i) => <BusinessCard key={business.slug} business={business} featured={i === 0} />)}</div>
    </div></section>

    <section className="facts-band"><div className="wrap facts-grid"><div className="facts-heading"><Eyebrow light>BUILT FROM THE GROUND UP</Eyebrow><h2>Enterprise with<br /><em>a sense of place.</em></h2></div><div className="fact"><strong>02</strong><span>apartment properties<br />in the portfolio</span></div><div className="fact"><strong>03</strong><span>farms growing<br />the Kedu story</span></div><div className="fact"><strong>01</strong><span>group, united by<br />a shared ambition</span></div></div></section>

    <section className="section story-section"><div className="wrap story-grid"><div className="story-image"><Image src="/images/agriculture.webp" alt="Illustrative cultivated field" fill sizes="(max-width: 760px) 100vw, 50vw" /><div className="image-note"><span>ILLUSTRATIVE IMAGE</span><span>REPRESENTATIVE PORTFOLIO IMAGERY</span></div></div><div className="story-copy"><Eyebrow>OUR STORY</Eyebrow><h2>Building with<br />community in mind.</h2><p>Kedu is growing from its roots in Taveta, bringing together businesses that serve customers, create opportunity and contribute to a stronger local economy.</p><p>We believe lasting growth comes from doing the fundamentals well: serving people, building trust and reinvesting in the places we call home.</p><PrimaryLink href="/about">Get to know Kedu</PrimaryLink></div></div></section>

    <section className="section locations-preview"><div className="wrap locations-preview-grid"><div><Eyebrow>WHERE WE ARE</Eyebrow><h2>From Taveta,<br />across the region.</h2><p>Kedu Holdings is headquartered in Chala Town, Taveta. Swahili Threads locations are listed in Taveta Town, Nairobi, Utawala, Kyaole, Voi and Mombasa.</p><PrimaryLink href="/locations">Explore our locations</PrimaryLink></div><div className="map-panel"><div className="map-lines" /><span className="map-note">SCHEMATIC · NOT TO SCALE</span><span className="map-label map-taveta"><i /> TAVETA <small>HEAD OFFICE</small></span><span className="map-label map-nairobi"><i /> NAIROBI</span><span className="map-label map-voi"><i /> VOI</span><span className="map-label map-mombasa"><i /> MOMBASA</span><div className="map-ornament">KENYA<br /><span>°</span></div></div></div></section>

    <ContactBand />
  </>;
}

function AboutPage() {
  return <><PageHero eyebrow="ABOUT KEDU" title={<>Rooted in Taita.<br /><em>Growing beyond boundaries.</em></>} text="A Kenyan business group with a local foundation and a long-term view." image="/images/hero-taveta.webp" />
    <section className="section about-body"><div className="wrap about-grid"><div><Eyebrow>WHO WE ARE</Eyebrow><h2>One group.<br />Many opportunities.</h2></div><div className="about-copy"><p className="lead">Kedu Holdings Limited is a diversified Kenyan business group headquartered in Chala Town, Taveta, Taita Taveta County.</p><p>Kedu’s named portfolio spans property, retail, fashion, agriculture and food, technology and communications, media, logistics, tourism, industry and energy. Some of these are longer-term portfolio lines; their legal and operating status is not implied by being listed here.</p><p>From its Taveta roots, Kedu is building a platform for steady, sustainable growth. Each business line has its own customers, services and readiness.</p><div className="about-callout"><span>“</span><p>Our businesses. One ecosystem.</p></div></div></div></section>
    <section className="about-values"><div className="wrap"><SectionTitle eyebrow="OUR PORTFOLIO" title="Businesses across\nessential sectors." text="The directory lists 23 named Kedu business lines across nine sectors. Kwetu Connect is shown separately as a Kedu Communication product brand." /><div className="value-grid"><div><span>01</span><h3>Properties & hospitality</h3><p>Kedu Apartments · Kedu Properties</p></div><div><span>02</span><h3>Retail & trade</h3><p>Kedu General Shop · Kedu Hardware · Kedu Agrovet · Kedu Electronics</p></div><div><span>03</span><h3>Fashion & lifestyle</h3><p>Swahili Threads · Kedu Fashions</p></div><div><span>04</span><h3>Agriculture & food</h3><p>Kedu Farms · Kedu Foods · Kedu Bites · Kedu Millers</p></div><div><span>05</span><h3>Technology & communications</h3><p>Kedu Technologies · Kedu Cyber · Kedu Communication · Kwetu Connect (product brand)</p></div><div><span>06</span><h3>Media & branding</h3><p>Kedu Brands · Kedu Adverts</p></div><div><span>07</span><h3>Logistics & mobility</h3><p>Kedu Logistics · Kedu Warehouses · Kedu Rides</p></div><div><span>08</span><h3>Tourism</h3><p>Kedu Safaris</p></div><div><span>09</span><h3>Industry & energy</h3><p>Kedu Industries · Kedu Energy</p></div></div></div></section>
    <div className="section about-portfolio-cta"><div className="wrap about-cta-box"><div><Eyebrow light>OUR BUSINESS PORTFOLIO</Eyebrow><h2>Discover what we’re building.</h2></div><Link className="button button-gold" href="/businesses">Explore the businesses <ArrowRight size={17} /></Link></div></div>
  </>;
}

function PageHero({ eyebrow, title, text, image }) {
  return <section className="page-hero"><div className="page-hero-image" aria-hidden="true"><Image src={image} alt="" fill sizes="100vw" priority /></div><span className="image-disclosure">Illustrative image</span><div className="page-hero-shade" /><div className="wrap page-hero-inner"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>{eyebrow}</span></div><Eyebrow light>{eyebrow}</Eyebrow><h1>{title}</h1>{text && <p>{text}</p>}</div></section>;
}

function BusinessesPage() {
  const divisions = [...new Set(businesses.map(b => b.division))];
  return <><PageHero eyebrow="OUR BUSINESSES" title={<>One group.<br /><em>Multiple opportunities.</em></>} text="Explore Kedu’s named business lines and brands across nine sectors." image="/images/fashion.webp" />
    <section className="section directory-section"><div className="wrap"><div className="directory-intro"><div><Eyebrow>THE KEDU PORTFOLIO</Eyebrow><h2>Built to serve<br />different needs.</h2></div><p>The directory lists 23 named Kedu business lines; Kwetu Connect is a product brand within Kedu Communication. Some portfolio lines are longer-term opportunities. Listing a line does not imply that it is a separate legal entity or currently operating; service scope and status should be confirmed with Kedu.</p></div>{divisions.map((division, idx) => <div className="directory-group" id={division.toLowerCase().replace(/\s*&\s*/g, '-').replace(/\s+/g, '-')} key={division}><div className="directory-group-title"><span>{String(idx + 1).padStart(2, '0')}</span><h3>{division}</h3><i /></div><div className="directory-grid">{businesses.filter(b => b.division === division).map(b => <BusinessCard key={b.slug} business={b} />)}</div></div>)}</div></section>
    <ContactBand />
  </>;
}

function BusinessPage({ slug }) {
  const business = businesses.find(item => item.slug === slug);
  if (!business) return <NotFoundPage />;
  const Icon = business.icon;
  const isAgrovetDemo = slug === 'kedu-agrovet';
  const isGeneralShopDemo = slug === 'kedu-general-shop';
  const isHardwareDemo = slug === 'kedu-hardware';
  const isElectronicsDemo = slug === 'kedu-electronics';
  const isApartmentsDemo = slug === 'kedu-apartments';
  const isRidesDemo = slug === 'kedu-rides';
  const isFoodsDemo = slug === 'kedu-foods';
  const isBitesDemo = slug === 'kedu-bites';
  const isFarmsDemo = slug === 'kedu-farms';
  const isMillersDemo = slug === 'kedu-millers';
  const isCyberDemo = slug === 'kedu-cyber';
  const isBrandsExperience = slug === 'kedu-brands';
  const isAdvertsExperience = slug === 'kedu-adverts';
  const isIndustriesConcept = slug === 'kedu-industries';
  const isLogisticsExperience = slug === 'kedu-logistics';
  const isWarehousesExperience = slug === 'kedu-warehouses';
  const isSafarisExperience = slug === 'kedu-safaris';
  const isTechnologiesExperience = slug === 'kedu-technologies';
  const isCatalogueDemo = isAgrovetDemo || isGeneralShopDemo || isHardwareDemo || isElectronicsDemo || isFoodsDemo || isBitesDemo || isFarmsDemo || isMillersDemo;
  const hasInteractiveDemo = isCatalogueDemo || isApartmentsDemo || isRidesDemo || isCyberDemo;
  const message = encodeURIComponent(`Hello Kedu Holdings, I’d like to enquire about ${business.name}.`);
  const buildWarehouseEnquiryHref = (facility, commodity) => `${waLink}?text=${encodeURIComponent(`Hello Kedu Holdings. I’m making an enquiry only; this is not a booking or storage reservation.\nFacility: ${facility}\nCommodity: ${commodity}\nApproximate quantity and unit: [e.g. 500 kg / 20 crates / 10 bags]\nPreferred arrival date or window: [date]\nExpected storage period: [if known]\nCurrent commodity location: [town/area]\nPlease confirm whether Kedu is reviewing enquiries for this planned service.`)}`;
  const warehouseEnquiryHrefs = isWarehousesExperience ? {
    cold: buildWarehouseEnquiryHref('planned cold storage in Chala Town', '[tomatoes / another perishable — please specify]'),
    dry: buildWarehouseEnquiryHref('planned dry-goods storage', '[maize / ndengu (green grams) / beans / other — please specify]'),
  } : null;
  return <>
    <section className="business-detail-hero">
      <div className="business-detail-photo"><Image src={business.image} alt={business.imageAlt} fill sizes="100vw" /><span className="image-disclosure">Illustrative image</span></div>
      <div className="wrap business-detail-inner">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/businesses">Businesses</Link><span>/</span><span>{business.name}</span></div>
        <div className="detail-panel">
          <span className="detail-icon"><Icon size={24} /></span><Eyebrow>{business.division}</Eyebrow><h1>{business.name}</h1><p className="lead">{business.summary}</p>{business.stage && <div className="business-stage">{business.stage}</div>}
          <div className="detail-actions">
            {isTechnologiesExperience ? <a className="button button-navy" href="#tech-services">Explore services <ArrowUpRight size={16} /></a> : isIndustriesConcept ? <a className="button button-navy" href="#industry-vision">Explore the industry plan <ArrowUpRight size={16} /></a> : isWarehousesExperience ? <a className="button button-navy" href="#warehouse-plan">Explore planned facilities <ArrowUpRight size={16} /></a> : isSafarisExperience ? <a className="button button-navy" href="#safaris-enquiry">Plan your trip <ArrowUpRight size={16} /></a> : isBrandsExperience ? <a className="button button-navy" href="#brands-price-list">View branding &amp; price guide <ArrowUpRight size={16} /></a> : isAdvertsExperience ? <a className="button button-navy" href="#adverts-price-list">View campaign tiers <ArrowUpRight size={16} /></a> : hasInteractiveDemo ? <a className="button button-navy" href={isFoodsDemo ? '#foods-menu' : isBitesDemo ? '#bites-menu' : isCyberDemo ? '#cyber-services' : isMillersDemo ? '#millers-catalogue' : '#demo-storefront'}>{isApartmentsDemo ? 'Browse stays & rentals' : isRidesDemo ? 'Try the ride demo' : isFoodsDemo ? 'Browse the sample menu' : isBitesDemo ? 'Browse sample snacks' : isFarmsDemo ? 'Browse demo produce' : isCyberDemo ? 'View services & prices' : isMillersDemo ? 'Explore flour, oils & milling' : 'Browse the demo catalogue'} <ArrowUpRight size={16} /></a> : <a className="button button-navy" href={`${waLink}?text=${message}`} target="_blank" rel="noreferrer">Enquire about this business <ArrowUpRight size={16} /></a>}
            {isTechnologiesExperience ? <a className="button button-outline-navy" href="#tech-contact">Project &amp; support enquiries <ArrowUpRight size={16} /></a> : isIndustriesConcept ? <a className="button button-outline-navy" href={`${waLink}?text=${message}`} target="_blank" rel="noreferrer">Discuss a future capability <ArrowUpRight size={16} /></a> : isLogisticsExperience ? <a className="button button-outline-navy" href="#logistics-rate-list">View vehicle rate guide <ArrowUpRight size={16} /></a> : isWarehousesExperience ? <a className="button button-outline-navy" href="#warehouse-enquiry">Choose an enquiry topic <ArrowUpRight size={16} /></a> : !hasInteractiveDemo && <a className="button button-outline-navy" href={`tel:+${whatsappNumber}`}><Phone size={15} /> Call Kedu</a>}
          </div>
        </div>
      </div>
    </section>
    <section className="section business-detail-copy">
      <div className="wrap business-copy-grid">
        <div><Eyebrow>AT A GLANCE</Eyebrow><h2>Part of the<br />Kedu ecosystem.</h2></div>
        <div>
          <p className="lead">{business.detail}</p>
          <div className="detail-meta">
            <span><Icon size={17} /> {business.division}</span>
            <span><MapPin size={17} /> {isApartmentsDemo ? 'Taveta rental locations supplied by Kedu · confirm exact address and availability' : isFoodsDemo || isBitesDemo ? 'Illustrative Taita Taveta planning areas · not confirmed delivery coverage' : isFarmsDemo ? 'Three farms noted · locations and current operations not verified' : isCyberDemo ? 'Target towns: Taveta · Mwatate · Wundanyi · Voi · branches not confirmed' : isIndustriesConcept ? 'Group headquarters: Chala Town, Taveta · manufacturing site not confirmed' : isMillersDemo ? 'Kedu group based in Taveta · Millers processing site not confirmed' : isWarehousesExperience ? 'Planned cold storage: Chala Town · dry-warehouse site: to be confirmed' : isSafarisExperience ? 'Service coordination base: Chala Town, Taveta · trip destinations depend on current provider availability' : isTechnologiesExperience ? 'Kedu Holdings · Chala Town, Taveta · project delivery agreed per engagement' : isCatalogueDemo ? 'Fictional demo storefront · no live branch or inventory' : 'Contact Kedu to confirm location details'}</span>
          </div>
          <p className="small-note">{isTechnologiesExperience ? 'Each project is assessed and scoped before work starts. Pricing, delivery schedule, service availability and support levels are confirmed directly; the enquiry links open unsent WhatsApp drafts and do not create a project or support ticket automatically.' : isWarehousesExperience ? 'Both warehouse facilities are in development. Capacity, opening dates, intake criteria, storage conditions, pricing, certifications and live availability are unconfirmed; this website does not offer booking or guarantee storage.' : isApartmentsDemo ? 'The supplied Taveta counts and KSh 5,500 / KSh 1,200 monthly rents are owner-provided. Other rates, all six-city nightly rates, photos, availability, exact unit details, sign-in, bookings and M-PESA are explicitly illustrative or simulated; nothing is reserved or charged.' : isFoodsDemo ? 'The menu, sample prices, food artwork, planning zones and Kedu Foods → Kedu Logistics handoff are fictional demonstrations. Sign-in, delivery fee, order reference, payment and tracking are browser-only simulations; no food order, delivery or charge is created.' : isBitesDemo ? 'All snack listings, artwork, ingredients, allergens, portions, prices, bulk rates and delivery fees are fictional. Sign-in, checkout, payment and Kedu Logistics tracking are browser-only simulations; no snack order, supply request or charge is created.' : isFarmsDemo ? 'The produce names, photos, units, sample quantities, prices, fees, stock and fulfilment choices in the catalogue are fictional and do not represent farm output or actual availability. Orders and payments are simulations only; use the enquiry form below to ask about confirmed supply. Nothing is sent, reserved or charged.' : isMillersDemo ? 'The catalogue, product and pack concepts, prices, wholesale tiers, images, delivery fee and production brief are illustrative. No mill, oil press, recipe, food approval, capacity, stock, order, collection slot, payment or Kedu Logistics service is confirmed; all account, quote, checkout and tracking actions are browser-only simulations with no real order or charge.' : isElectronicsDemo ? 'All products, brands, specifications, colours, accessories, warranties, prices and stock are fictional. Checkout, payment and Kedu Logistics tracking are browser-only simulations; no real order, delivery, stock reservation or charge is created.' : isAgrovetDemo ? 'Every product, image, pack size, price and stock count is illustrative. No real product is sold, no stock is reserved, and checkout is simulated.' : isGeneralShopDemo ? 'All product listings, pack sizes, prices, stock counts, images and offers are fictional. No real product is sold, no stock is reserved, and no order or payment is created.' : isHardwareDemo ? 'All materials, dimensions, specifications, units, prices, bulk tiers and stock figures are fictional. No real product is sold or reserved; quotes and checkout are browser-only simulations.' : isCyberDemo ? 'The service catalogue, all rates and the design gallery are illustrative. Towns are target areas, not verified branches. Customer sign-in is a shared demo account; selected documents remain in browser memory only and are never uploaded. No print job, real quote, M-PESA prompt or charge is created.' : isRidesDemo ? 'Routes, ride types, fares, availability, drivers and ETAs are illustrative. Sign-in, dispatch and any M-PESA reference are simulations; no driver is contacted, vehicle is tracked, trip is booked or money is charged. Verify applicable requirements with NTSA and county authorities before any launch.' : 'Information on products, opening hours, current availability and specific service terms is provided by the business directly.'}</p>
        </div>
      </div>
    </section>
    {isBrandsExperience && <KeduBrands />}
    {isAdvertsExperience && <KeduAdvertsExperience />}
    {slug === 'kedu-electronics' && <KeduElectronics />}
    {isFoodsDemo && <KeduFoodsExperience />}
    {isBitesDemo && <KeduBitesExperience />}
    {slug === 'kedu-farms' && <KeduFarms />}
    {isAgrovetDemo && <KeduAgrovet />}
    {isGeneralShopDemo && <KeduGeneralShop />}
    {isHardwareDemo && <KeduHardware />}
    {isMillersDemo && <KeduMillers />}
    {isApartmentsDemo && <KeduApartmentsExperience />}
    {isRidesDemo && <KeduRidesExperience />}
    {isLogisticsExperience && <KeduLogisticsExperience />}
    {isWarehousesExperience && <KeduWarehousesExperience enquiryHrefs={warehouseEnquiryHrefs} />}
    {isSafarisExperience && <KeduSafarisExperience />}
    {isTechnologiesExperience && <KeduTechnologiesExperience />}
    {isCyberDemo && <KeduCyber />}
    {isIndustriesConcept && <KeduIndustries />}
    {slug === 'kedu-properties' && <KeduStorefront businessSlug={slug} businessName={business.name} />}
    <section className="related-section"><div className="wrap"><SectionTitle eyebrow="MORE FROM KEDU" title="Explore the wider group." action={<PrimaryLink href="/businesses">All businesses</PrimaryLink>} /><div className="related-grid">{businesses.filter(item => item.slug !== business.slug).slice(0, 3).map(b => <BusinessCard key={b.slug} business={b} />)}</div></div></section>
  </>;
}

function ConnectPage() {
  const message = encodeURIComponent('Hello Kedu Holdings, I’d like to learn about the Kwetu Connect pilot and future availability.');
  const planningItems = [
    { label: 'Service status', title: 'Pilot planning', text: 'Kwetu Connect is not yet available for purchase or connection.' },
    { label: 'First location', title: 'To be confirmed', text: 'The initial community and exact coverage will be announced after a site survey.' },
    { label: 'Packages & pricing', title: 'Not yet published', text: 'Any access options will be shared after approvals, capacity testing and service terms are confirmed.' },
  ];
  const steps = [
    { number: '01', title: 'Find the service', text: 'If a pilot goes ahead, Kedu will publish the confirmed service area and simple joining instructions.' },
    { number: '02', title: 'Choose an available option', text: 'Only packages approved for the pilot will be shown. No plans or prices are confirmed today.' },
    { number: '03', title: 'Connect with confidence', text: 'Payment and access activation will be explained before launch; possible options remain subject to approval and testing.' },
  ];
  const questions = [
    { question: 'Can I connect or buy a package now?', answer: 'Not yet. Kwetu Connect is at the planning stage and is not currently selling internet access or accepting subscriptions.' },
    { question: 'Where will the pilot be available?', answer: 'The first community and coverage area have not yet been confirmed. Kedu will share verified coverage details before any pilot begins.' },
    { question: 'How much will it cost?', answer: 'No price or package has been approved or published. Any future pricing will be shared clearly before customers are invited to join.' },
    { question: 'How can I ask a question?', answer: 'Call or WhatsApp Kedu Holdings. This website does not collect or store enquiry details.' },
  ];

  return <>
    <section className="business-detail-hero connect-detail-hero">
      <div className="business-detail-photo"><Image src="/images/hero-taveta.webp" alt="Illustrative Taveta landscape" fill sizes="100vw" /><span className="image-disclosure">Illustrative image</span></div>
      <div className="wrap business-detail-inner">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><Link href="/businesses#technology-communications">Technology &amp; Communications</Link><span>/</span><span>Kwetu Connect</span></div>
        <div className="detail-panel connect-detail-panel"><span className="detail-icon"><Wifi size={24} /></span><Eyebrow>MEDIA &amp; COMMUNICATIONS</Eyebrow><h1>Kwetu Connect</h1><p className="lead">A local internet idea, being planned with Taveta communities in mind.</p><div className="connect-status"><span /> PILOT PLANNING · NOT YET AVAILABLE</div><div className="detail-actions"><a className="button button-navy" href={`${waLink}?text=${message}`} target="_blank" rel="noreferrer">Ask Kedu about Connect <ArrowUpRight size={16} /></a><a className="button button-outline-navy" href={`tel:+${whatsappNumber}`}><Phone size={15} /> Call Kedu</a></div></div>
      </div>
    </section>

    <section className="section connect-intro"><div className="wrap connect-intro-grid"><div><Eyebrow>LOCAL CONNECTIVITY</Eyebrow><h2>Start close.<br /><em>Grow with care.</em></h2></div><div className="connect-intro-copy"><p className="lead">Kwetu Connect is Kedu’s proposed community-connectivity offering. Planning is focused on testing demand for a shared Wi-Fi hotspot in one community before considering wider coverage.</p><p>A reliable service begins with the right site, network design and capacity—not a promise that every phone or home is already covered. Household connections may be explored later only where a survey supports them.</p><p>Before a pilot is offered, Kedu will confirm the appropriate approvals and upstream arrangements, survey the proposed coverage and test the service. No launch date has been announced.</p></div></div></section>

    <section className="connect-planning"><div className="wrap"><SectionTitle eyebrow="THE IMPORTANT DETAILS" title="Clear information before launch." text="We’ll publish confirmed service details when they are ready. For now, these are the items still being planned." /><div className="connect-planning-grid">{planningItems.map((item, index) => <article className="connect-planning-card" key={item.label}><span className="connect-card-number">0{index + 1}</span><small>{item.label}</small><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></div></section>

    <section className="section connect-journey"><div className="wrap"><SectionTitle eyebrow="IF A PILOT GOES AHEAD" title="A simple way to get started." text="This is a proposed customer journey, not a live connection or payment flow. Final steps depend on approved service terms and tested systems." /><div className="connect-steps">{steps.map(step => <article className="connect-step" key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div><p className="connect-note"><Wifi size={17} /> M-PESA or vouchers may be considered for a pilot, but neither is available through this website today.</p></div></section>

    <section className="connect-faq"><div className="wrap"><div className="connect-faq-heading"><Eyebrow>COMMON QUESTIONS</Eyebrow><h2>What to know<br />for now.</h2><p>We’ll keep this page updated as plans are confirmed. Until then, please check directly with Kedu before making plans to connect.</p><a className="text-link" href={`${waLink}?text=${message}`} target="_blank" rel="noreferrer">Ask Kedu on WhatsApp <ArrowUpRight size={16} /></a></div><div className="connect-faq-list">{questions.map(item => <article className="connect-faq-item" key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></article>)}</div></div></section>

    <section className="contact-band"><div className="wrap contact-band-inner"><div><Eyebrow light>KWETU CONNECT · KEDU HOLDINGS</Eyebrow><h2>Questions about<br /><em>what comes next?</em></h2></div><div className="contact-band-right"><p>Talk with the Kedu team in Taveta for the latest information about planning and future availability.</p><a className="button button-gold" href={`${waLink}?text=${message}`} target="_blank" rel="noreferrer">WhatsApp Kedu <ArrowUpRight size={17} /></a></div><span className="contact-band-ornament">K</span></div></section>
  </>;
}

function LocationsPage() {
  return <><PageHero eyebrow="LOCATIONS" title={<>From our home<br /><em>in Taveta.</em></>} text="Kedu Holdings is headquartered in Chala Town, Taita Taveta County, with business locations listed across the region and beyond." image="/images/hero-taveta.webp" />
    <section className="section locations-page"><div className="wrap"><div className="directory-intro"><div><Eyebrow>OUR FOOTPRINT</Eyebrow><h2>Local roots.<br />Wider reach.</h2></div><p>We’re building a connected portfolio from our headquarters in Taveta. The location overview below reflects currently available group information; exact outlet addresses and opening hours will be added when confirmed.</p></div><div className="location-card-grid"><div className="location-card location-card-featured"><div className="location-card-icon"><MapPin /></div><span className="location-type">HEADQUARTERS</span><h3>Chala Town</h3><p>Taveta, Taita Taveta County<br />Kenya</p><a href={`https://maps.google.com/?q=${encodeURIComponent('Chala Town, Taveta, Kenya')}`} target="_blank" rel="noreferrer">Open map <ArrowUpRight size={15} /></a></div><div className="location-card"><div className="location-card-icon"><ShoppingBag /></div><span className="location-type">SWAHILI THREADS</span><h3>Taveta Town</h3><p>Fashion retail location listed in Taveta Town.</p><Link href="/businesses/swahili-threads">Explore Swahili Threads <ArrowUpRight size={15} /></Link></div><div className="location-card"><div className="location-card-icon"><Globe2 /></div><span className="location-type">SWAHILI THREADS</span><h3>Nairobi</h3><p>Locations listed in Nairobi and Utawala.</p><Link href="/businesses/swahili-threads">Explore Swahili Threads <ArrowUpRight size={15} /></Link></div><div className="location-card"><div className="location-card-icon"><MapPin /></div><span className="location-type">SWAHILI THREADS</span><h3>Kyaole, Voi & Mombasa</h3><p>Additional Swahili Threads locations listed in Kyaole, Voi and Mombasa.</p><Link href="/businesses/swahili-threads">Explore Swahili Threads <ArrowUpRight size={15} /></Link></div></div><p className="location-disclaimer">Please contact Kedu before travelling for precise directions, outlet hours and current availability.</p></div></section>
    <ContactBand />
  </>;
}

function CareersPage() {
  return <><PageHero eyebrow="CAREERS" title={<>Build something<br /><em>that matters.</em></>} text="Kedu is growing across different businesses and capabilities. We welcome conversations with people who want to contribute." image="/images/agriculture.webp" />
    <section className="section careers-section"><div className="wrap careers-grid"><div><Eyebrow>WORK WITH KEDU</Eyebrow><h2>Bring your ambition.<br />Find your place.</h2></div><div><p className="lead">Across retail, fashion, agriculture, property and other parts of the group, there are many ways to help build the next chapter.</p><p>For career enquiries, share a short introduction and the kind of opportunity you are looking for. We’ll direct your message to the right team when roles and recruitment channels are confirmed.</p><a className="button button-navy" href={`${waLink}?text=${encodeURIComponent('Hello Kedu Holdings, I’m interested in career opportunities. Please let me know the best way to share my profile.')}`} target="_blank" rel="noreferrer">Ask about opportunities <ArrowUpRight size={16} /></a></div></div></section>
  </>;
}

function ContactPage() {
  const [form, setForm] = useState({ name: '', phone: '', interest: 'General enquiry', message: '' });
  const [ready, setReady] = useState(false);
  const update = e => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = e => {
    e.preventDefault();
    const body = `Hello Kedu Holdings,\n\nName: ${form.name}\nPhone: ${form.phone}\nBusiness of interest: ${form.interest}\nMessage: ${form.message}`;
    window.open(`${waLink}?text=${encodeURIComponent(body)}`, '_blank', 'noopener,noreferrer');
    setReady(true);
  };
  return <><PageHero eyebrow="CONTACT KEDU" title={<>Let’s start<br /><em>a conversation.</em></>} text="Whether you’re a customer, supplier, partner or future colleague, we’d be glad to hear from you." image="/images/hero-taveta.webp" />
    <section className="section contact-page"><div className="wrap contact-grid"><div className="contact-intro"><Eyebrow>GET IN TOUCH</Eyebrow><h2>Good things<br />start with a hello.</h2><p>Reach the Kedu Holdings team for business, customer, supplier and partnership enquiries.</p><div className="contact-method"><span className="contact-method-icon"><Phone size={17} /></span><div><small>CALL KEDU</small><a href={`tel:+${whatsappNumber}`}>{phoneDisplay}</a></div></div><div className="contact-method"><span className="contact-method-icon"><MessageCircle size={17} /></span><div><small>WHATSAPP</small><a href={waLink} target="_blank" rel="noreferrer">Message our team <ArrowUpRight size={14} /></a></div></div><div className="contact-method"><span className="contact-method-icon"><MapPin size={17} /></span><div><small>HEADQUARTERS</small><p>Chala Town, Taveta<br />Taita Taveta County, Kenya</p></div></div></div><form className="contact-form" onSubmit={submit}><h3>Send an enquiry</h3><p>Complete the form and continue the conversation on WhatsApp.</p><label>Your name<input required name="name" value={form.name} onChange={update} placeholder="e.g. Amina Mwende" autoComplete="name" /></label><div className="form-two"><label>Phone number<input required name="phone" value={form.phone} onChange={update} placeholder="+254 …" autoComplete="tel" /></label><label>Business<select name="interest" value={form.interest} onChange={update}><option>General enquiry</option>{businesses.map(b => <option key={b.slug}>{b.name}</option>)}</select></label></div><label>How can we help?<textarea required name="message" value={form.message} onChange={update} rows="4" placeholder="Tell us a little about your enquiry" /></label><button className="button button-navy form-submit" type="submit">Continue to WhatsApp <ArrowUpRight size={16} /></button><p className="form-privacy">This form does not store your details. Continuing opens WhatsApp with your message pre-filled.</p>{ready && <p className="form-success" role="status"><Check size={15} /> WhatsApp should open in a new tab. If it didn’t, use the WhatsApp link above.</p>}</form></div></section>
  </>;
}

function NotFoundPage() { return <section className="section not-found"><div className="wrap"><Eyebrow>PAGE NOT FOUND</Eyebrow><h1>That page isn’t here.</h1><p>Try the business directory or head back to the homepage.</p><div className="not-found-actions"><Link className="button button-navy" href="/businesses">Browse businesses <ArrowRight size={16} /></Link><Link className="text-link" href="/">Back to home <ArrowUpRight size={16} /></Link></div></div></section>; }

function ContactBand() {
  return <section className="contact-band"><div className="wrap contact-band-inner"><div><Eyebrow light>LET’S DO BUSINESS TOGETHER</Eyebrow><h2>Make a connection<br /><em>with Kedu.</em></h2></div><div className="contact-band-right"><p>Have a question, an idea or a partnership in mind? We’d like to hear from you.</p><Link className="button button-gold" href="/contact">Get in touch <ArrowUpRight size={17} /></Link></div><span className="contact-band-ornament">K</span></div></section>;
}

export default function KeduSite({ page = 'home', slug }) {
  let content;
  if (page === 'about') content = <AboutPage />;
  else if (page === 'businesses') content = <BusinessesPage />;
  else if (page === 'business') content = <BusinessPage slug={slug} />;
  else if (page === 'connect') content = <ConnectPage />;
  else if (page === 'locations') content = <LocationsPage />;
  else if (page === 'careers') content = <CareersPage />;
  else if (page === 'contact') content = <ContactPage />;
  else if (page === 'not-found') content = <NotFoundPage />;
  else content = <HomePage />;
  return <PageShell>{content}</PageShell>;
}
