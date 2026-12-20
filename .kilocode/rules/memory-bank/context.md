# Active Context: Kedu Holdings Website

## Current State

The customer-facing Kedu Holdings site has been migrated into the existing Next.js repository. The production app now includes Home, About, Businesses, business detail, Locations, Careers, Contact and `/connect` routes; the portfolio content is based on the owner-provided business list. Kwetu Connect appears under Media & Communications and is clearly presented as a planning-stage offering—not a live connection, subscription or payment system. The site remains separate from Kedu's internal ERP, communications and staff timekeeping systems.

## Implemented

The site uses a responsive design, accessible navigation, static portfolio data, optimized WebP imagery, route-specific metadata, canonical URLs on the Vercel project domain, Open Graph/Twitter metadata, a sitemap and robots file. Unknown business slugs return an actual 404. Generated photos and the stylized footprint map are visibly marked as illustrative/schematic.

Call and WhatsApp actions use the supplied phone number, 0115036535. The contact form only opens WhatsApp with a pre-filled message; it does not store form data or send it to CRM/ERP. No live inventory, booking, payment, recruitment listing or operational-system integration is present.

The `/connect` page describes a possible community Wi-Fi pilot with no confirmed area, packages, prices or launch date. It links to Kedu by phone/WhatsApp and makes clear that the web page has no active customer connection, payment, M-PESA or voucher flow. Keep any claims about licensing, upstream permission, coverage, pricing and availability conditional until verified and approved.

The old template's fabricated finance services, customer testimonials, pricing, email and company registration claims have been removed or disabled. Legacy compatibility constants are not the active site data source; edit `src/components/KeduSite.jsx` for the portfolio and page copy.

## Confirmed Company Details

Kedu Holdings Limited is owned by Emmanuel Odenyire and Nuria Hatibu, with headquarters in Chala Town, Taveta, Taita Taveta County, Kenya. Its listed businesses are Kedu Apartments (two properties), Kedu General Shop, Kedu Hardware, Kedu Agrovet, Swahili Threads, Kedu Cyber, Kedu Farms (three farms), Kedu Fashions, Kedu Brands, Kedu Adverts, Kedu Communication and Kedu Millers.

Owner-provided Swahili Threads locations include Nairobi, Taveta Town, Utawala, Kyaole, Voi and Mombasa. Confirm the spelling of Kyaole and exact addresses before publishing directions. Do not invent email, opening hours, prices, stock, vacancies, company metrics or legal claims. Portfolio categories are navigation groupings, not claims about separate legal subsidiaries.

## Build and Release


Use `bun install --frozen-lockfile`, `bun typecheck`, `bun lint` and `bun run build`. The repository's `main` branch is connected to the existing Vercel project `keduholdings`; push triggers its production deployment. Verify each Vercel release is ready and that `https://keduholdings.vercel.app` is publicly accessible. Keep preview deployments protected while allowing production access. Do not purchase/register a custom domain without owner approval.

Latest production release: commit `518c95d` (`Build Kedu Holdings customer website`) deployed READY as `dpl_4JKUw3uyYp4vRRc4btdUMdrkMLPW`. The public URL `https://keduholdings.vercel.app` responds without authentication; Vercel SSO protection is set to previews only. Live checks returned HTTP 200 for the main public routes, sitemap and robots file, and HTTP 404 for an unknown business slug. The home and Swahili Threads detail pages returned route-specific titles, descriptions and canonical URLs in raw HTML to normal visitors and Googlebot.

Latest local validation: `bun typecheck`, `bun lint` and `bun run build` passed. Local route smoke tests also returned HTTP 200 for public routes, `/robots.txt` and `/sitemap.xml`, and HTTP 404 for an unknown business slug.

## Follow-up
Replace illustrative generated images with approved Kedu-owned photography when supplied. Confirm outlet spelling and addresses, and finalize approved branding/legal copy before deeper launch polish. Any future ERP/CRM, Slack or timekeeping integration needs separate requirements, access rules, API and privacy/security design.

## Session History

- 2026-12-11: Integrated the Kedu website into Next.js, replaced unsupported template copy, added optimized illustrative photos and SEO metadata, documented the website scope, and completed local build/route checks. Committed and pushed as `518c95d`, deployed READY to Vercel, set SSO to protect previews only, and verified the public production alias, route metadata, sitemap, robots and true 404 responses.
