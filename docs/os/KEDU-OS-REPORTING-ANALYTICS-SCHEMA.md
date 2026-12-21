# Kedu OS reporting and analytics schema

**Status:** Design proposal; not applied to a database

**Scope:** Reporting foundations for the Kedu OS retail MVP

**Recommended next build:** Kedu Identity and organizational access foundation

## Design decisions

Kedu OS should keep operational records as the source of truth. Reporting tables should be read models built from approved sales, inventory, procurement, shift and approval events. Reports must link back to source records and must not create a second way to post or edit transactions.

Start with a logical `kedu_analytics` schema in the dedicated Kedu OS PostgreSQL environment. Use permission-checked views for the first dashboards. Add materialized summaries only when measured query volume or latency requires them. Do not place these tables in the public website database or the Kwetu Connect database.

Store timestamps in UTC and retain the local business date in `Africa/Nairobi`. Store KES amounts as integer minor units with an ISO currency code. Do not use floating-point amounts. Facts must include their legal-entity, business-unit and site scope so that row access can be checked independently of the interface.

## Reporting grains and source ownership

| Table | One row represents | Source owner | Main measures |
|---|---|---|---|
| `fact_sales_line` | One posted sale line | Commerce / POS | Quantity, gross, discount, tax and net amounts |
| `fact_tender` | One tender entry for a sale | Commerce / Finance controls | Amount and reconciliation state |
| `fact_inventory_movement` | One immutable stock movement | Inventory | Quantity delta and, where approved, cost delta |
| `fact_goods_receipt_line` | One item line on a received purchase-order delivery | Procurement / Inventory | Ordered, received and discrepancy quantities; accepted cost |
| `fact_purchase_commitment_line` | One approved purchase-order line at an effective version | Procurement | Committed quantity and amount |
| `fact_shift_close` | One submitted cashier shift close | Commerce / Finance controls | Expected and counted tender totals, variance |
| `fact_approval_event` | One request or decision event | Approvals / Audit | Amount, decision, elapsed time and policy outcome |
| `fact_inventory_daily_snapshot` | One product and stock location at the close of one business date | Inventory projection | Opening, closing and reserved quantities; valuation when available |

The source records remain authoritative. Each fact has a source identifier and source version. Corrections arrive as a revised reporting event or a linked reversal. Posted facts are not silently overwritten. Daily inventory snapshots are rebuildable projections of the movement ledger.

## Dimensions

Use conformed dimensions only where reports need stable grouping across domains:

- `dim_business_scope`: legal entity, business unit and site identifiers, names, status and effective dates. A business unit is an operating scope and does not imply incorporation.
- `dim_date`: calendar date, week, month, quarter, year and Kenya public holiday indicator where maintained.
- `dim_product`: product identifier, SKU, category, unit of measure and effective dates. Do not copy descriptions that contain personal data.
- `dim_supplier`: supplier identifier, approved classification and active status. Exclude bank details and private contact data.
- `dim_tender_method`: cash, M-PESA reference, card or other configured method, with reconciliation category. Never store an M-PESA PIN.
- `dim_actor`: internal user identifier and approved reporting label only. Use pseudonymous identifiers by default. Limit named staff reporting to authorized managers and auditors.

Dimension rows need a stable source UUID and `valid_from`, `valid_to` and `is_current` fields when historical labels or assignments matter. Reports should use the dimension version effective at the event time.

## PostgreSQL starter DDL

This is a design sketch. It assumes the Kedu OS core and operational modules will define the referenced identifiers. It is not a migration to apply to the currently inactive Kedu Holdings project.

