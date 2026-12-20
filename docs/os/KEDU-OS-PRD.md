# Kedu OS product requirements document

**Version:** 0.1
**Status:** Draft for owner review; interactive demo foundation implemented; production system not configured
**Date:** 20 December 2026
**Prepared by:** Manus AI

Kedu OS should be a cloud-first group platform built through a hybrid approach: Kedu-owned business applications on proven open foundations. It should support staff first and add controlled supplier and customer access as each workflow is ready. The recommended retail MVP is Kedu Identity, Inventory, Sales/POS and Procurement. Finance approvals and reporting belong beside those modules; Kedu Command is their shared entry point.

## Product purpose

Kedu OS is the operating platform for Kedu Holdings. It should give management a reliable view of approved group activity and give each operating business the workflows, data and permissions it needs.

The platform should separate a business name from a legal entity. Kedu’s public portfolio includes 23 named business lines, but listing a line does not prove that it is an active company or separate legal entity. An owner or authorized administrator must configure which legal entities, business units and sites are live in Kedu OS.

## Product direction

| Decision | Direction for this draft |
|---|---|
| Build model | Hybrid: Kedu owns the business rules, workflows, user experience and data model; the platform uses maintained foundations such as PostgreSQL, authentication and payment-provider APIs. Do not make wholesale adoption of one ERP the default. |
| Hosting | Cloud-first, with support for intermittent connectivity in the field. Offline transaction behavior must be deliberately tested before it can post sales or alter stock. |
| Audience | Internal staff and management are the first users. The design supports invited suppliers and, later, customers. Public customer journeys remain separate from staff administration. |
| Operating model | One group platform with scoped business units, sites and legal entities. Share approved services while keeping records and financial responsibility separated. |
| Application shape | Start as a modular monolith with explicit domain boundaries. Split services only when measured scale, independent release needs or team boundaries justify it. |
| Public website | Keep the customer-facing website separate from Kedu OS. It must not read internal tables directly. |
| AI | Defer AI agents and automated decisions. Add assistive analytics only after source data, permissions and staff workflows are reliable. |

These are proposed baseline decisions from the owner’s stated preference for hybrid development, cloud-first delivery and support for internal and external users. The MVP scope and pilot business still need owner sign-off.

## The first release

The recommendation is four core modules. Finance controls and the command dashboard are supporting capabilities, not two extra standalone applications.

| Module | MVP capability | Explicit boundary |
|---|---|---|
| **Kedu Identity** | Staff invitations, login, MFA for privileged users, role and permission assignment, business/site scope, account suspension and audit history. | No anonymous staff registration. No shared cashier accounts. |
| **Kedu Commerce** | POS checkout, sale receipt, cash tender, M-PESA reference capture, shift open/close, void/return requests and sales totals by outlet. | No live Daraja charge initiation, tax filing or full e-commerce checkout in the first release. M-PESA references are not proof of settlement. |
| **Kedu Operations — Inventory** | Product/SKU catalogue, units of measure, outlet stock, goods receipts, transfers, stock counts, adjustments with reasons and stock movement history. | Batch/expiry, serial tracking, manufacturing recipes and farm production are later work. Complete the needed controls before piloting any line that requires them. |
| **Kedu Operations — Procurement** | Supplier records, purchase requests, approval thresholds, purchase orders, partial goods receipt and supplier invoice/reference capture. | No automatic supplier payment or accounting posting. |
| **Finance controls** | Approval queue, daily sales/tender summary, purchase commitments, reconciliation export and audit trail. | Not a general ledger, tax engine, payroll or statutory reporting system. Confirm accountant requirements before expanding. |
| **Kedu Command** | Shared app shell, current business/site context, assigned tasks and an owner dashboard with permissions-filtered totals. | Not a warehouse or advanced AI analytics platform. |
| **Supplier access** | Invitation-only view of a supplier’s own purchase orders, order acknowledgement and delivery-document upload, if this is confirmed in pilot discovery. | No open sign-up; no visibility into other suppliers, Kedu stock or internal approvals. |

The four core modules follow the earlier retail-starter recommendation. The pilot should cover one verified active outlet and one legal entity. Kedu General Shop or Kedu Hardware could be considered, but neither is selected here. The chosen operation must have an owner-approved item list, opening stock count, prices, users, supplier data and cash-control procedure.

## Users and access

Kedu OS must enforce least privilege at the record level. A role answers what a person may do. A scope answers which legal entity, business unit, site or record they may act on.

