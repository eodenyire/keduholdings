-- Approved one-time seed for Mama Susan at Half London.
-- Kedu Identity and Kedu Holdings are separate Supabase projects. The principal
-- UUID below is the verified external Kedu Identity key; Holdings has no synced
-- identity projection row for this principal, so the value is explicit here.
-- Payment rows are owner-reported allocations only: no transaction reference,
-- verification, or receipt is asserted by this migration.

begin;

create table public.kedu_apartments_tenant_payment_ledger (
  id uuid primary key default gen_random_uuid(),
  lease_id uuid not null references public.kedu_apartments_leases(id) on delete restrict,
  period_start date not null,
  period_end date not null,
  amount_ksh integer not null check (amount_ksh > 0),
  payment_status text not null default 'reported_unverified'
    check (payment_status in ('reported_unverified', 'verified', 'rejected', 'reversed')),
  report_source text not null default 'owner_attestation'
    check (report_source in ('owner_attestation', 'tenant_submission', 'staff_entry', 'gateway')),
  payment_reference text,
  reported_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by_identity_principal_id uuid,
  receipt_code text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_apartments_payment_period_valid check (period_end >= period_start),
  constraint kedu_apartments_payment_one_lease_period unique (lease_id, period_start, period_end),
  constraint kedu_apartments_payment_verification_fields check (
    (payment_status = 'verified'
      and verified_at is not null
      and verified_by_identity_principal_id is not null
      and receipt_code is not null)
    or
    (payment_status <> 'verified'
      and verified_at is null
      and verified_by_identity_principal_id is null
      and receipt_code is null)
  )
);

create index kedu_apartments_payment_ledger_lease_period_idx
  on public.kedu_apartments_tenant_payment_ledger (lease_id, period_start desc);

create table public.kedu_apartments_tenant_invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_principal_id uuid not null references public.kedu_apartments_tenant_profiles(identity_principal_id) on delete restrict,
  property_id uuid not null references public.kedu_apartments_properties(id) on delete restrict,
  invoice_number text unique,
  period_start date not null,
  period_end date not null,
  status text not null default 'draft' check (status in ('draft', 'issued', 'paid', 'void')),
  subtotal_ksh integer not null check (subtotal_ksh >= 0),
  tax_ksh integer not null default 0 check (tax_ksh >= 0),
  total_ksh integer not null check (total_ksh >= 0),
  due_date date,
  issued_at timestamptz,
  created_by_identity_principal_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_apartments_invoice_period_valid check (period_end >= period_start),
  constraint kedu_apartments_invoice_total_consistent check (total_ksh = subtotal_ksh + tax_ksh),
  constraint kedu_apartments_invoice_tenant_property_period_unique
    unique (tenant_principal_id, property_id, period_start)
);

create index kedu_apartments_tenant_invoices_tenant_period_idx
  on public.kedu_apartments_tenant_invoices (tenant_principal_id, period_start desc);

create table public.kedu_apartments_tenant_invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.kedu_apartments_tenant_invoices(id) on delete restrict,
  lease_id uuid not null references public.kedu_apartments_leases(id) on delete restrict,
  description text not null check (char_length(btrim(description)) between 1 and 500),
  service_period_start date not null,
  service_period_end date not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_amount_ksh integer not null check (unit_amount_ksh >= 0),
  line_total_ksh integer not null check (line_total_ksh >= 0),
  created_at timestamptz not null default now(),
  constraint kedu_apartments_invoice_line_period_valid check (service_period_end >= service_period_start),
  constraint kedu_apartments_invoice_line_total_consistent check (line_total_ksh = quantity * unit_amount_ksh),
  constraint kedu_apartments_invoice_one_line_per_lease unique (invoice_id, lease_id)
);

comment on table public.kedu_apartments_tenant_payment_ledger is
  'Per-lease rent-period ledger entries. Owner attestations remain unverified until finance reconciliation; this table does not create receipts.';
comment on table public.kedu_apartments_tenant_invoices is
  'Apartments tenant invoices. Draft invoices are not issued and may have no invoice number or due date.';
comment on table public.kedu_apartments_tenant_invoice_lines is
  'Lease-linked item lines for Apartments tenant invoices.';

alter table public.kedu_apartments_tenant_payment_ledger enable row level security;
alter table public.kedu_apartments_tenant_invoices enable row level security;
alter table public.kedu_apartments_tenant_invoice_lines enable row level security;

revoke all on table public.kedu_apartments_tenant_payment_ledger,
  public.kedu_apartments_tenant_invoices,
  public.kedu_apartments_tenant_invoice_lines from public, anon, authenticated, service_role;
grant select, insert, update on table public.kedu_apartments_tenant_payment_ledger,
  public.kedu_apartments_tenant_invoices,
  public.kedu_apartments_tenant_invoice_lines to service_role;

