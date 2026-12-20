# Product Context: Kedu Holdings Website

## Why this exists

Kedu Holdings runs a growing portfolio of businesses and needs one public website that helps people understand the group and find the right business or contact channel.

## Target audiences and journeys

The site serves customers, tenants, shoppers, farmers, suppliers, business partners, prospective employees and the wider community. Visitors should be able to learn about Kedu and its Taveta headquarters, browse the portfolio, open a business profile, call or start a WhatsApp enquiry, contact the group as a supplier or partner, and ask about opportunities without assuming that vacancies are open.

## User experience goals

The site should be mobile-first, fast, readable and accessible. Make the portfolio easy to scan, with direct contact routes. Do not overstate services or publish unverified operational details. Be explicit that the enquiry form only prepares a WhatsApp message and does not store or submit data to Kedu systems.

## Current scope and future operations systems

The public website remains a static-information and enquiry website, but now links to a separate Kedu OS demo. The demo offers role-specific experiences for owner, administrator, staff, supplier, customer and partner, with fictional sample dashboards and browser-local workflows. It does not connect to real company records, provide production staff authentication or integrate ERP, CRM, Slack or timekeeping systems.


## Kedu OS product direction

Kedu OS is a separate group-wide operating platform, not an extension of the public brochure website, and its demo is linked from the live website. The owner’s stated direction is hybrid development, cloud-first deployment and support for internal and external users. The deployed release is an interactive demonstration rather than a production MVP: the owner portal shows group signals and approvals; administrator, staff, supplier, customer and partner portals provide role-specific sample workflows. The production module set and first pilot business still require owner sign-off.

Draft planning deliverables are `docs/os/KEDU-OS-PRD.md` and `docs/os/KEDU-OS-ENTERPRISE-ARCHITECTURE.md`. New portfolio names must not automatically become legal entities or be represented as operational systems. Demo accounts are public preview identities, not staff credentials. Before real supplier/customer access or any operational data is introduced, configure production identity, authorization, database persistence, audit and retention controls. Customer accounts, HR/timekeeping, general ledger and AI automation remain future decisions.
