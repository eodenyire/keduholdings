-- Customer booking journey for Kedu Apartments.
-- Existing inventory remains monthly-only. No inventory conversion, prices, bookings,
-- payments, invoices, or receipts are seeded by this migration.

alter table public.kedu_apartments_inventory
  add column booking_mode text not null default 'monthly'
    check (booking_mode in ('monthly', 'short_stay')),
  add column furnished boolean not null default false,
  add column nightly_rate_ksh integer,
  add constraint kedu_apartments_short_stay_configuration check (
    (booking_mode = 'monthly' and nightly_rate_ksh is null)
    or (booking_mode = 'short_stay' and furnished and nightly_rate_ksh is not null and nightly_rate_ksh > 0 and occupied_units = 0)
  );

create table public.kedu_apartments_customer_profiles (
  id uuid primary key default gen_random_uuid(),
  identity_auth_user_id uuid not null unique,
  email text not null check (char_length(email) between 3 and 320),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  phone text not null check (char_length(btrim(phone)) between 7 and 30),
  applicant_status text not null default 'pending_review'
    check (applicant_status in ('pending_review', 'approved', 'declined')),
  reviewed_by uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((applicant_status = 'pending_review' and reviewed_by is null and reviewed_at is null)
    or (applicant_status <> 'pending_review' and reviewed_by is not null and reviewed_at is not null))
);

create table public.kedu_apartments_customer_booking_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique,
  customer_profile_id uuid not null references public.kedu_apartments_customer_profiles(id) on delete restrict,
  inventory_id uuid not null references public.kedu_apartments_inventory(id) on delete restrict,
  stay_type text not null check (stay_type in ('monthly', 'short_stay')),
  start_date date not null,
  end_date date not null,
  requested_months integer,
  rate_ksh integer not null check (rate_ksh > 0),
  quoted_amount_ksh integer,
  request_status text not null default 'pending_review'
    check (request_status in ('pending_review', 'payment_due', 'payment_submitted', 'confirmed', 'declined')),
  reviewed_by uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date > start_date),
  check ((stay_type = 'monthly' and requested_months between 1 and 36)
    or (stay_type = 'short_stay' and requested_months is null)),
  check ((request_status = 'pending_review' and quoted_amount_ksh is null and reviewed_by is null and reviewed_at is null)
    or (request_status = 'declined' and quoted_amount_ksh is null and reviewed_by is not null and reviewed_at is not null)
    or (request_status in ('payment_due', 'payment_submitted', 'confirmed') and quoted_amount_ksh > 0 and reviewed_by is not null and reviewed_at is not null))
);
create index kedu_apartments_customer_request_queue on public.kedu_apartments_customer_booking_requests (request_status, created_at desc);
create index kedu_apartments_customer_request_inventory_dates on public.kedu_apartments_customer_booking_requests (inventory_id, start_date, end_date)
  where request_status in ('payment_due', 'payment_submitted', 'confirmed');

create table public.kedu_apartments_customer_booking_payments (
  id uuid primary key default gen_random_uuid(),
  booking_request_id uuid not null unique references public.kedu_apartments_customer_booking_requests(id) on delete restrict,
  amount_ksh integer not null check (amount_ksh > 0),
  payment_proof text not null check (char_length(btrim(payment_proof)) between 1 and 2000),
  customer_supplied_reference text check (customer_supplied_reference is null or char_length(customer_supplied_reference) <= 200),
  payment_status text not null default 'pending_verification' check (payment_status in ('pending_verification', 'verified')),
  till_number text not null default '155684' check (till_number = '155684'),
  admin_verified_reference text,
  verified_by uuid references auth.users(id) on delete restrict,
  verified_at timestamptz,
  receipt_code text unique,
  created_at timestamptz not null default now(),
  check ((payment_status = 'pending_verification' and admin_verified_reference is null and verified_by is null and verified_at is null and receipt_code is null)
    or (payment_status = 'verified' and admin_verified_reference is not null and verified_by is not null and verified_at is not null and receipt_code is not null))
);
create unique index kedu_apartments_customer_admin_reference_unique
  on public.kedu_apartments_customer_booking_payments (admin_verified_reference)
  where admin_verified_reference is not null;