```sql
create schema if not exists kedu_analytics;

create table kedu_analytics.dim_business_scope (
  scope_key bigint generated always as identity primary key,
  legal_entity_id uuid,
  business_unit_id uuid not null,
  site_id uuid,
  scope_label text not null,
  valid_from timestamptz not null,
  valid_to timestamptz,
  is_current boolean not null default true,
  unique (business_unit_id, site_id, valid_from),
  check (valid_to is null or valid_to > valid_from)
);

create table kedu_analytics.fact_sales_line (
  sale_line_id uuid primary key,
  sale_id uuid not null,
  source_version integer not null default 1,
  scope_key bigint not null references kedu_analytics.dim_business_scope(scope_key),
  business_date date not null,
  occurred_at timestamptz not null,
  product_id uuid not null,
  cashier_user_id uuid,
  quantity numeric(18, 4) not null check (quantity > 0),
  unit_code text not null,
  currency_code char(3) not null default 'KES',
  gross_amount_minor bigint not null,
  discount_amount_minor bigint not null default 0,
  tax_amount_minor bigint not null default 0,
  net_amount_minor bigint not null,
  source_event_id uuid not null unique,
  source_record_version integer not null,
  recorded_at timestamptz not null default now(),
  check (gross_amount_minor >= 0),
  check (discount_amount_minor >= 0),
  check (tax_amount_minor >= 0),
  check (net_amount_minor >= 0),
  check (source_record_version > 0)
);

create index fact_sales_line_scope_date_idx
  on kedu_analytics.fact_sales_line (scope_key, business_date);
create index fact_sales_line_product_date_idx
  on kedu_analytics.fact_sales_line (product_id, business_date);

create table kedu_analytics.fact_tender (
  tender_id uuid primary key,
  sale_id uuid not null,
  scope_key bigint not null references kedu_analytics.dim_business_scope(scope_key),
  business_date date not null,
  method_code text not null,
  currency_code char(3) not null default 'KES',
  amount_minor bigint not null check (amount_minor >= 0),
  reconciliation_status text not null check (
    reconciliation_status in ('not_required', 'unverified', 'matched', 'unmatched', 'reversed')
  ),
  source_event_id uuid not null unique,
  recorded_at timestamptz not null default now()
);

create index fact_tender_scope_date_idx
  on kedu_analytics.fact_tender (scope_key, business_date, method_code);

create table kedu_analytics.fact_inventory_movement (
  movement_id uuid primary key,
  scope_key bigint not null references kedu_analytics.dim_business_scope(scope_key),
  stock_location_id uuid not null,
  product_id uuid not null,
  business_date date not null,
  occurred_at timestamptz not null,
  movement_type text not null,
  quantity_delta numeric(18, 4) not null,
  unit_code text not null,
  currency_code char(3),
  cost_delta_minor bigint,
  reference_type text not null,
  reference_id uuid not null,
  source_event_id uuid not null unique,
  recorded_at timestamptz not null default now()
);

create index fact_inventory_scope_date_idx
  on kedu_analytics.fact_inventory_movement (scope_key, business_date);
create index fact_inventory_product_location_idx
  on kedu_analytics.fact_inventory_movement (product_id, stock_location_id, business_date);

create table kedu_analytics.fact_goods_receipt_line (
  receipt_line_id uuid primary key,
  receipt_id uuid not null,
  purchase_order_id uuid not null,
  scope_key bigint not null references kedu_analytics.dim_business_scope(scope_key),
  supplier_id uuid not null,
  product_id uuid not null,
  business_date date not null,
  ordered_quantity numeric(18, 4) not null,
  received_quantity numeric(18, 4) not null,
  accepted_quantity numeric(18, 4) not null,
  unit_code text not null,
  currency_code char(3) not null default 'KES',
  accepted_amount_minor bigint,
  discrepancy_code text,
  source_event_id uuid not null unique,
  recorded_at timestamptz not null default now(),
  check (ordered_quantity >= 0 and received_quantity >= 0 and accepted_quantity >= 0)
);

create index fact_receipt_scope_date_idx
  on kedu_analytics.fact_goods_receipt_line (scope_key, business_date);

create table kedu_analytics.report_export_audit (
  export_id uuid primary key,
  actor_user_id uuid not null,
  requested_at timestamptz not null default now(),
  report_code text not null,
  scope_filter jsonb not null,
  date_from date,
  date_to date,
  row_count integer,
  file_format text not null,
  outcome text not null check (outcome in ('completed', 'denied', 'failed')),
  correlation_id uuid not null,
  check (row_count is null or row_count >= 0)
);

create index report_export_actor_time_idx
  on kedu_analytics.report_export_audit (actor_user_id, requested_at desc);
```

