# Active Context: Kedu Holdings Website and Kedu OS

## Current State

The customer-facing Kedu Holdings site is live from the existing Next.js repository. It lists the owner's 23 named Kedu business lines across nine sectors; Kwetu Connect is a product brand and Quadritech is not part of Kedu. The site remains distinct from Kedu OS, staff communications and timekeeping.

Kedu OS now has a locally implemented interactive demo foundation linked from the public website. Six fictional role portals are available for owner, platform administrator, staff, supplier, customer and partner. This is not a production ERP or real staff identity system; the source is local and uncommitted, and no OS deployment or dedicated database has been configured.

## Public Website Scope

The public app includes Home, About, Businesses, business detail, Locations, Careers, Contact and `/connect` routes. It uses responsive design, accessible navigation, static portfolio data, optimized WebP imagery, route-specific metadata, canonical URLs, Open Graph/Twitter metadata, a sitemap and robots file. Unknown business slugs return an actual 404. Generated photos and the stylized footprint map are visibly marked as illustrative/schematic.

Kedu Hardware is live at `/businesses/kedu-hardware` as an illustrative demo storefront with fictional cement, reinforcing-bar, roofing, hollow-block and binding-wire listings, generated imagery, an audio guide and a short demo video. Its sign-in-gated cart, bulk quote preview, delivery/collection and no-charge checkout are browser-only simulations; prices, specs, stock and fees are fictional, and no real order, quote, stock reservation, M-PESA prompt or payment is created.

Call and WhatsApp actions use the supplied phone number, 0115036535. The contact form only opens WhatsApp with a pre-filled message; it does not store form data or send it to CRM/ERP. No live inventory, booking, payment, recruitment listing or operational-system integration is present.

The `/connect` page describes a possible community Wi-Fi pilot with no confirmed area, packages, prices or launch date. It clearly states that no customer connection, payment, M-PESA or voucher flow is active. Keep claims about licensing, upstream permission, coverage, pricing and availability conditional until verified and approved.

The old template's fabricated finance services, customer testimonials, pricing, email and company registration claims have been removed or disabled. Legacy compatibility constants are not the active site data source; edit `src/components/KeduSite.jsx` for portfolio content and page copy.

## Confirmed Company Details

Kedu Holdings Limited is owned by Emmanuel Odenyire and Nuria Hatibu, with headquarters in Chala Town, Taveta, Taita Taveta County, Kenya. Its public portfolio catalogue lists Kedu Apartments (two properties), Kedu Properties, Kedu General Shop, Kedu Hardware, Kedu Agrovet, Kedu Electronics, Swahili Threads, Kedu Fashions, Kedu Farms (three farms), Kedu Foods, Kedu Bites, Kedu Millers, Kedu Cyber, Kedu Technologies, Kedu Communication, Kedu Brands, Kedu Adverts, Kedu Logistics, Kedu Warehouses, Kedu Rides, Kedu Safaris, Kedu Industries and Kedu Energy. New-line operating status and details are not confirmed by the listing.

Owner-provided Swahili Threads locations include Nairobi, Taveta Town, Utawala, Kyaole, Voi and Mombasa. Confirm the spelling of Kyaole and exact addresses before publishing directions. Do not invent email, opening hours, prices, stock, vacancies, company metrics or legal claims. Portfolio categories are navigation groupings, not claims about separate legal subsidiaries.

## Kedu OS Planning

Planning files: `docs/os/KEDU-OS-PRD.md` and `docs/os/KEDU-OS-ENTERPRISE-ARCHITECTURE.md`. The demo currently includes a group overview and sample approvals; administrator preview accounts/activity; staff daily tasks, till and stock actions; supplier purchase-order/delivery updates; customer orders, receipts and support requests; and partner collaboration milestones. Demo mutations are isolated in browser `localStorage` by demo identity, while signed short-lived cookies and server route checks separate portal roles. The public demo credentials and fallback signing key are not production security controls.

The demo's role choices were implemented as an initial direction, not a finalized ERP scope. Production still requires owner approval of the pilot business/site and module boundaries, plus a dedicated identity and database environment, real persistence, security configuration and reviewed integrations. Do not add actual employee, supplier or customer records to the preview.

Research references are listed in the architecture document, including Snyk engineering culture, Safaricom's FY2025 annual report, Kenya's Data Protection Act and Supabase security documentation. These serve as design references, not claims that Kedu uses those organizations' systems.

## Build and Release

Use `bun install --frozen-lockfile`, `bun typecheck`, `bun lint` and `bun run build`. The repository's `main` branch is connected to Vercel project `keduholdings`; push triggers production deployment. Verify each Vercel release is ready and `https://keduholdings.vercel.app` is publicly accessible. Keep preview deployments protected while allowing production access. Do not purchase/register a custom domain without owner approval.

