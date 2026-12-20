# Kedu Holdings Website — Developer-ready specification

**Status:** Implementation and content baseline for the public Kedu website. This site is not a live ERP or customer transaction system; ambiguous outlet spelling and final approved brand photography should be confirmed by Kedu.

## 1. Product definition

A premium, mobile-first corporate website for Kedu Holdings Limited. It should communicate Kedu as a Kenyan business group rooted in Taveta, help customers discover its businesses, and provide clear enquiry routes. It should be usable on phones, keyboard-accessible, fast, and easy to extend with verified pages and content.

**Primary audiences:** customers, tenants, shoppers, suppliers, partners, prospective employees, and the general public.

**Primary actions:** explore businesses, find a location, call or message Kedu, and submit a business enquiry.

**Brand promise draft:** “Building businesses. Creating opportunities. Growing together.”

**Hero headline draft:** “Rooted in Taita. Growing beyond boundaries.” These are proposals, not approved brand copy.

## 2. Information architecture and routes

| Route | Audience purpose | Required content | Primary action |
|---|---|---|---|
| `/` | Introduce the group | Hero, portfolio overview, selected businesses, group story, footprint, contact CTA | Explore businesses |
| `/about` | Explain the company | Company description, headquarters, owners (only if approved for publication), vision/mission drafts, values | Contact Kedu |
| `/businesses` | Browse the portfolio | Business cards grouped by operating division, category tags and summaries | Open business page |
| `/businesses/:slug` | Learn about one business | Name, division, service description, appropriate imagery, location where verified, enquiry CTA | Enquire on WhatsApp / call |
| `/locations` | Find locations | Headquarters and verified outlet/town list; street address, map and hours only when supplied | Call / get directions |
| `/careers` | Explore employment opportunities | Short careers introduction and enquiry route; show vacancies only when provided | Send an enquiry |
| `/contact` | Reach the group | Telephone/WhatsApp, headquarters town, structured enquiry form | Send WhatsApp message |

Navigation: Home, About, Businesses, Locations, Careers, Contact. On small screens use a keyboard-operable menu button, close menu after route change, and preserve visible focus.

### Business catalogue

The website lists 23 named Kedu business lines across nine sectors: Kedu Apartments, Kedu Properties, Kedu General Shop, Kedu Hardware, Kedu Agrovet, Kedu Electronics, Swahili Threads, Kedu Fashions, Kedu Farms, Kedu Foods, Kedu Bites, Kedu Millers, Kedu Cyber, Kedu Technologies, Kedu Communication, Kedu Brands, Kedu Adverts, Kedu Logistics, Kedu Warehouses, Kedu Rides, Kedu Safaris, Kedu Industries and Kedu Energy. Grouping for navigation:

- **Properties & hospitality:** Kedu Apartments, Kedu Properties.
- **Retail & trade:** Kedu General Shop, Kedu Hardware, Kedu Agrovet, Kedu Electronics.
- **Fashion & lifestyle:** Swahili Threads, Kedu Fashions.
- **Agriculture & food:** Kedu Farms, Kedu Foods, Kedu Bites, Kedu Millers.
- **Technology & communications:** Kedu Cyber, Kedu Technologies, Kedu Communication.
- **Media & branding:** Kedu Brands, Kedu Adverts.
- **Logistics & mobility:** Kedu Logistics, Kedu Warehouses, Kedu Rides.
- **Tourism:** Kedu Safaris.
- **Industry & energy:** Kedu Industries, Kedu Energy.

Kwetu Connect is a Kedu Communication product brand, not an additional business line. These names and website categories are portfolio representation, not claims about separate legal subsidiaries or current operating status; new lines should be marked as needing details confirmation until Kedu verifies scope and readiness. Every business page should use a shared template, while Swahili Threads may later receive a separate commerce experience. The user-provided outlet list includes Taveta Town, Nairobi, Utawala, Kyaole, Voi and Mombasa; exact addresses and the intended spelling of Kyaole should be confirmed before publishing directions. Quadritech is not part of Kedu and must not appear in the Kedu catalogue.

## 3. Homepage section order and content

1. **Header:** Kedu wordmark, primary navigation, Contact CTA, compact mobile menu.
2. **Hero:** category eyebrow (“A diversified Kenyan business group”), headline, one-sentence description, two CTAs, local landscape image. Keep copy readable over an accessible scrim.
3. **Portfolio facts:** two apartment properties and three farms (as stated in project notes); do not invent revenue, employee counts, years in operation, or customer totals.
4. **Portfolio overview:** nine named portfolio sectors and linked business profiles; do not imply every listed line is operational.
5. **Featured businesses:** Swahili Threads, Kedu Apartments, Kedu Hardware and Kedu Farms, with concise descriptions and image cards.
6. **About section:** “Rooted in Taita. Growing beyond boundaries.” plus verified company description.
7. **Operating footprint:** Chala Town/Taveta headquarters; public town/city listings only until exact locations and addresses are confirmed.
8. **Contact CTA:** phone/WhatsApp and business enquiry route.
9. **Footer:** navigation, contact details, legal/policy placeholders only when accurate; no invented email or social links.

## 4. Page content guidance

### About