The production schema should also add the remaining facts from the grain table, conformed date/product/supplier/tender dimensions, foreign keys to the Kedu OS core, and controlled migration tests. The database owner should review partitioning and retention once transaction volumes are known.

## Access control and data handling

Reporting queries must inherit the signed-in user’s current business scope. Implement a database policy or narrowly granted server-side reporting function that checks active Identity memberships for each fact scope. Do not accept scope IDs from the browser as proof of permission. A report export must call the same policy path as an on-screen report and write an audit row with the user, filters, scope and outcome.

Grant ordinary application users read access only to permission-checked views. Keep fact-table writes limited to the ingestion worker or a narrow domain function. Do not give the web client a service-role key. Test both allowed and denied requests for every report, export and scope boundary.

Keep payment references, phone numbers, email addresses, supplier bank details, customer addresses and free-text notes out of the analytics mart unless a defined report needs them. For M-PESA reporting, store the method, amount and reconciliation state. Keep the actual provider reference in the restricted finance source system.

## Data pipeline and quality controls

Operational transactions should emit versioned events through the transactional outbox. The reporting consumer uses `source_event_id` for idempotency and stores source versions. Failed events remain visible for retry and must not appear as complete reports without a freshness indicator.

Track at least these quality checks:

- Source-to-mart row counts and amount totals by business date and scope.
- Duplicate source event IDs and stale source versions.
- Sales with no tender, tenders that exceed sale totals, and unreconciled M-PESA references.
- Stock snapshots that do not reconcile to movement-ledger balances.
- Purchase receipts that exceed approved order quantities or contain unresolved discrepancies.
- Reports whose newest source timestamp is beyond the agreed freshness target.

Every report should show its date range, applied scope, generated time, data freshness and definitions of its measures. Metrics should have versioned definitions so that a later calculation change does not silently rewrite historic exports.

## First dashboard measures

| Measure | Definition |
|---|---|
| Net sales | Sum of posted sale-line net amounts, excluding reversed lines, by business date and scope. |
| Tender mix | Tender amounts grouped by configured method and reconciliation status. Unverified references remain visibly unverified. |
| Stock on hand | Sum of the movement ledger, or a validated daily snapshot, by product and stock location. |
| Stock discrepancy | Count and quantity of approved or pending stock-count differences. |
| Purchase commitments | Approved purchase-order amounts not yet fully received or cancelled. |
| Receiving variance | Difference between ordered, received and accepted quantities for each received line. |
| Approval age | Elapsed time between a request entering an approval queue and its current decision state. |
| Till variance | Counted close amount minus expected amount by tender method and shift. |

A group-level total is available only to users with group-wide scope. Site and business-unit managers receive totals only for their assigned scope.

## Backlog review and priority

The Kedu OS PRD and architecture place Identity and the organizational access foundation before operational modules and finance reporting. The current `/os` route has six demo identities and a signed demo cookie, but no production identity provider, live staff store, invitations, MFA or database-backed roles. The only configured Kedu Holdings Supabase project is inactive, and the repository architecture requires a separate Kedu OS database and deployment boundary.

The highest-priority feature to build is **Kedu Identity foundation**: organization and site scopes, staff invitations, user status, role/permission assignments, session enforcement and append-only audit events. This is a prerequisite for safe inventory, POS, procurement and reporting. The analytics schema can be finalized against those scope identifiers, but the dashboard should wait until operational source records exist.

Recommended sequence:

1. Confirm the Kedu OS hosting/database boundary and pilot legal entity, business unit and site.
2. Implement Kedu Identity and scope-aware authorization in a dedicated OS environment.
3. Add the group registry and append-only audit events.
4. Build inventory and procurement workflows, then the POS vertical slice.
5. Add finance controls and permission-filtered reporting views using this schema.
6. Add scheduled snapshots or a separate warehouse only after operational volume or query latency demonstrates the need.

## Owner inputs needed before live authentication

Production Kedu Identity requires a dedicated active database/auth environment and a deployment boundary separate from the public website. The owner must also confirm the pilot entity/site, identity method for staff, initial roles and permissions, who can invite users, MFA requirements and access-review owner. Until those choices and resources exist, the current `/os` login remains a fictional demo and this schema remains a design proposal.
