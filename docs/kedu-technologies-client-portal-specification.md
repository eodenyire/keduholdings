# Kedu Technologies Client Portal: product specification

**Status:** Phase 1 public enquiry intake is live. Staff and authenticated client workspaces are later phases, not live features.

## Product goal

Give prospects a clear way to explore Kedu Technologies, describe a project without creating an account, and receive a trackable enquiry reference. After a Kedu team member qualifies the lead, an invited client should be able to manage the resulting engagement in a secure portal.

The portal is for Kedu Technologies customers. It is not Kedu OS, the internal ERP, staff Slack, staff timekeeping, or a Quadritech product. No internal-system connection is assumed.

## Public experience without sign-in

Visitors should be able to:

- Browse all ten service divisions and their detailed service pages.
- Browse only products that have passed release-readiness checks, plus professional services, subscriptions and business technology procurement.
- See the applicable revenue model before committing. Show the exact approved price and inclusions for fixed-price packages; use a written quotation for complex enterprise work.
- Explore verified projects, industry solutions, technology capabilities, approved testimonials and company information.
- Read public guides and documentation, check published availability, request a quote or consultation, and reach public support.
- Submit a requirements brief without creating an account.

The public enquiry form records contact details, organisation, enquiry type, service division, preferred time and a short brief after consent. It returns a `KT-XXXXXXXX` reference. The reference confirms receipt only. It is not a quotation, appointment, order, payment, support ticket or status-access credential.

## Authenticated client portal

Client access should be invitation-based until identity and organisation ownership are verified. A client dashboard should contain:

- **Engagements:** active and completed projects, assigned contacts and current status.
- **Requirements:** project briefs, technical requirements, change requests and supporting files.
- **Proposals and agreements:** versioned proposals, approval history and executed contracts.
- **Delivery:** milestones, sprint summaries, demonstrations, approvals and acceptance records.
- **Project files:** approved deliverables, handover documents and project-specific technical documentation.
- **Support:** authenticated tickets, priority, status, assigned team and conversation history.
- **Billing:** invoices, deposits, balances, receipts, subscription renewals and payment history.
- **Managed services:** eligible hosting, domain, application and licence information.
- **Security:** account access, MFA, active sessions and organisation membership.

Portal records must be scoped to an organisation and its authorised members. A client must never gain access to another organisation's projects, files, invoices or support conversations.

Every project must have its own workspace and project-specific membership list. An organisation may have more than one project, but access to one workspace does not grant access to another. A customer, Kedu team member or approved external collaborator receives only the role and workspace access needed for their work. Removing a participant revokes that workspace access.

Each workspace should bring together:

- **Participants:** authorised customer and Kedu members, roles, invitations and access history.
- **Schedule:** project dates, milestone due dates, owners, status changes and revised dates.
- **Requirements and files:** the agreed brief, change requests, specifications, versioned project documents and approved deliverables.
- **Approvals:** the exact document, design, milestone or release under review, the decision, comments, version and approver.
- **Financial records:** project proposals, accepted contract amounts, invoices, deposits, balances, receipts and payment status. Financial permissions must be explicit and auditable.
- **Communication history:** project-linked customer and team messages, decisions and follow-up actions. Internal-only notes must remain hidden from customer participants.

Workspace activity should preserve who acted, what changed and when. All project queries, file downloads and approval actions must enforce organisation and project membership on the server.

## Proposed Kedu Technologies products

The following are product opportunities, not claims that these products are already built or available for purchase.

| Proposed product | Opportunity |
| --- | --- |
| Kedu OS | Integrated group business operating system. |
| Kedu ERP | Enterprise and SME resource management. |
| Kedu POS | Retail and hospitality point of sale. |
| Kedu Commerce | E-commerce and digital storefront platform. |
| Kedu CRM | Customer relationship management. |
| Kedu HR | Workforce and people management. |
| Kedu Finance | Business financial management. |
| Kedu Intelligence | Business analytics and AI decision support. |
| Kedu Connect | API and integration management. This is distinct from the Kwetu Connect community connectivity brand. |
| Kedu AI | Business AI assistants and automation. |
| Kedu Cloud | Hosting and managed infrastructure offerings. |
| Kedu Secure | Security monitoring and governance solutions. |