create trigger kedu_apartments_audit_tenant_payment_ledger
  after insert or update or delete on public.kedu_apartments_tenant_payment_ledger
  for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_tenant_invoices
  after insert or update or delete on public.kedu_apartments_tenant_invoices
  for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_tenant_invoice_lines
  after insert or update or delete on public.kedu_apartments_tenant_invoice_lines
  for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_tenant_profiles
  after insert or update or delete on public.kedu_apartments_tenant_profiles
  for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_leases
  after insert or update or delete on public.kedu_apartments_leases
  for each row execute function public.kedu_apartments_append_audit();

do $seed$
declare
  -- Verified against Kedu Identity immediately before this migration was prepared.
  v_principal_id constant uuid := 'fdcac09f-dd11-4fc9-b89a-6bf370f7264b';
  v_profile_id uuid;
  v_property_id uuid;
  v_inventory_id uuid;
  v_available_units integer;
  v_occupied_units integer;
  v_total_units integer;
  v_monthly_rent integer;
  v_lease_id uuid;
  v_existing_principal_id uuid;
  v_existing_inventory_id uuid;
  v_existing_start date;
  v_existing_end date;
  v_existing_rent integer;
  v_existing_balance integer;
  v_existing_status text;
  v_inserted_leases integer := 0;
  v_lease_ids uuid[] := array[]::uuid[];
  v_room integer;
  v_label text;
  v_invoice_id uuid;
  v_invoice_status text;
  v_invoice_number text;
  v_invoice_due_date date;
  v_invoice_period_end date;
  v_invoice_subtotal integer;
  v_invoice_tax integer;
  v_invoice_total integer;
  v_ledger_rows integer;
  v_ledger_valid boolean;
  v_line_rows integer;
  v_lines_valid boolean;
  v_line_total bigint;