Draft corporate introduction: “Kedu Holdings Limited is a diversified Kenyan business group headquartered in Chala Town, Taveta, Taita Taveta County. Its portfolio spans property, retail, fashion, agriculture, manufacturing, media and communications, and technology.” Use as draft wording pending owner approval. Do not assert the vision/mission copy in the attached blueprint as formally approved.

### Business profiles

- **Kedu Apartments:** apartment/property enquiries; two properties are noted. Do not publish rent, availability, amenities, or booking terms without current data.
- **Kedu General Shop:** local retail; do not imply online checkout or publish product inventory.
- **Kedu Hardware:** construction-supply enquiries and quotation requests; do not claim live pricing/stock.
- **Kedu Agrovet:** agricultural-input enquiries. Do not publish regulated product details without confirming compliance and current stock.
- **Swahili Threads:** fashion identity and outlet discovery; no purchase flow until catalogue, shipping and returns policy are provided.
- **Kedu Cyber:** business profile and enquiry route.
- **Kedu Farms:** three farms are noted; describe the business without crop/yield claims until confirmed.
- **Kedu Fashions:** distinguish brand positioning from Swahili Threads; details require owner confirmation.
- **Kedu Brands / Kedu Adverts / Kedu Communication:** introduce as named portfolio businesses; scope and services need confirmation.
- **Kedu Millers:** milling/business enquiry route; do not invent product lines or production capacity.

### Contact form behavior

Collect name, phone, business of interest and message. Validate required fields and show a clear privacy note. The prototype opens WhatsApp with a pre-filled message to `+254 115 036 535`; it does not transmit or store data in this implementation. Add consent language and a privacy policy URL before public launch.

## 5. Design system

### Tokens

- Primary navy: `#102D50`
- White: `#FFFFFF`
- Accent gold: `#C5A15A`
- Background: `#F3F5F7`
- Ink: `#162A3A`
- Muted copy: `#667789`
- Border: `#E2E8EE`
- Success: `#27745D`

Use Manrope for display/headings and DM Sans for body/UI, with system fallbacks. Keep gold for selective emphasis, rules, and buttons; maintain WCAG AA contrast. Container max width around 1240px; 8px spacing rhythm; generous section spacing; soft card corners; restrained shadows.

### Responsive behavior

- Desktop: full nav, 12-column grid, wide editorial hero and 3-column cards.
- Tablet: compact nav, 2-column cards, balanced image/text split.
- Mobile: 1-column cards, stacked CTAs, collapsible menu, image crop centered around subject, touch targets at least 44px.
- Respect `prefers-reduced-motion`; avoid essential content in animations.

## 6. Reusable components

`SiteHeader`, `MobileNavigation`, `SiteFooter`, `Button`, `Eyebrow`, `SectionHeading`, `BusinessCard`, `DivisionCard`, `FeaturedBusinessCard`, `PageHero`, `ContactBand`, `ContactForm`, `LocationCard`, `Breadcrumbs`, `NotFoundPage`.

Use semantic landmarks, unique page titles/descriptions, descriptive image alt text, labelled form fields, visible keyboard focus, correct heading hierarchy, and meaningful link names.

## 7. Data model and future integration boundary

This prototype stores business data in a static front-end catalogue. Recommended future content entities: `Business`, `Division`, `Location`, `Brand`, `Enquiry`, `NewsItem`, `JobPosting`, `Product`.

The public website must not query sensitive ERP tables directly. When CRM/ERP integration is authorized, route submissions through a public API gateway with validation, spam/rate limiting, consent logging, and minimal public response data. Enquiries should become assigned CRM leads only after the Kedu OS endpoint, ownership rules, and privacy requirements exist. Keep public API responses limited to approved records; secrets remain server-side.

No customer portal, authentication, inventory sync, booking, payment, M-Pesa, ERP CRM, email delivery, or analytics integration is active in this prototype.

## 8. SEO and performance

- Use route-specific title/description, canonical URLs on the existing public Vercel origin (`keduholdings.vercel.app`), Open Graph metadata and the illustrative social image; update canonical URLs if a custom domain is later configured.
- Add sitemap and robots directives at launch; avoid indexing staging.
- Use responsive image sizes, lazy-load below-the-fold images, preload only the hero image, and avoid layout shifts.
- Add Organization and LocalBusiness structured data only with verified legal/address/contact data.
- Custom domain suggestions remain unverified; check ownership and DNS before adding a custom domain. The current canonical origin is the existing Vercel project URL.

## 9. Acceptance checklist

- All listed routes load directly and navigate correctly.
- Desktop, tablet and narrow mobile layouts remain readable and functional.
- Menu and forms work by keyboard; focus is visible; controls have labels.
- No invented email, address, opening hours, pricing, inventory, legal claims or performance metrics.
- Phone and WhatsApp destinations use the agreed public number.
- Generated images are clearly treated as illustrative and replaced with approved Kedu-owned photography before a final brand launch.
- Contact form behavior is explicit; no claim that enquiries are stored or delivered to ERP.
- Build succeeds and production preview has no fatal runtime errors.

## 10. Pre-launch content checklist

Confirm official brand logo, company registration/legal footer details, final tagline/vision/mission, public phone format, exact outlets and addresses, service descriptions, active contact channels, privacy policy, terms, careers process, approved photography, and whether any shop/booking/ERP integration is in scope for launch.