Kedu OS should begin as Kedu Technologies' flagship internal platform for Kedu Holdings. The existing public Kedu OS demo is not a production product. Kedu may consider packaging selected modules for external businesses only after the internal platform is stable and the modules pass the release gates below.

A proposed product may be shown in a roadmap with its status. It may be listed as available for purchase only after it is built, tested, documented, supported, priced, assigned an accountable support team and approved for customer use. Product pages must state the supported features, deployment model, service terms, limits and support path. Do not accept an order, subscription or payment for a product that has not passed these gates.

## Revenue models and price transparency

Kedu Technologies may use the following commercial models. Every offer must name its model, price basis, inclusions and relevant term before the customer accepts a proposal, subscription or order.

| Revenue model | Example |
| --- | --- |
| Fixed-price projects | Website or mobile application packages with a defined scope and displayed approved price. |
| Custom quotations | Enterprise platforms, integrations and work whose scope depends on discovery. |
| Monthly subscriptions | Hosting, software access and managed IT. |
| Annual subscriptions | Software licences and support agreements. |
| Retainer contracts | Ongoing development and technical advisory capacity. |
| Usage-based billing | API calls, cloud consumption or AI service usage. |
| Hardware margins | Business technology procurement, with equipment and services itemised. |
| Training fees | Corporate and individual training priced by cohort or session. |
| Support contracts | Application and infrastructure maintenance under agreed service levels. |
| Implementation fees | ERP, CRM and cloud deployment against stated deliverables. |

Publish an exact KES amount and package inclusions whenever a fixed-price offer is listed. Do not publish placeholders or invented prices. Complex enterprise work should use a written quotation. Subscription and usage-based offers must disclose billing frequency, units, limits and renewal terms before acceptance.

## Internal Kedu Technologies workspace in Kedu OS

Kedu Technologies is intended to manage its own operations through Kedu OS. Kedu OS should begin as an internal Kedu Holdings platform, with the technology business among its first internal users. This is a future internal operating workspace, not a claim that the current public demo is production-ready. It is also separate from the customer portal.

| Internal domain | Planned capabilities |
| --- | --- |
| Sales and commercial management | Leads, opportunities, enquiries, proposals, quotations, contracts, renewals, revenue pipeline and customer acquisition. |
| Project management | Projects, deliverables, team allocation, sprints, deadlines, milestones, budgets, time tracking, change requests and quality assurance. |
| Technical operations | Application environments, deployment pipelines, infrastructure assets, cloud costs, availability, security incidents, backup and recovery, and support tickets. |
| Financial management | Project income, operating expenses, receivables, payables, staff and contractor costs, subscription revenue and project profitability. |
| People management | Roles, skills, certifications, training and performance records for engineers, consultants, designers, project managers and support staff. |

Enforce staff roles and least-privilege access across these domains. Keep internal financial margins, staff records, credentials, security incidents and internal notes out of customer workspaces. Any integration with existing ERP, Slack, communication or timekeeping tools requires a separate data-flow, permission and security review.

## Website brand and customer portal presentation

The public experience should use blue, white and deep navy, with clear service categories and separate presentations for products, projects and recurring services. It should use dedicated product and solution pages, strong enquiry and consultation actions, responsive desktop and mobile layouts, and technical articles or case studies only when their content is verified.

Show a customer-portal entry point with a clear planned status until authenticated client workspaces are deployed. Do not direct customers to an internal Kedu OS login as though it were their project portal. Until then, visitors must be able to submit an enquiry without signing in. Present delivery process, project evidence and supported capabilities plainly; do not imply every listed capability or proposed product is available on demand.

## Project delivery lifecycle