| User | Main access | Approval limits |
|---|---|---|
| Group owner / platform administrator | Configure live entities, staff access, reference data and group-wide views. | May not approve their own request when a second approver is required. |
| Finance controller | Read sales and procurement records, reconcile tenders, review exceptions and approve finance actions. | Configurable by entity and value; no self-approval. |
| Procurement officer | Maintain supplier records, prepare purchase requests and issue approved orders. | Cannot approve their own purchase request. |
| Business or site manager | View their assigned operation, authorize local exceptions within policy and manage shifts or stock tasks. | Limit is set by entity policy. |
| Cashier | Open a till shift, record a sale, accept configured tenders and request a void or return. | Cannot edit completed sales or approve their own refund. |
| Stock clerk | Receive goods, transfer stock and perform counts at assigned locations. | Adjustments above a set tolerance require manager approval. |
| Auditor | Read-only access to permitted financial, operational and audit records. | No create, update, delete or approval permissions. |
| Invited supplier | View and respond to their own purchase orders; attach delivery documents. | No Kedu staff console or cross-supplier access. |

Owners and managers may use verified email or mobile sign-in, subject to the selected identity provider. Finance and platform administration require MFA. Every staff account must belong to an active person and expire or be reviewed when their employment or assignment ends.

Customers are a supported future audience. Customer accounts, loyalty and e-commerce are not required for the first internal retail pilot.

## Core workflows

### Purchase to stock

A staff member creates a purchase request with an entity, site, supplier, items, quantities and business reason. The system routes it by the configured approval policy. An authorized buyer issues a purchase order after approval. A stock clerk receives all or part of the order against that purchase order. The receipt creates inventory movements and records differences. The supplier sees only their own order if supplier access is enabled.

### Sale to close

A cashier opens a shift and selects their assigned site. The POS loads active items and prices from approved data. The cashier records the sale and tender. The transaction writes the sale and stock movement atomically so an accepted sale cannot reduce stock twice on retry. At close, the cashier counts cash, records any M-PESA references or settlement totals, and submits the shift. A manager or finance user reviews variances.

### Approval and audit

Requests above policy thresholds enter an approval queue. The requester cannot approve their own request when maker-checker control applies. Approval, rejection, delegation, override and retry actions record the actor, time, scope, reason and affected record. Corrections create reversing entries or adjustments; posted records are not silently overwritten.

## Functional requirements

| ID | Requirement | Acceptance evidence |
|---|---|---|
| IAM-01 | Administrators invite users and assign effective dates, roles and organizational scope. | An invited user cannot access data until the invitation is accepted and an active scope is granted. |
| IAM-02 | Users can belong to more than one approved business unit or site without gaining group-wide access by default. | Test users can read their allowed records and are denied access to another unit’s records through UI and API. |
| IAM-03 | Privileged users use MFA; a terminated or suspended account loses access promptly. | MFA is enforced for admin and finance roles; suspended sessions are rejected. |
| IAM-04 | Access changes and privileged actions create a tamper-resistant audit event. | Audit records identify actor, action, target, scope, time and reason; application roles cannot edit or delete them. |
| POS-01 | A cashier can open a shift and create a sale from the approved item and price list. | The sale has a unique receipt number, cashier, site, time, lines, quantities, unit prices and tender records. |
| POS-02 | Cash and M-PESA reference tenders are recorded distinctly. | The report separates tender type and labels an M-PESA reference as unverified until reconciliation. |
| POS-03 | The system blocks duplicate sale posting on retry. | Replaying the same idempotency key returns the original result and creates no extra stock movement. |
| POS-04 | Voids and returns follow an approval policy. | A cashier can request but cannot self-approve a controlled reversal; both records remain visible. |
| POS-05 | A shift is reconciled at close. | Expected and counted cash, tender totals, variance, submitter and reviewer are recorded. |
| INV-01 | Inventory is held by item and stock location within a business and site. | Users see only authorized locations; every location balance reconciles to its movement ledger. |
| INV-02 | Receipts, transfers, sales and adjustments create immutable stock movements. | A complete movement history reproduces a location’s on-hand balance. |
| INV-03 | Stock adjustments require a reason and optional approval threshold. | High-value or high-quantity adjustments remain pending until approved. |
| INV-04 | Stock counts compare expected and counted quantities. | Count variances create proposed adjustments, not hidden direct balance edits. |
| PRO-01 | Staff can create, approve and convert a purchase request into a purchase order. | The PO preserves the request, approver, supplier, lines, agreed prices and revisions. |
| PRO-02 | Receipts can be partial and can record shortages, overages or damaged items. | Each receipt is linked to a PO and updates stock once; discrepancies appear for review. |
| PRO-03 | Invited suppliers can see only their own purchase orders and attachments. | Authorization tests deny access to another supplier’s data by URL or API. |
| FIN-01 | Management can review sales, tender, purchase commitment and stock movement reports by scope. | Totals are traceable to source transactions and exports respect the user’s scope. |
| FIN-02 | Approval thresholds are configurable by action, entity and value. | A policy change is audited and cannot retroactively alter completed decisions. |
| FIN-03 | M-PESA references and statements can be reconciled without treating a customer-entered reference as verified payment. | Reconciliation records source, match status, unmatched exceptions and reviewer. |
| CMD-01 | Kedu Command shows only measures the signed-in user may access. | A scoped manager cannot infer another entity’s performance through dashboard totals. |
| SYS-01 | Server APIs validate scope and permission independently of client controls. | Automated negative tests cover unauthorized read, create, update, export and approval actions. |
| SYS-02 | Exports include generated time, filters and user scope. | A reviewer can reproduce the report’s source and scope. |
| SYS-03 | The product shows an explicit status when offline or synchronizing. | It never reports a queued offline sale as posted or paid. |