Latest production release: commit `2ac82fe` (`Add Electronics product angle and color views`) deployed READY as `dpl_CVagjRAUtCx58JxWeadoYs7duq6B`. The production alias is `https://keduholdings.vercel.app`; `/businesses/kedu-electronics` was browser-verified, including Forest green smartphone/Back and Graphite laptop/Side interactions. Additional angles and recoloured finishes use clearly labeled schematic SVG illustrations; the representative photos remain unchanged.

Electronics validation: targeted ESLint for the three modified React components, `bun run typecheck`, `bun run build` and `git diff --check` passed. Full `bun run lint` still reports two existing errors in untouched `src/app/communication/admin/workspace.jsx` and `src/app/communication/portal/page.jsx`, plus one warning in untouched `src/app/os/portal-client.jsx`. The local demo checkout and all five sample tracking stages through Delivered were exercised; all order/payment/tracking data remains fictional and browser-local. Production identity, database persistence and operational integrations are not configured. Keep future production releases scoped and owner-authorized.

## Follow-up

For Kedu OS, confirm the pilot business/site, first production modules, database/identity provider and hosting boundary before handling real data. Build persistent, audited server-side workflows and configure real authentication before replacing or broadening the public demo. For the public site, replace illustrative generated images with approved Kedu-owned photography when supplied; confirm outlet spelling and addresses and finalize approved branding/legal copy before deeper launch polish.

## Session History

- 2026-12-11: Integrated the Kedu website into Next.js, replaced unsupported template copy, added optimized illustrative photos and SEO metadata, documented the website scope, and completed local build/route checks. Committed and pushed as `518c95d`, deployed READY to Vercel, set SSO to protect previews only, and verified the public production alias, route metadata, sitemap, robots and true 404 responses.
- 2026-12-20: Added `/connect` for Kwetu Connect under Media & communications, including planning-stage disclosures, customer FAQs, call/WhatsApp contact, directory/footer discovery, canonical metadata and sitemap entry. Typecheck, lint, build and route smoke tests passed. Pushed as `878c4fc`; Vercel deployment `dpl_5t2TDPJ4eM2Yn4p95A7h2cDiAJ6n` reached READY and the live route, directory listing and sitemap were verified.
- 2026-12-20: Added the missing Kedu business portfolio lines, validated the site and deployed commit `485ba8a` to READY. Started Kedu OS planning only; PRD and architecture drafts are not implementation.
- 2026-12-20: Added Kedu OS public entry, demo sign-in and six role-scoped portals with fictional browser-local workflows. Verified the login and owner approval flow in a browser; lint, typecheck, build and diff checks passed. Fixed a reverse-proxy origin-validation mismatch. This local validation was followed by the production release below; the preview is not a live ERP or production identity system.
- 2026-12-20: Integrated the Kedu OS demo into the public Kedu website navigation and deployed commit `0b9b1dc` as READY deployment `dpl_ATnzsqedG476Cj22fqNoQa7uZ8jP`. Verified the live `/os`, `/os/login`, homepage links and owner demo portal. The release is a public interactive demo only, not a production ERP or real identity system.
- 2026-12-21: Built the Kedu Hardware demo storefront with six fictional material listings, generated WebP imagery, an audio guide and a short video, sign-in-gated browser-only cart/quote flows, fictional bulk rates, sample delivery/collection and no-charge receipt simulation. Local TypeScript/build and targeted lint passed; full lint still reports two pre-existing errors in untouched Communication pages and one OS warning. Verified the live production route, all seven media assets (HTTP 200), production audio/video playback and a 50-bag cement quote preview at fictional KES 800 per bag (KES 40,000). Pushed commit `ba4a389`; Vercel deployment `dpl_CTYAdDJP2k45qefEPVHiQAyhodfV` reached READY. No real order, quote, stock reservation, M-PESA prompt or charge was created.
- 2026-12-21: Built and deployed the Kedu Electronics demo storefront with six independent Kenyan retailer market references, four fictional electronics product listings and generated unbranded device/showroom imagery, plus an 11-second overview video. Added sign-in-gated cart, sample checkout and Kedu Logistics tracking through five browser-only milestones; no alternate-angle/colour photos are claimed. Targeted lint, typecheck, production build and diff checks passed; full lint retains the same errors/warning in untouched files. Pushed `73474c6`; Vercel deployment `dpl_AAkZ33SUG76hQ1NPt7FrtoyFDtm2` reached READY. Production route, five WebP assets and MP4 were verified; local demo tracking reached Delivered. No real order, reservation, payment prompt, charge or logistics integration exists.
- 2026-12-21: Added selectable product-specific angles and finish-aware schematic illustrations to the Kedu Electronics demo. The original representative photos are preserved and the alternate angle/colour views are identified as illustrations, not additional product photographs. Targeted ESLint, typecheck, production build and diff checks passed; local interactions verified phone, laptop, TV and earbuds, and the live route verified phone Forest green/Back plus laptop Graphite/Side. Pushed `2ac82fe`; Vercel deployment `dpl_CVagjRAUtCx58JxWeadoYs7duq6B` reached READY. No real product inventory or product photography is implied.