comment on column public.kedu_apartments_inventory.booking_mode is 'Explicit staff choice; all pre-existing inventory is monthly-only until configured otherwise.';
comment on column public.kedu_apartments_inventory.nightly_rate_ksh is 'Staff-configured price per night for furnished short-stay inventory; never inferred from monthly rent.';
comment on table public.kedu_apartments_customer_profiles is 'Self-registered prospective customer review; this is not a Kedu Identity membership or tenant portal assignment.';
comment on table public.kedu_apartments_customer_booking_requests is 'Customer requests are not bookings until staff approves and payment is verified; requested dates are capacity-checked on approval.';
comment on table public.kedu_apartments_customer_booking_payments is 'Customer-entered Till evidence remains unverified until Finance reconciliation; receipt_code is generated only after verification.';

create trigger kedu_apartments_audit_customer_profiles
  after insert or update or delete on public.kedu_apartments_customer_profiles
  for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_customer_booking_requests
  after insert or update or delete on public.kedu_apartments_customer_booking_requests
  for each row execute function public.kedu_apartments_append_audit();
create trigger kedu_apartments_audit_customer_booking_payments
  after insert or update or delete on public.kedu_apartments_customer_booking_payments
  for each row execute function public.kedu_apartments_append_audit();

create or replace function public.kedu_apartments_guard_customer_inventory()
returns trigger
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_today date := (now() at time zone 'Africa/Nairobi')::date;
  v_peak integer;
begin
  if old.booking_mode is distinct from new.booking_mode and exists (
    select 1 from public.kedu_apartments_customer_booking_requests r
    where r.inventory_id = old.id
      and (r.request_status in ('pending_review','payment_due','payment_submitted')
        or (r.request_status = 'confirmed' and r.end_date > v_today))
  ) then
    raise exception 'Resolve active customer requests before changing inventory booking mode' using errcode = '55000';
  end if;
  if old.is_active and not new.is_active and exists (
    select 1 from public.kedu_apartments_customer_booking_requests r
    where r.inventory_id = old.id
      and (r.request_status in ('pending_review','payment_due','payment_submitted')
        or (r.request_status = 'confirmed' and r.end_date > v_today))
  ) then
    raise exception 'Resolve active customer requests before archiving inventory' using errcode = '55000';
  end if;
  if new.total_units < old.total_units or new.available_units < old.available_units then
    if new.booking_mode = 'short_stay' then
      select coalesce(max((
        select count(*) from public.kedu_apartments_customer_booking_requests r
        where r.inventory_id = old.id and r.request_status in ('payment_due','payment_submitted','confirmed')
          and r.end_date > v_today and r.start_date <= candidate.start_on and r.end_date > candidate.start_on
      )), 0)::integer into v_peak
      from (
        select v_today as start_on
        union
        select r.start_date from public.kedu_apartments_customer_booking_requests r
        where r.inventory_id = old.id and r.request_status in ('payment_due','payment_submitted','confirmed')
          and r.end_date > v_today and r.start_date > v_today
      ) candidate;
      if v_peak > new.total_units then raise exception 'Room count cannot be reduced below approved short-stay capacity' using errcode = '55000'; end if;
    else
      select coalesce(max((
        select count(*) from public.kedu_apartments_customer_booking_requests r
        where r.inventory_id = old.id and r.request_status in ('payment_due','payment_submitted')
          and r.end_date > v_today and r.start_date <= candidate.start_on and r.end_date > candidate.start_on
      )), 0)::integer into v_peak
      from (
        select v_today as start_on
        union
        select r.start_date from public.kedu_apartments_customer_booking_requests r
        where r.inventory_id = old.id and r.request_status in ('payment_due','payment_submitted')
          and r.end_date > v_today and r.start_date > v_today
      ) candidate;
      if v_peak > new.available_units then raise exception 'Available room count cannot be reduced below approved monthly request capacity' using errcode = '55000'; end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger kedu_apartments_guard_customer_inventory
  before update of total_units, available_units, booking_mode, is_active on public.kedu_apartments_inventory
  for each row execute function public.kedu_apartments_guard_customer_inventory();