## Data and privacy requirements

Kedu OS will hold staff, supplier and possibly customer personal data. Define each processing purpose, minimize fields, publish the appropriate notice, set retention and deletion rules, and provide a way to handle access and correction requests. Review the design against Kenya’s Data Protection Act and applicable ODPC guidance before live personal data is loaded.[3]

Do not collect M-PESA PINs. Do not place credentials or secrets in source control or browser code. Restrict personal records, supplier documents, payroll and finance details to their required roles. Encrypt transport and provider storage, log administrative access, and test backup restoration before the pilot.

## Quality targets for pilot approval

These are proposed starting targets, not existing service commitments.

| Measure | Proposed target | How to verify |
|---|---|---|
| Availability | 99.5% monthly for cloud application outside planned maintenance. | Monitor successful authenticated requests and publish incident windows. |
| Recovery point | At most 15 minutes of committed data loss for the production database. | Configure backup/log recovery and run a restore exercise. |
| Recovery time | Restore critical staff operations within 4 hours after a declared incident. | Time a documented recovery test. |
| Security | No cross-entity or cross-supplier data exposure in release tests. | Automated access-control tests and manual role review. |
| Posting integrity | No duplicate sale or stock movement on retry. | Idempotency, concurrency and retry tests. |
| Usability | A trained cashier can complete a normal sale and close a shift without administrator help. | Observe pilot staff using realistic products and tills. |

## Rollout plan

1. **Owner discovery:** Confirm the pilot business, legal entity, active site, roles, products, suppliers, approvers, tender policy, tax assumptions and the need for offline sales.
2. **Foundation:** Create the organization and access model, test data separation, invite staff, set up audit and build the command shell.
3. **Vertical pilot:** Deliver one end-to-end purchase receipt and one POS shift, including inventory updates and close reconciliation.
4. **Supplier collaboration:** Enable invited supplier purchase-order responses and document exchange after privacy and access tests pass.
5. **Operational expansion:** Add more sites and business units only after stock and cash reconciliations pass for the first pilot.
6. **Finance and people:** Decide whether to add a general ledger/accounting integration, payroll, HR and time tracking after the operating workflows are stable.

## Pilot exit criteria

The pilot is ready for a controlled rollout when staff can sign in with approved roles; a purchase request can be approved and received; a sale changes stock once; till close reconciles tender totals; exceptions are assigned; every sensitive action is audited; and user scopes cannot cross into another entity, site or supplier. The owner and finance reviewer must approve the opening balances, cash procedures and report definitions before real transactions begin.

## Owner decisions before implementation

1. Confirm the proposed four modules: Identity, Inventory, Sales/POS and Procurement.
2. Select the first active outlet and legal entity. Kedu General Shop and Kedu Hardware are candidates only.
3. Decide whether supplier self-service is required in the first pilot or should follow after internal workflows.
4. Confirm the first users and approval limits, including who may create, approve and reconcile purchases and cash.
5. Confirm tax, receipt, stock-costing and accounting-export expectations with the accountant.
6. Decide whether the first pilot needs offline cash sales and set acceptable conflict-handling rules.
7. Confirm which identity method works for staff and suppliers who may not have company email.

## Public references

Snyk’s public engineering-culture post describes documentation, regular progress sharing, shared metrics and alerts, vertical-slice delivery and the use of tools such as Jira, CircleCI and Slack in its engineering context. This is an operating-practice reference, not a statement about Snyk’s complete enterprise-system stack.[1]

Safaricom’s FY2025 annual report describes digital platforms, cloud and enterprise services, IT systems and enterprise architecture as part of its business model. Kedu should take the integration and platform principles at its own scale, rather than copy a telecom operator’s architecture.[2]

## References

[1]: https://snyk.io/blog/snyk-engineering-culture/ "Engineering culture at Snyk"
[2]: https://www.safaricom.co.ke/images/Downloads/annual-2025-report.pdf "Safaricom Annual Report 2025"
[3]: https://kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31 "Kenya Data Protection Act No. 24 of 2019"