begin
  -- Prevent concurrent lease creation while checking labels and adjusting inventory.
  lock table public.kedu_apartments_leases in share row exclusive mode;

  select p.id, i.id, i.available_units, i.occupied_units, i.total_units, i.monthly_rent_ksh
    into strict v_property_id, v_inventory_id, v_available_units, v_occupied_units, v_total_units, v_monthly_rent
  from public.kedu_apartments_properties p
  join public.kedu_apartments_inventory i on i.property_id = p.id
  where p.property_name = 'Half London'
    and p.is_active
    and i.unit_type = 'single_room'
    and i.is_active
  for update of i;

  if v_total_units <> 10 or v_monthly_rent <> 1200
     or v_available_units + v_occupied_units <> v_total_units then
    raise exception 'Half London single-room inventory differs from the approved seed assumptions';
  end if;

  insert into public.kedu_apartments_tenant_profiles (identity_principal_id, full_name, status)
  values (v_principal_id, 'Mama Susan', 'active')
  on conflict (identity_principal_id) do nothing
  returning id into v_profile_id;

  if v_profile_id is null then
    select id, full_name, status into strict v_profile_id, v_label, v_existing_status
    from public.kedu_apartments_tenant_profiles
    where identity_principal_id = v_principal_id
    for update;
    if v_label <> 'Mama Susan' or v_existing_status <> 'active' then
      raise exception 'Existing tenant profile conflicts with the approved seed';
    end if;
  end if;

  for v_room in 1..3 loop
    v_label := 'Half London Room ' || v_room::text;
    v_lease_id := null;
    v_existing_principal_id := null;
    v_existing_inventory_id := null;
    v_existing_start := null;
    v_existing_end := null;
    v_existing_rent := null;
    v_existing_balance := null;
    v_existing_status := null;

    select id, tenant_principal_id, inventory_id, lease_start, lease_end,
           monthly_rent_ksh, balance_ksh, status
      into v_lease_id, v_existing_principal_id, v_existing_inventory_id, v_existing_start,
           v_existing_end, v_existing_rent, v_existing_balance, v_existing_status
    from public.kedu_apartments_leases
    where property_id = v_property_id and unit_label = v_label and status = 'active'
    order by created_at
    limit 1;

    if v_lease_id is null then
      if v_available_units - v_inserted_leases <= 0 then
        raise exception 'Not enough available Half London units for the approved three-room seed';
      end if;
      insert into public.kedu_apartments_leases (
        tenant_principal_id, property_id, inventory_id, unit_label, lease_start,
        lease_end, monthly_rent_ksh, balance_ksh, status, created_by_identity_principal_id
      ) values (
        v_principal_id, v_property_id, v_inventory_id, v_label, date '2026-11-01',
        null, 1200, 0, 'active', null
      ) returning id into v_lease_id;
      v_inserted_leases := v_inserted_leases + 1;
    elsif v_existing_principal_id <> v_principal_id
       or v_existing_inventory_id <> v_inventory_id
       or v_existing_start <> date '2026-11-01'
       or v_existing_end is not null
       or v_existing_rent <> 1200
       or v_existing_balance <> 0
       or v_existing_status <> 'active' then
      raise exception 'Existing active lease for % conflicts with the approved seed', v_label;
    end if;

    v_lease_ids := array_append(v_lease_ids, v_lease_id);
  end loop;

  if cardinality(v_lease_ids) <> 3 then
    raise exception 'Expected exactly three approved Half London leases';
  end if;

  if v_inserted_leases > 0 then
    if v_available_units < v_inserted_leases then
      raise exception 'Inventory availability changed during the lease seed';
    end if;
    update public.kedu_apartments_inventory
       set available_units = available_units - v_inserted_leases,
           occupied_units = occupied_units + v_inserted_leases,
           updated_at = now()
     where id = v_inventory_id
       and available_units >= v_inserted_leases;
    if not found then
      raise exception 'Could not atomically update Half London occupancy';
    end if;
  end if;

  insert into public.kedu_apartments_tenant_payment_ledger (
    lease_id, period_start, period_end, amount_ksh, payment_status,
    report_source, payment_reference, reported_at, verified_at,
    verified_by_identity_principal_id, receipt_code, notes
  )
  select lease_id, period_start, period_end, 1200, 'reported_unverified',
         'owner_attestation', null, now(), null, null, null,
         'Owner-reported per approved seed dated 2026-12-27; not independently reconciled.'
  from unnest(v_lease_ids) as lease_ids(lease_id)
  cross join (values
    (date '2026-11-01', date '2026-11-30'),
    (date '2026-12-01', date '2026-12-31')
  ) as periods(period_start, period_end)
  on conflict (lease_id, period_start, period_end) do nothing;

  select count(*)::integer,
         coalesce(bool_and(amount_ksh = 1200
           and payment_status = 'reported_unverified'
           and report_source = 'owner_attestation'
           and payment_reference is null
           and verified_at is null
           and verified_by_identity_principal_id is null
           and receipt_code is null), false)
    into v_ledger_rows, v_ledger_valid
  from public.kedu_apartments_tenant_payment_ledger
  where lease_id = any(v_lease_ids)
    and (period_start, period_end) in (
      (date '2026-11-01', date '2026-11-30'),
      (date '2026-12-01', date '2026-12-31')
    );

  if v_ledger_rows <> 6 or not v_ledger_valid then
    raise exception 'Payment ledger did not resolve to six unverified KSh1,200 room-period entries';
  end if;

  insert into public.kedu_apartments_tenant_invoices (
    tenant_principal_id, property_id, invoice_number, period_start, period_end,
    status, subtotal_ksh, tax_ksh, total_ksh, due_date, issued_at,
    created_by_identity_principal_id
  ) values (
    v_principal_id, v_property_id, null, date '2027-01-01', date '2027-01-31',
    'draft', 3600, 0, 3600, null, null, null
  )
  on conflict (tenant_principal_id, property_id, period_start) do nothing
  returning id into v_invoice_id;

  if v_invoice_id is null then
    select id, status, invoice_number, due_date, period_end,
           subtotal_ksh, tax_ksh, total_ksh
      into strict v_invoice_id, v_invoice_status, v_invoice_number, v_invoice_due_date,
           v_invoice_period_end, v_invoice_subtotal, v_invoice_tax, v_invoice_total
    from public.kedu_apartments_tenant_invoices
    where tenant_principal_id = v_principal_id
      and property_id = v_property_id
      and period_start = date '2027-01-01'
    for update;
    if v_invoice_status <> 'draft' or v_invoice_number is not null
       or v_invoice_due_date is not null or v_invoice_period_end <> date '2027-01-31'
       or v_invoice_subtotal <> 3600 or v_invoice_tax <> 0 or v_invoice_total <> 3600 then
      raise exception 'Existing January 2027 invoice conflicts with the approved draft seed';
    end if;
  end if;

  for v_room in 1..3 loop
    v_label := 'Half London Room ' || v_room::text;
    insert into public.kedu_apartments_tenant_invoice_lines (
      invoice_id, lease_id, description, service_period_start, service_period_end,
      quantity, unit_amount_ksh, line_total_ksh
    ) values (
      v_invoice_id, v_lease_ids[v_room], 'January 2027 rent - ' || v_label,
      date '2027-01-01', date '2027-01-31', 1, 1200, 1200
    ) on conflict (invoice_id, lease_id) do nothing;
  end loop;

  select count(*)::integer,
         coalesce(bool_and(quantity = 1
           and unit_amount_ksh = 1200
           and line_total_ksh = 1200
           and service_period_start = date '2027-01-01'
           and service_period_end = date '2027-01-31'), false),
         coalesce(sum(line_total_ksh), 0)
    into v_line_rows, v_lines_valid, v_line_total
  from public.kedu_apartments_tenant_invoice_lines
  where invoice_id = v_invoice_id;

  if v_line_rows <> 3 or not v_lines_valid or v_line_total <> 3600 then
    raise exception 'January 2027 draft invoice did not resolve to three KSh1,200 room lines';
  end if;
end;
$seed$;

commit;