create or replace function public.kedu_apartments_customer_submit_profile(
  p_identity_auth_user_id uuid, p_email text, p_full_name text, p_phone text
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_id uuid; v_status text;
begin
  if p_identity_auth_user_id is null or p_email is null or char_length(btrim(p_email)) not between 3 and 320
    or p_full_name is null or char_length(btrim(p_full_name)) not between 1 and 160
    or p_phone is null or char_length(btrim(p_phone)) not between 7 and 30 then
    raise exception 'Valid customer details are required' using errcode = '22023';
  end if;
  perform set_config('request.jwt.claim.sub', p_identity_auth_user_id::text, true);
  select id, applicant_status into v_id, v_status from public.kedu_apartments_customer_profiles
    where identity_auth_user_id = p_identity_auth_user_id for update;
  if found then
    if v_status = 'declined' then raise exception 'Customer application is not eligible for resubmission; contact Kedu' using errcode = '55000'; end if;
    if v_status = 'pending_review' then
      update public.kedu_apartments_customer_profiles
        set email = lower(btrim(p_email)), full_name = btrim(p_full_name), phone = btrim(p_phone), updated_at = now()
        where id = v_id;
    end if;
    return v_id;
  end if;
  insert into public.kedu_apartments_customer_profiles(identity_auth_user_id, email, full_name, phone)
    values (p_identity_auth_user_id, lower(btrim(p_email)), btrim(p_full_name), btrim(p_phone)) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.kedu_apartments_customer_create_request(
  p_identity_auth_user_id uuid, p_inventory_id uuid, p_stay_type text, p_start_date date, p_end_date date, p_requested_months integer default null
) returns table (request_id uuid, request_code text)
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_profile public.kedu_apartments_customer_profiles%rowtype;
  v_inventory public.kedu_apartments_inventory%rowtype;
  v_property_active boolean;
  v_id uuid;
  v_code text;
  v_months integer;
  v_rate integer;
begin
  if p_identity_auth_user_id is null or p_stay_type is null or p_stay_type not in ('monthly', 'short_stay')
    or p_start_date is null or p_end_date is null or p_end_date <= p_start_date
    or p_start_date < (now() at time zone 'Africa/Nairobi')::date then
    raise exception 'Valid future stay dates and stay type are required' using errcode = '22023';
  end if;
  select * into v_profile from public.kedu_apartments_customer_profiles
    where identity_auth_user_id = p_identity_auth_user_id and applicant_status = 'approved';
  if not found then raise exception 'Approved customer application required' using errcode = '42501'; end if;
  select * into v_inventory from public.kedu_apartments_inventory where id = p_inventory_id and is_active for share;
  if not found then raise exception 'Selected inventory is unavailable' using errcode = 'P0002'; end if;
  select p.is_active into v_property_active from public.kedu_apartments_properties p where p.id = v_inventory.property_id;
  if not coalesce(v_property_active, false) then raise exception 'Selected property is unavailable' using errcode = 'P0002'; end if;

  if p_stay_type = 'short_stay' then
    if v_inventory.booking_mode <> 'short_stay' or not v_inventory.furnished or v_inventory.nightly_rate_ksh is null then
      raise exception 'This item is not configured for short stays' using errcode = '55000';
    end if;
    if p_requested_months is not null then raise exception 'Short-stay requests use dates, not rental months' using errcode = '22023'; end if;
    v_months := null;
    v_rate := v_inventory.nightly_rate_ksh;
  else
    if v_inventory.booking_mode <> 'monthly' then raise exception 'This item is not configured for monthly rental' using errcode = '55000'; end if;
    if p_requested_months is null or p_requested_months not between 1 and 36 then raise exception 'Rental term must be between 1 and 36 months' using errcode = '22023'; end if;
    if p_end_date <> (p_start_date + make_interval(months => p_requested_months))::date then raise exception 'Rental end date must match the selected monthly term' using errcode = '22023'; end if;
    v_months := p_requested_months;
    v_rate := v_inventory.monthly_rent_ksh;
  end if;

  v_id := gen_random_uuid();
  v_code := 'KAR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  perform set_config('request.jwt.claim.sub', p_identity_auth_user_id::text, true);
  insert into public.kedu_apartments_customer_booking_requests(
    id, request_code, customer_profile_id, inventory_id, stay_type, start_date, end_date, requested_months, rate_ksh
  ) values (v_id, v_code, v_profile.id, v_inventory.id, p_stay_type, p_start_date, p_end_date, v_months, v_rate);
  return query select v_id, v_code;
end;
$$;

create or replace function public.kedu_apartments_customer_submit_payment(
  p_identity_auth_user_id uuid, p_request_id uuid, p_payment_proof text, p_customer_reference text default null
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_request public.kedu_apartments_customer_booking_requests%rowtype; v_profile_id uuid; v_id uuid;
begin
  if p_payment_proof is null or char_length(btrim(p_payment_proof)) not between 1 and 2000
    or (p_customer_reference is not null and char_length(p_customer_reference) > 200) then
    raise exception 'Payment evidence is required' using errcode = '22023';
  end if;
  select id into v_profile_id from public.kedu_apartments_customer_profiles
    where identity_auth_user_id = p_identity_auth_user_id and applicant_status = 'approved';
  if not found then raise exception 'Approved customer application required' using errcode = '42501'; end if;
  select * into v_request from public.kedu_apartments_customer_booking_requests
    where id = p_request_id and customer_profile_id = v_profile_id for update;
  if not found or v_request.request_status <> 'payment_due' or v_request.quoted_amount_ksh is null then
    raise exception 'Only an approved request can receive payment evidence' using errcode = '55000';
  end if;
  perform set_config('request.jwt.claim.sub', p_identity_auth_user_id::text, true);
  insert into public.kedu_apartments_customer_booking_payments(
    booking_request_id, amount_ksh, payment_proof, customer_supplied_reference
  ) values (v_request.id, v_request.quoted_amount_ksh, btrim(p_payment_proof), nullif(btrim(p_customer_reference), ''))
  returning id into v_id;
  update public.kedu_apartments_customer_booking_requests set request_status = 'payment_submitted', updated_at = now() where id = v_request.id;
  return v_id;
end;
$$;

create or replace function public.kedu_apartments_admin_review_applicant(
  p_actor uuid, p_profile_id uuid, p_approved boolean
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_role text; v_id uuid;
begin
  select role into v_role from public.kedu_apartment_staff_access where user_id = p_actor and is_active and role in ('group_admin','property_manager');
  if v_role is null then raise exception 'Active property manager or group admin required' using errcode = '42501'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  update public.kedu_apartments_customer_profiles set applicant_status = case when p_approved then 'approved' else 'declined' end,
    reviewed_by = p_actor, reviewed_at = clock_timestamp(), updated_at = now()
    where id = p_profile_id and applicant_status = 'pending_review' returning id into v_id;
  if v_id is null then raise exception 'Pending customer application not found' using errcode = 'P0002'; end if;
  return v_id;
end;
$$;

create or replace function public.kedu_apartments_admin_review_booking_request(
  p_actor uuid, p_request_id uuid, p_approved boolean
) returns table (request_id uuid, quoted_amount_ksh integer)
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_role text;
  v_request public.kedu_apartments_customer_booking_requests%rowtype;
  v_inventory public.kedu_apartments_inventory%rowtype;
  v_applicant_status text;
  v_active_count integer;
  v_amount bigint;
begin
  select role into v_role from public.kedu_apartment_staff_access where user_id = p_actor and is_active and role in ('group_admin','property_manager');
  if v_role is null then raise exception 'Active property manager or group admin required' using errcode = '42501'; end if;
  select * into v_request from public.kedu_apartments_customer_booking_requests where id = p_request_id for update;
  if not found or v_request.request_status <> 'pending_review' then raise exception 'Pending booking request not found' using errcode = 'P0002'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  if not p_approved then
    update public.kedu_apartments_customer_booking_requests set request_status = 'declined', reviewed_by = p_actor,
      reviewed_at = clock_timestamp(), updated_at = now() where id = v_request.id;
    return query select v_request.id, null::integer;
    return;
  end if;
  select applicant_status into v_applicant_status from public.kedu_apartments_customer_profiles
    where id = v_request.customer_profile_id;
  if v_applicant_status is distinct from 'approved' then
    raise exception 'Customer application must be approved before a room request can be approved' using errcode = '55000';
  end if;
  select * into v_inventory from public.kedu_apartments_inventory where id = v_request.inventory_id and is_active for update;
  if not found or not exists (select 1 from public.kedu_apartments_properties p where p.id = v_inventory.property_id and p.is_active) then
    raise exception 'Selected inventory is unavailable' using errcode = 'P0002';
  end if;
  if v_request.stay_type = 'short_stay' then
    if v_inventory.booking_mode <> 'short_stay' or not v_inventory.furnished or v_inventory.nightly_rate_ksh is null or v_inventory.occupied_units <> 0 then
      raise exception 'Short-stay inventory is not configured' using errcode = '55000';
    end if;
    select coalesce(max((
      select count(*) from public.kedu_apartments_customer_booking_requests r
      where r.inventory_id = v_inventory.id and r.id <> v_request.id
        and r.request_status in ('payment_due','payment_submitted','confirmed')
        and r.start_date <= candidate.start_on and r.end_date > candidate.start_on
    )), 0)::integer into v_active_count
    from (
      select v_request.start_date as start_on
      union
      select r.start_date from public.kedu_apartments_customer_booking_requests r
      where r.inventory_id = v_inventory.id and r.id <> v_request.id
        and r.request_status in ('payment_due','payment_submitted','confirmed')
        and r.start_date > v_request.start_date and r.start_date < v_request.end_date
    ) candidate;
    if v_active_count >= v_inventory.total_units then raise exception 'No capacity for the selected dates' using errcode = '55000'; end if;
    v_amount := v_inventory.nightly_rate_ksh * (v_request.end_date - v_request.start_date);
  else
    if v_inventory.booking_mode <> 'monthly' then raise exception 'Monthly rental inventory is not configured' using errcode = '55000'; end if;
    select coalesce(max((
      select count(*) from public.kedu_apartments_customer_booking_requests r
      where r.inventory_id = v_inventory.id and r.id <> v_request.id
        and r.request_status in ('payment_due','payment_submitted')
        and r.start_date <= candidate.start_on and r.end_date > candidate.start_on
    )), 0)::integer into v_active_count
    from (
      select v_request.start_date as start_on
      union
      select r.start_date from public.kedu_apartments_customer_booking_requests r
      where r.inventory_id = v_inventory.id and r.id <> v_request.id
        and r.request_status in ('payment_due','payment_submitted')
        and r.start_date > v_request.start_date and r.start_date < v_request.end_date
    ) candidate;
    if v_active_count >= v_inventory.available_units then raise exception 'No monthly capacity for the selected dates' using errcode = '55000'; end if;
    v_amount := v_inventory.monthly_rent_ksh * v_request.requested_months;
  end if;
  if v_amount <= 0 or v_amount > 100000000 then raise exception 'Approved amount is outside the supported range' using errcode = '22003'; end if;
  update public.kedu_apartments_customer_booking_requests set request_status = 'payment_due',
    rate_ksh = case when v_request.stay_type = 'short_stay' then v_inventory.nightly_rate_ksh else v_inventory.monthly_rent_ksh end,
    quoted_amount_ksh = v_amount::integer, reviewed_by = p_actor, reviewed_at = clock_timestamp(), updated_at = now()
    where id = v_request.id;
  return query select v_request.id, v_amount::integer;
end;
$$;

create or replace function public.kedu_apartments_admin_verify_customer_payment(
  p_actor uuid, p_payment_id uuid, p_verified_reference text
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_role text;
  v_payment public.kedu_apartments_customer_booking_payments%rowtype;
  v_request public.kedu_apartments_customer_booking_requests%rowtype;
  v_receipt text;
begin
  select role into v_role from public.kedu_apartment_staff_access where user_id = p_actor and is_active and role in ('group_admin','finance');
  if v_role is null then raise exception 'Finance or group admin role required' using errcode = '42501'; end if;
  if p_verified_reference is null or char_length(btrim(p_verified_reference)) not between 1 and 200 then raise exception 'Verified Till reference is required' using errcode = '22023'; end if;
  select * into v_payment from public.kedu_apartments_customer_booking_payments where id = p_payment_id for update;
  if not found or v_payment.payment_status <> 'pending_verification' then raise exception 'Unverified customer payment not found' using errcode = 'P0002'; end if;
  select * into v_request from public.kedu_apartments_customer_booking_requests where id = v_payment.booking_request_id for update;
  if not found or v_request.request_status <> 'payment_submitted' or v_request.quoted_amount_ksh <> v_payment.amount_ksh then raise exception 'Payment does not match an approved request' using errcode = '55000'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  if v_request.stay_type = 'monthly' then
    update public.kedu_apartments_customer_booking_requests set request_status = 'confirmed', updated_at = now() where id = v_request.id;
    update public.kedu_apartments_inventory set available_units = available_units - 1, occupied_units = occupied_units + 1, updated_at = now()
      where id = v_request.inventory_id and is_active and available_units > 0 and booking_mode = 'monthly';
    if not found then raise exception 'No monthly unit is available; verification rolled back' using errcode = '55000'; end if;
  else
    update public.kedu_apartments_customer_booking_requests set request_status = 'confirmed', updated_at = now() where id = v_request.id;
  end if;
  v_receipt := 'KAP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  update public.kedu_apartments_customer_booking_payments set payment_status = 'verified',
    admin_verified_reference = btrim(p_verified_reference), verified_by = p_actor, verified_at = clock_timestamp(), receipt_code = v_receipt
    where id = v_payment.id;
  return v_payment.id;
end;
$$;

create or replace function public.kedu_apartments_configure_booking_mode(
  p_actor uuid, p_inventory_id uuid, p_booking_mode text, p_furnished boolean, p_nightly_rate_ksh integer
) returns void
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_role text; v_current_mode text;
begin
  select role into v_role from public.kedu_apartment_staff_access where user_id = p_actor and is_active and role in ('group_admin','property_manager');
  if v_role is null then raise exception 'Property manager or group admin role required' using errcode = '42501'; end if;
  if p_booking_mode is null or p_booking_mode not in ('monthly','short_stay') then raise exception 'Invalid booking mode' using errcode = '22023'; end if;
  if p_booking_mode = 'short_stay' and (p_furnished is distinct from true or p_nightly_rate_ksh is null or p_nightly_rate_ksh < 1) then
    raise exception 'Short-stay inventory must be furnished and have a configured nightly price' using errcode = '22023';
  end if;
  if p_booking_mode = 'monthly' and p_nightly_rate_ksh is not null then raise exception 'Monthly-only inventory cannot have a nightly rate' using errcode = '22023'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  select booking_mode into v_current_mode from public.kedu_apartments_inventory where id = p_inventory_id and is_active for update;
  if not found then raise exception 'Active inventory not found' using errcode = 'P0002'; end if;
  if p_booking_mode is distinct from v_current_mode and exists (
    select 1 from public.kedu_apartments_customer_booking_requests r
    where r.inventory_id = p_inventory_id
      and (r.request_status in ('pending_review','payment_due','payment_submitted')
        or (r.request_status = 'confirmed' and r.end_date > (now() at time zone 'Africa/Nairobi')::date))
  ) then
    raise exception 'Resolve active customer requests before changing inventory booking mode' using errcode = '55000';
  end if;
  update public.kedu_apartments_inventory set booking_mode = p_booking_mode, furnished = (p_booking_mode = 'short_stay' and p_furnished),
    nightly_rate_ksh = case when p_booking_mode = 'short_stay' then p_nightly_rate_ksh else null end, updated_at = now()
    where id = p_inventory_id and is_active and (p_booking_mode <> 'short_stay' or occupied_units = 0);
  if not found then raise exception 'Inventory not found or occupied monthly units cannot be converted to short stay' using errcode = '55000'; end if;
end;
$$;

alter table public.kedu_apartments_customer_profiles enable row level security;
alter table public.kedu_apartments_customer_booking_requests enable row level security;
alter table public.kedu_apartments_customer_booking_payments enable row level security;
revoke all on public.kedu_apartments_customer_profiles, public.kedu_apartments_customer_booking_requests, public.kedu_apartments_customer_booking_payments from public, anon, authenticated;
grant select on public.kedu_apartments_customer_profiles, public.kedu_apartments_customer_booking_requests, public.kedu_apartments_customer_booking_payments to service_role;

revoke all on function public.kedu_apartments_customer_submit_profile(uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.kedu_apartments_customer_create_request(uuid,uuid,text,date,date,integer) from public, anon, authenticated;
revoke all on function public.kedu_apartments_customer_submit_payment(uuid,uuid,text,text) from public, anon, authenticated;
revoke all on function public.kedu_apartments_admin_review_applicant(uuid,uuid,boolean) from public, anon, authenticated;
revoke all on function public.kedu_apartments_admin_review_booking_request(uuid,uuid,boolean) from public, anon, authenticated;
revoke all on function public.kedu_apartments_admin_verify_customer_payment(uuid,uuid,text) from public, anon, authenticated;
revoke all on function public.kedu_apartments_configure_booking_mode(uuid,uuid,text,boolean,integer) from public, anon, authenticated;
grant execute on function public.kedu_apartments_customer_submit_profile(uuid,text,text,text) to service_role;
grant execute on function public.kedu_apartments_customer_create_request(uuid,uuid,text,date,date,integer) to service_role;
grant execute on function public.kedu_apartments_customer_submit_payment(uuid,uuid,text,text) to service_role;
grant execute on function public.kedu_apartments_admin_review_applicant(uuid,uuid,boolean) to service_role;
grant execute on function public.kedu_apartments_admin_review_booking_request(uuid,uuid,boolean) to service_role;
grant execute on function public.kedu_apartments_admin_verify_customer_payment(uuid,uuid,text) to service_role;
grant execute on function public.kedu_apartments_configure_booking_mode(uuid,uuid,text,boolean,integer) to service_role;
