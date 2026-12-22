-- Kedu Apartments operations: inventory, bookings, manual till verification, expenses, and audit.
-- No public/customer access is granted by this migration; service_role is the only database API principal.
-- Locations are preserved exactly as supplied. No additional street-level directions were provided.

create table public.kedu_apartments_properties (
  id uuid primary key default gen_random_uuid(),
  property_name text not null unique,
  directions text not null,
  shared_amenities text[] not null default '{}'::text[],
  is_active boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_apartments_property_archive_consistency check ((is_active and archived_at is null) or (not is_active))
);

create table public.kedu_apartments_inventory (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.kedu_apartments_properties(id),
  unit_type text not null check (unit_type in ('single_room', 'studio_bedsitter')),
  total_units integer not null check (total_units >= 0),
  available_units integer not null check (available_units >= 0),
  occupied_units integer not null default 0 check (occupied_units >= 0),
  monthly_rent_ksh integer not null check (monthly_rent_ksh > 0),
  is_active boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_apartments_inventory_counts check (available_units + occupied_units = total_units),
  constraint kedu_apartments_inventory_archive_consistency check ((is_active and archived_at is null) or (not is_active)),
  constraint kedu_apartments_inventory_property_type_unique unique (property_id, unit_type)
);

create table public.kedu_apartment_staff_access (
  user_id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null default '',
  role text not null check (role in ('group_admin', 'property_manager', 'finance')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kedu_apartments_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  inventory_id uuid not null references public.kedu_apartments_inventory(id),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 120),
  customer_phone text not null check (char_length(btrim(customer_phone)) between 7 and 30),
  customer_email text check (customer_email is null or char_length(customer_email) <= 254),
  created_by uuid not null references auth.users(id) on delete restrict,
  requested_months integer not null default 1 check (requested_months between 1 and 36),
  monthly_rent_ksh integer not null check (monthly_rent_ksh > 0),
  booking_status text not null default 'pending_payment' check (booking_status in ('pending_payment', 'paid', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_apartments_booking_code_format check (booking_code ~ '^KAB-[A-F0-9]{12}$')
);

create table public.kedu_apartments_payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.kedu_apartments_bookings(id),
  receipt_code text not null unique,
  till_number text not null default '155684' check (till_number = '155684'),
  amount_ksh integer not null check (amount_ksh > 0),
  payment_proof text not null check (char_length(btrim(payment_proof)) between 1 and 2000),
  customer_supplied_reference text,
  admin_verified_reference text,
  payment_status text not null default 'pending_verification' check (payment_status in ('pending_verification', 'verified')),
  verified_by uuid references auth.users(id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint kedu_apartments_receipt_code_format check (receipt_code ~ '^KAP-[A-F0-9]{12}$'),
  constraint kedu_apartments_payment_verification_consistency check (
    (payment_status = 'pending_verification' and verified_by is null and verified_at is null and admin_verified_reference is null)
    or (payment_status = 'verified' and verified_by is not null and verified_at is not null and admin_verified_reference is not null)
  )
);
create unique index kedu_apartments_admin_reference_unique on public.kedu_apartments_payments (admin_verified_reference) where admin_verified_reference is not null;

create table public.kedu_apartments_expenses (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.kedu_apartments_properties(id),
  expense_category text not null check (expense_category in ('repairs', 'utilities', 'cleaning', 'security', 'supplies', 'staff_pay', 'taxes_fees', 'other')),
  payee text not null check (char_length(btrim(payee)) between 1 and 160),
  amount_ksh integer not null check (amount_ksh > 0),
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  incurred_on date not null,
  recorded_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.kedu_apartments_audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id text not null,
  action text not null,
  actor_id uuid,
  occurred_at timestamptz not null default clock_timestamp(),
  old_row jsonb,
  new_row jsonb
);

comment on table public.kedu_apartments_properties is 'Active property register. Archive by setting is_active=false; never delete operational records.';
comment on column public.kedu_apartments_properties.directions is 'Property directions as confirmed by Kedu; Chala Town has no more specific address supplied.';
comment on table public.kedu_apartments_payments is 'Manual Till 155684 payment evidence. A customer reference is unverified evidence only and never marks revenue paid.';
comment on table public.kedu_apartments_audit_log is 'Append-only record of operational row changes; application roles cannot update or delete audit events.';

insert into public.kedu_apartments_properties (property_name, directions, shared_amenities)
values
  ('Chala Town', 'Chala Town', array['Gated fence', 'Borehole', 'Solar-powered lights']::text[]),
  ('Taveta Town', 'Bypass Tarmack Road, along Mshapa Road, near Holy Power Church', array['Gated fence', 'Borehole', 'Solar-powered lights']::text[]),
  ('Half London', 'Near Jesus Witness in Malukiloriti B', array['Gated fence', 'Borehole', 'Solar-powered lights']::text[]);

insert into public.kedu_apartments_inventory (property_id, unit_type, total_units, available_units, monthly_rent_ksh)
select p.id, v.unit_type, v.units, v.units, v.rent
from public.kedu_apartments_properties p
join (values
  ('Chala Town', 'single_room', 10, 1200),
  ('Taveta Town', 'studio_bedsitter', 9, 4500),
  ('Half London', 'single_room', 10, 1200)
) as v(property_name, unit_type, units, rent) on v.property_name = p.property_name;

create or replace function public.kedu_apartments_append_audit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.kedu_apartments_audit_log (table_name, record_id, action, actor_id, old_row, new_row)
  values (
    tg_table_name,
    coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'), (to_jsonb(new)->>'user_id'), (to_jsonb(old)->>'user_id')),
    tg_op,
    auth.uid(),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create or replace function public.kedu_apartments_prevent_audit_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'Kedu Apartments audit log is append-only' using errcode = '55000';
end;
$$;

create trigger kedu_apartments_audit_no_update_delete
before update or delete on public.kedu_apartments_audit_log
for each row execute function public.kedu_apartments_prevent_audit_mutation();

create trigger kedu_apartments_audit_properties
after insert or update or delete on public.kedu_apartments_properties
for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_inventory
after insert or update or delete on public.kedu_apartments_inventory
for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_staff
 after insert or update or delete on public.kedu_apartment_staff_access
for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_bookings
after insert or update or delete on public.kedu_apartments_bookings
for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_payments
after insert or update or delete on public.kedu_apartments_payments
for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_expenses
after insert or update or delete on public.kedu_apartments_expenses
for each row execute function public.kedu_apartments_append_audit();

create or replace function public.kedu_apartments_create_booking(
  p_actor uuid,
  p_inventory_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null,
  p_requested_months integer default 1
)
returns table (booking_id uuid, booking_code text, payment_receipt_code text, amount_due_ksh integer)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_inventory public.kedu_apartments_inventory%rowtype;
  v_booking_id uuid;
  v_booking_code text;
  v_receipt_code text;
  v_amount integer;
  v_staff_role text;
begin
  select role into v_staff_role from public.kedu_apartment_staff_access
    where user_id = p_actor and is_active and role in ('group_admin', 'property_manager');
  if v_staff_role is null then raise exception 'Active property manager or group admin required' using errcode = '42501'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  if p_customer_name is null or char_length(btrim(p_customer_name)) not between 1 and 120
    or p_customer_phone is null or char_length(btrim(p_customer_phone)) not between 7 and 30
    or (p_customer_email is not null and char_length(p_customer_email) > 254)
    or p_requested_months is null or p_requested_months not between 1 and 36 then
    raise exception 'Invalid booking details' using errcode = '22023';
  end if;
  select * into v_inventory from public.kedu_apartments_inventory where id = p_inventory_id and is_active for share;
  if not found then raise exception 'Inventory unavailable' using errcode = 'P0002'; end if;
  if v_inventory.available_units < 1 then raise exception 'No available inventory' using errcode = '55000'; end if;
  if not exists (select 1 from public.kedu_apartments_properties where id = v_inventory.property_id and is_active) then
    raise exception 'Property unavailable' using errcode = 'P0002';
  end if;
  v_booking_id := gen_random_uuid();
  v_booking_code := 'KAB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  v_receipt_code := 'KAP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  v_amount := v_inventory.monthly_rent_ksh * p_requested_months;
  insert into public.kedu_apartments_bookings(id, booking_code, inventory_id, customer_name, customer_phone, customer_email, created_by, requested_months, monthly_rent_ksh)
  values (v_booking_id, v_booking_code, p_inventory_id, btrim(p_customer_name), btrim(p_customer_phone), nullif(btrim(p_customer_email), ''), p_actor, p_requested_months, v_inventory.monthly_rent_ksh);
  insert into public.kedu_apartments_payments(booking_id, receipt_code, amount_ksh, payment_proof)
  values (v_booking_id, v_receipt_code, v_amount, 'Awaiting manual Till 155684 payment evidence.');
  return query select v_booking_id, v_booking_code, v_receipt_code, v_amount;
end;
$$;

create or replace function public.kedu_apartments_submit_payment_proof(
  p_actor uuid,
  p_booking_id uuid,
  p_payment_proof text,
  p_customer_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_payment_id uuid; v_staff_role text;
begin
  select role into v_staff_role from public.kedu_apartment_staff_access
    where user_id = p_actor and is_active and role in ('group_admin', 'property_manager', 'finance');
  if v_staff_role is null then raise exception 'Active apartment staff required' using errcode = '42501'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  if p_payment_proof is null or char_length(btrim(p_payment_proof)) not between 1 and 2000
    or (p_customer_reference is not null and char_length(p_customer_reference) > 200) then
    raise exception 'Invalid payment evidence' using errcode = '22023';
  end if;
  update public.kedu_apartments_payments
    set payment_proof = btrim(p_payment_proof), customer_supplied_reference = nullif(btrim(p_customer_reference), '')
    where booking_id = p_booking_id and payment_status = 'pending_verification'
    returning id into v_payment_id;
  if v_payment_id is null then raise exception 'Pending payment not found' using errcode = 'P0002'; end if;
  return v_payment_id;
end;
$$;

create or replace function public.kedu_apartments_verify_payment(
  p_payment_id uuid,
  p_verified_reference text,
  p_verified_by uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_payment public.kedu_apartments_payments%rowtype;
  v_booking public.kedu_apartments_bookings%rowtype;
  v_staff_role text;
  v_inventory_id uuid;
begin
  select role into v_staff_role from public.kedu_apartment_staff_access
    where user_id = p_verified_by and is_active and role in ('group_admin', 'finance');
  if v_staff_role is null then raise exception 'Finance or group admin role required' using errcode = '42501'; end if;
  perform set_config('request.jwt.claim.sub', p_verified_by::text, true);
  if p_verified_reference is null or char_length(btrim(p_verified_reference)) not between 1 and 200 then
    raise exception 'Admin-confirmed Till reference required' using errcode = '22023';
  end if;
  select * into v_payment from public.kedu_apartments_payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found' using errcode = 'P0002'; end if;
  if v_payment.payment_status = 'verified' then
    if v_payment.verified_by = p_verified_by and v_payment.admin_verified_reference = btrim(p_verified_reference) then return v_payment.id; end if;
    raise exception 'Payment already verified' using errcode = '55000';
  end if;
  select * into v_booking from public.kedu_apartments_bookings where id = v_payment.booking_id for update;
  if not found or v_booking.booking_status <> 'pending_payment' then raise exception 'Booking is not pending payment' using errcode = '55000'; end if;
  select inventory_id into v_inventory_id from public.kedu_apartments_bookings where id = v_booking.id;
  update public.kedu_apartments_payments
    set payment_status = 'verified', admin_verified_reference = btrim(p_verified_reference), verified_by = p_verified_by, verified_at = clock_timestamp()
    where id = v_payment.id;
  update public.kedu_apartments_bookings set booking_status = 'paid', updated_at = now() where id = v_booking.id;
  update public.kedu_apartments_inventory
    set available_units = available_units - 1, occupied_units = occupied_units + 1, updated_at = now()
    where id = v_inventory_id and is_active and available_units > 0;
  if not found then raise exception 'No available inventory; verification rolled back' using errcode = '55000'; end if;
  return v_payment.id;
end;
$$;

create or replace function public.kedu_apartments_archive_property(p_property_id uuid, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if not exists (select 1 from public.kedu_apartment_staff_access where user_id = p_actor and is_active and role in ('group_admin', 'property_manager')) then
    raise exception 'Active property manager or group admin required' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.kedu_apartments_bookings b join public.kedu_apartments_inventory i on i.id = b.inventory_id
    where i.property_id = p_property_id and b.booking_status = 'pending_payment'
  ) then raise exception 'Resolve pending bookings before archiving this property' using errcode = '55000'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  update public.kedu_apartments_properties set is_active = false, archived_at = clock_timestamp(), updated_at = now() where id = p_property_id and is_active;
  if not found then raise exception 'Active property not found' using errcode = 'P0002'; end if;
  update public.kedu_apartments_inventory set is_active = false, archived_at = clock_timestamp(), updated_at = now() where property_id = p_property_id and is_active;
end;
$$;

create or replace function public.kedu_apartments_archive_inventory(p_inventory_id uuid, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if not exists (select 1 from public.kedu_apartment_staff_access where user_id = p_actor and is_active and role in ('group_admin', 'property_manager')) then
    raise exception 'Active property manager or group admin required' using errcode = '42501';
  end if;
  if exists (select 1 from public.kedu_apartments_bookings where inventory_id = p_inventory_id and booking_status = 'pending_payment') then
    raise exception 'Resolve pending bookings before archiving this room group' using errcode = '55000';
  end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  update public.kedu_apartments_inventory set is_active = false, archived_at = clock_timestamp(), updated_at = now() where id = p_inventory_id and is_active;
  if not found then raise exception 'Active inventory not found' using errcode = 'P0002'; end if;
end;
$$;

create or replace function public.kedu_apartments_register_property(
  p_actor uuid,
  p_property_name text,
  p_directions text,
  p_unit_type text,
  p_units integer,
  p_monthly_rent_ksh integer,
  p_shared_amenities text[] default array['Gated fence', 'Borehole', 'Solar-powered lights']::text[]
)
returns table (property_id uuid, inventory_id uuid)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_role text; v_property_id uuid; v_inventory_id uuid;
begin
  select role into v_role from public.kedu_apartment_staff_access
    where user_id = p_actor and is_active and role in ('group_admin', 'property_manager');
  if v_role is null then raise exception 'Active property manager or group admin required' using errcode = '42501'; end if;
  if p_property_name is null or char_length(btrim(p_property_name)) not between 1 and 120
    or p_directions is null or char_length(btrim(p_directions)) not between 1 and 500
    or p_unit_type not in ('single_room', 'studio_bedsitter')
    or p_units is null or p_units < 0
    or p_monthly_rent_ksh is null or p_monthly_rent_ksh < 1 then
    raise exception 'Invalid property or inventory details' using errcode = '22023';
  end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  insert into public.kedu_apartments_properties(property_name, directions, shared_amenities)
    values (btrim(p_property_name), btrim(p_directions), coalesce(p_shared_amenities, array[]::text[]))
    returning id into v_property_id;
  insert into public.kedu_apartments_inventory(property_id, unit_type, total_units, available_units, monthly_rent_ksh)
    values (v_property_id, p_unit_type, p_units, p_units, p_monthly_rent_ksh)
    returning id into v_inventory_id;
  return query select v_property_id, v_inventory_id;
end;
$$;

create or replace function public.kedu_apartments_update_inventory(
  p_actor uuid, p_inventory_id uuid, p_total_units integer, p_monthly_rent_ksh integer
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_role text; v_occupied integer;
begin
  select role into v_role from public.kedu_apartment_staff_access
    where user_id = p_actor and is_active and role in ('group_admin', 'property_manager');
  if v_role is null then raise exception 'Active property manager or group admin required' using errcode = '42501'; end if;
  if p_total_units is null or p_total_units < 0 or p_monthly_rent_ksh is null or p_monthly_rent_ksh < 1 then
    raise exception 'Inventory count and monthly rent must be valid' using errcode = '22023';
  end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  select occupied_units into v_occupied from public.kedu_apartments_inventory where id = p_inventory_id and is_active for update;
  if not found then raise exception 'Active inventory not found' using errcode = 'P0002'; end if;
  if p_total_units < v_occupied then raise exception 'Total rooms cannot be lower than occupied rooms' using errcode = '55000'; end if;
  update public.kedu_apartments_inventory
    set total_units = p_total_units, available_units = p_total_units - v_occupied,
        monthly_rent_ksh = p_monthly_rent_ksh, updated_at = now()
    where id = p_inventory_id;
end;
$$;

create or replace function public.kedu_apartments_record_expense(
  p_actor uuid, p_property_id uuid, p_category text, p_payee text,
  p_amount_ksh integer, p_description text, p_incurred_on date
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_role text; v_expense_id uuid;
begin
  select role into v_role from public.kedu_apartment_staff_access
    where user_id = p_actor and is_active and role in ('group_admin', 'finance');
  if v_role is null then raise exception 'Finance or group admin role required' using errcode = '42501'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  insert into public.kedu_apartments_expenses(property_id, expense_category, payee, amount_ksh, description, incurred_on, recorded_by)
    values (p_property_id, p_category, btrim(p_payee), p_amount_ksh, btrim(p_description), p_incurred_on, p_actor)
    returning id into v_expense_id;
  return v_expense_id;
end;
$$;

create or replace function public.kedu_apartments_finance_summary(p_actor uuid, p_month_start timestamptz)
returns table (
  verified_revenue_ksh bigint,
  month_to_date_revenue_ksh bigint,
  recorded_expenses_ksh bigint,
  month_to_date_expenses_ksh bigint,
  pending_payment_checks bigint
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare v_role text;
  v_month_start timestamptz;
  v_month_end timestamptz;
  v_month_start_date date;
  v_month_end_date date;
begin
  select role into v_role from public.kedu_apartment_staff_access
    where user_id = p_actor and is_active and role in ('group_admin', 'finance');
  if v_role is null then raise exception 'Finance or group admin role required' using errcode = '42501'; end if;
  if p_month_start is null then raise exception 'Month start is required' using errcode = '22023'; end if;
  v_month_start := date_trunc('month', p_month_start at time zone 'Africa/Nairobi') at time zone 'Africa/Nairobi';
  v_month_end := v_month_start + interval '1 month';
  v_month_start_date := (v_month_start at time zone 'Africa/Nairobi')::date;
  v_month_end_date := (v_month_end at time zone 'Africa/Nairobi')::date;
  return query
    select
      coalesce((select sum(amount_ksh)::bigint from public.kedu_apartments_payments where payment_status = 'verified'), 0),
      coalesce((select sum(amount_ksh)::bigint from public.kedu_apartments_payments where payment_status = 'verified' and verified_at >= v_month_start and verified_at < v_month_end), 0),
      coalesce((select sum(amount_ksh)::bigint from public.kedu_apartments_expenses), 0),
      coalesce((select sum(amount_ksh)::bigint from public.kedu_apartments_expenses where incurred_on >= v_month_start_date and incurred_on < v_month_end_date), 0),
      coalesce((select count(*)::bigint from public.kedu_apartments_payments where payment_status = 'pending_verification'), 0);
end;
$$;

alter table public.kedu_apartments_properties enable row level security;
alter table public.kedu_apartments_inventory enable row level security;
alter table public.kedu_apartment_staff_access enable row level security;
alter table public.kedu_apartments_bookings enable row level security;
alter table public.kedu_apartments_payments enable row level security;
alter table public.kedu_apartments_expenses enable row level security;
alter table public.kedu_apartments_audit_log enable row level security;

revoke all on table public.kedu_apartments_properties, public.kedu_apartments_inventory,
  public.kedu_apartment_staff_access, public.kedu_apartments_bookings,
  public.kedu_apartments_payments, public.kedu_apartments_expenses,
  public.kedu_apartments_audit_log from public, anon, authenticated, service_role;
grant select on table public.kedu_apartments_properties, public.kedu_apartments_inventory,
  public.kedu_apartment_staff_access, public.kedu_apartments_bookings,
  public.kedu_apartments_payments, public.kedu_apartments_expenses,
  public.kedu_apartments_audit_log to service_role;

revoke all on function public.kedu_apartments_append_audit() from public, anon, authenticated;
revoke all on function public.kedu_apartments_prevent_audit_mutation() from public, anon, authenticated;
revoke all on function public.kedu_apartments_create_booking(uuid, uuid, text, text, text, integer) from public, anon, authenticated;
revoke all on function public.kedu_apartments_submit_payment_proof(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.kedu_apartments_verify_payment(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.kedu_apartments_archive_property(uuid, uuid) from public, anon, authenticated;
revoke all on function public.kedu_apartments_archive_inventory(uuid, uuid) from public, anon, authenticated;
revoke all on function public.kedu_apartments_register_property(uuid, text, text, text, integer, integer, text[]) from public, anon, authenticated;
revoke all on function public.kedu_apartments_update_inventory(uuid, uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.kedu_apartments_record_expense(uuid, uuid, text, text, integer, text, date) from public, anon, authenticated;
revoke all on function public.kedu_apartments_finance_summary(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.kedu_apartments_create_booking(uuid, uuid, text, text, text, integer) to service_role;
grant execute on function public.kedu_apartments_submit_payment_proof(uuid, uuid, text, text) to service_role;
grant execute on function public.kedu_apartments_verify_payment(uuid, text, uuid) to service_role;
grant execute on function public.kedu_apartments_archive_property(uuid, uuid) to service_role;
grant execute on function public.kedu_apartments_archive_inventory(uuid, uuid) to service_role;
grant execute on function public.kedu_apartments_register_property(uuid, text, text, text, integer, integer, text[]) to service_role;
grant execute on function public.kedu_apartments_update_inventory(uuid, uuid, integer, integer) to service_role;
grant execute on function public.kedu_apartments_record_expense(uuid, uuid, text, text, integer, text, date) to service_role;
grant execute on function public.kedu_apartments_finance_summary(uuid, timestamptz) to service_role;