1. **Lead and enquiry:** the prospect describes the business problem and receives a reference.
2. **Discovery and assessment:** Kedu clarifies users, systems, constraints, risks and requirements.
3. **Proposal and quotation:** Kedu issues a versioned proposal with scope, deliverables, price, schedule, assumptions and support terms.
4. **Contract and initial payment:** the authorised parties accept the agreement and any agreed deposit is recorded.
5. **Project execution:** Kedu records tasks, sprint plans, tests, decisions and progress reports.
6. **Customer review and acceptance:** the customer reviews demonstrations, submits changes and records approval or rejection.
7. **Deployment and handover:** the project records release, training, documentation and credential transfer through an approved secure channel.
8. **Ongoing support:** maintenance, monitoring, renewals and agreed service levels are tracked.

The portal should preserve an audit trail for material changes and approvals. A customer action must show who acted, what changed and when.

## Phased implementation

### Phase 1 — Public enquiry capture and reference

**Live in production:** a validated public form, explicit consent, Supabase persistence, a generated enquiry reference and a customer confirmation. Anonymous visitors receive no direct database read or update access. A narrow database function accepts the enquiry and returns only its reference.

**Interim operations:** authorised Kedu administrators can review stored leads through the Supabase project dashboard. There is no staff inbox, assignment workflow, email/Slack alert, client login or public reference lookup in Phase 1. The next phase adds a staff-facing lead queue so follow-up does not depend on manually inspecting the database.

### Phase 2 — Staff lead workspace

Add real staff authentication, a restricted enquiry queue, assignment, internal notes, status changes, contact history and a follow-up due date. Add notifications only after the team channel and recipients are approved. Store staff identities separately from client identities and do not use the public Kedu OS demo accounts.

### Phase 3 — Client identity and project workspace

Add invited client accounts, organisation membership, MFA and a separate workspace for each project. Each workspace needs its own authorised participants, role checks, milestone dates, requirements, versioned documents, approvals, financial records and communication history. Add authenticated support tickets and preserve project activity history. Enforce organisation and project access on every server request. Do not reveal records through a reference-only lookup.

### Phase 4 — Proposals, agreements and billing

Add versioned proposal review, approval evidence, contract records and project financial records, including invoices, deposits, balances, receipts and recurring-service renewals. Scope financial access to authorised participants in the relevant project workspace. Payment processing requires an approved provider, verified merchant details, callback validation, idempotency, reconciliation and user-approved commercial terms. No payment gateway or e-signature is active as part of Phase 1.

### Phase 5 — Managed services and operational integrations

Add eligible hosting and domain controls, application access links, licence renewals, public service-status notices and expanded support operations. Any connection to Kedu ERP, Slack, staff timekeeping or other internal systems requires a separate data-flow and permission review. None is part of this implementation.

### Phase 6 — Internal Kedu OS operating workspace

Build Kedu OS for internal Kedu Holdings operations, with Kedu Technologies as an early internal user. Use the internal workspace to manage its commercial pipeline, project delivery, technical operations, finances and people records. Treat this as a separate staff system from the customer portal. Stabilise and support internal modules before considering any module for external sale under the product-release gates.

## Phase 1 data and access rules

The enquiry record contains only the information needed to respond: name, organisation, phone, optional email, request type, service division, preferred consultation window, brief, consent version, status, source, reference and timestamps. The form tells customers not to submit passwords, access keys or sensitive security data.

The public role can submit only through the restricted RPC. It cannot select, update or delete enquiry rows. The returned reference is not proof of identity and cannot be used to view the enquiry. A staff workspace with authenticated role checks is required before staff can manage lead status from the website.

A public-facing privacy notice and a Kedu-approved retention period should be defined before intake volume increases. Phase 1 includes request-size limits and a hidden honeypot. A durable rate limit or CAPTCHA should be added before broad paid promotion.

## Phase 1 acceptance criteria

- A valid enquiry can be submitted without an account and is saved once.
- The customer sees a unique `KT-XXXXXXXX` reference and a clear receipt message.
- The API response contains the reference only, not the stored contact or project data.
- Invalid fields, missing consent and oversized requests are rejected with a useful message.
- Missing database configuration or storage errors return an error and do not claim the enquiry was saved.
- Anonymous clients cannot read or modify stored enquiries through Supabase REST or the public API.
- No proposal, contract, invoice, payment, appointment, project or support ticket is automatically created.
- The public page remains separate from Kedu's internal ERP, staff communications and timekeeping.
