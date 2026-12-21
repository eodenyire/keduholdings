-- Kedu Logistics customer enquiry intake only; this is not the Kedu ERP or staff system.
-- Anonymous customers may call one validated insert RPC and receive only a public reference.
-- They have no direct table read, update, delete or insert privileges.

create table if not exists public.kedu_logistics_booking_requests (
  id uuid primary key default gen_random_uuid(),
  request_reference text not null unique default (
    'KL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  ),
  request_type text not null check (request_type in (
    'Transport / delivery order request',
    'Vehicle hire request',
    'Price and availability enquiry'
  )),
  vehicle_category text not null check (vehicle_category in (
    'tractor-trailer', 'isuzu-frr', 'tuk-tuk', 'double-cab'
  )),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 100),
  customer_phone text not null check (customer_phone ~ '^254[17][0-9]{8}$'),
  pickup_location text not null check (char_length(btrim(pickup_location)) between 1 and 160),
  destination text not null check (char_length(btrim(destination)) between 1 and 160),
  preferred_date date,
  preferred_time time without time zone,
  load_details text not null default '' check (char_length(load_details) <= 800),
  notes text not null default '' check (char_length(notes) <= 800),
  consent boolean not null check (consent is true),
  consent_version text not null default 'logistics-intake-2026-12-21',
  request_status text not null default 'received' check (request_status in (
    'received', 'quoted', 'accepted', 'declined', 'cancelled', 'completed'
  )),
  source text not null default 'customer_website' check (source = 'customer_website'),
  created_at timestamptz not null default now()
);

comment on table public.kedu_logistics_booking_requests is
  'Customer website Logistics enquiries only. A stored enquiry is not a booking, quote, payment or staff-system record.';
comment on column public.kedu_logistics_booking_requests.consent_version is
  'Version of the consent text shown when the customer submitted the enquiry.';

create index if not exists kedu_logistics_requests_created_idx
  on public.kedu_logistics_booking_requests (created_at desc);
create index if not exists kedu_logistics_requests_status_created_idx
  on public.kedu_logistics_booking_requests (request_status, created_at desc);

alter table public.kedu_logistics_booking_requests enable row level security;
revoke all on table public.kedu_logistics_booking_requests from public, anon, authenticated;
grant all on table public.kedu_logistics_booking_requests to service_role;
grant usage on schema public to anon;

create or replace function public.submit_kedu_logistics_request(
  p_request_type text,
  p_vehicle_category text,
  p_customer_name text,
  p_customer_phone text,
  p_pickup_location text,
  p_destination text,
  p_preferred_date date,
  p_preferred_time time without time zone,
  p_load_details text,
  p_notes text,
  p_consent boolean
)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_request_reference text;
begin
  if p_request_type is null or btrim(p_request_type) not in (
    'Transport / delivery order request', 'Vehicle hire request', 'Price and availability enquiry'
  ) then
    raise exception 'Invalid request type' using errcode = '22023';
  end if;
  if p_vehicle_category is null or p_vehicle_category not in (
    'tractor-trailer', 'isuzu-frr', 'tuk-tuk', 'double-cab'
  ) then
    raise exception 'Invalid vehicle category' using errcode = '22023';
  end if;
  if p_customer_name is null or char_length(btrim(p_customer_name)) not between 1 and 100 then
    raise exception 'Invalid customer name' using errcode = '22023';
  end if;
  if p_customer_phone is null or p_customer_phone !~ '^254[17][0-9]{8}$' then
    raise exception 'Invalid Kenyan mobile number' using errcode = '22023';
  end if;
  if p_pickup_location is null or char_length(btrim(p_pickup_location)) not between 1 and 160 then
    raise exception 'Invalid pickup location' using errcode = '22023';
  end if;
  if p_destination is null or char_length(btrim(p_destination)) not between 1 and 160 then
    raise exception 'Invalid destination' using errcode = '22023';
  end if;
  if coalesce(char_length(p_load_details), 0) > 800 or coalesce(char_length(p_notes), 0) > 800 then
    raise exception 'Request details are too long' using errcode = '22023';
  end if;
  if p_consent is distinct from true then
    raise exception 'Consent is required' using errcode = '22023';
  end if;

  insert into public.kedu_logistics_booking_requests (
    request_type, vehicle_category, customer_name, customer_phone,
    pickup_location, destination, preferred_date, preferred_time,
    load_details, notes, consent
  ) values (
    btrim(p_request_type), p_vehicle_category, btrim(p_customer_name), p_customer_phone,
    btrim(p_pickup_location), btrim(p_destination), p_preferred_date, p_preferred_time,
    coalesce(btrim(p_load_details), ''), coalesce(btrim(p_notes), ''), true
  )
  returning request_reference into v_request_reference;

  return v_request_reference;
end;
$$;

revoke all on function public.submit_kedu_logistics_request(
  text, text, text, text, text, text, date, time without time zone, text, text, boolean
) from public, anon, authenticated;
grant execute on function public.submit_kedu_logistics_request(
  text, text, text, text, text, text, date, time without time zone, text, text, boolean
) to anon;
