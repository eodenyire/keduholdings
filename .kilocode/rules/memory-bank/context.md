# Active Context: Kedu Holdings Website

## Current State

The customer-facing Kedu Holdings site has been migrated into the existing Next.js repository. The production app now includes Home, About, Businesses, business detail, Locations, Careers and Contact routes; the portfolio content is based on the owner-provided business list. The site remains separate from Kedu's internal ERP, communications and staff timekeeping systems.

## Implemented

The site uses a responsive design, accessible navigation, static portfolio data, optimized WebP imagery, route-specific metadata, canonical URLs on the Vercel project domain, Open Graph/Twitter metadata, a sitemap and robots file. Unknown business slugs return an actual 404. Generated photos and the stylized footprint map are visibly marked as illustrative/schematic.

Call and WhatsApp actions use the supplied phone number, 0115036535. The contact form only opens WhatsApp with a pre-filled message; it does not store form data or send it to CRM/ERP. No live inventory, booking, payment, recruitment listing or operational-system integration is present.

The old template's fabricated finance services, customer testimonials, pricing, email and company registration claims have been removed or disabled. Legacy compatibility constants are not the active site data source; edit `src/components/KeduSite.jsx` for the portfolio and page copy.

## Confirmed Company Details

Kedu Holdings Limited is owned by Emmanuel Odenyire and Nuria Hatibu, with headquarters in Chala Town, Taveta, Taita Taveta County, Kenya. Its listed businesses are Kedu Apartments (two properties), Kedu General Shop, Kedu Hardware, Kedu Agrovet, Swahili Threads, Kedu Cyber, Kedu Farms (three farms), Kedu Fashions, Kedu Brands, Kedu Adverts, Kedu Communication and Kedu Millers.

Owner-provided Swahili Threads locations include Nairobi, Taveta Town, Utawala, Kyaole, Voi and Mombasa. Confirm the spelling of Kyaole and exact addresses before publishing directions. Do not invent email, opening hours, prices, stock, vacancies, company metrics or legal claims. Portfolio categories are navigation groupings, not claims about separate legal subsidiaries.

## Build and Release

Use `bun install --frozen-lockfile`, `bun typecheck`, `bun lint` and `bun run build`. The repository's `main` branch is connected to the existing Vercel project `keduholdings`; push triggers its production deployment. Verify each Vercel release is ready and that `https://keduholdings.vercel.app` is publicly accessible. Keep preview deployments protected while allowing production access. Do not purchase/register a custom domain without owner approval.

Latest local validation: typecheck, lint and production build passed; smoke tests returned HTTP 200 for all public routes, `/robots.txt` and `/sitemap.xml`, and HTTP 404 for an unknown business slug.

## Follow-up

Replace illustrative generated images with approved Kedu-owned photography when supplied. Confirm outlet spelling and addresses, and finalize approved branding/legal copy before deeper launch polish. Any future ERP/CRM, Slack or timekeeping integration needs separate requirements, access rules, API and privacy/security design.

## Session History

- 2026-12-11: Integrated the Kedu website into Next.js, replaced unsupported template copy, added optimized illustrative photos and SEO metadata, documented the website scope, and completed local build/route checks. Production deployment and public-access verification follow the repository push.
