-- Replace the anonymous SECURITY DEFINER intake with a normal invoker RPC.
-- The anon role can insert only validated request fields and cannot read or update rows.

grant usage on schema public to anon;
grant insert (
  request_reference, request_type, vehicle_category, customer_name, customer_phone,
  pickup_location, destination, preferred_date, preferred_time, load_details, notes, consent
) on public.kedu_logistics_booking_requests to anon;

create policy kedu_logistics_anon_insert_request
  on public.kedu_logistics_booking_requests
  for insert to anon
  with check (
    request_reference ~ '^KL-[A-F0-9]{8}$'
    and request_type in (
      'Transport / delivery order request',
      'Vehicle hire request',
      'Price and availability enquiry'
    )
    and vehicle_category in ('tractor-trailer', 'isuzu-frr', 'tuk-tuk', 'double-cab')
    and char_length(btrim(customer_name)) between 1 and 100
    and customer_phone ~ '^254[17][0-9]{8}$'
    and char_length(btrim(pickup_location)) between 1 and 160
    and char_length(btrim(destination)) between 1 and 160
    and char_length(load_details) <= 800
    and char_length(notes) <= 800
    and consent is true
    and request_status = 'received'
    and source = 'customer_website'
  );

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
security invoker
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

  v_request_reference := 'KL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.kedu_logistics_booking_requests (
    request_reference, request_type, vehicle_category, customer_name, customer_phone,
    pickup_location, destination, preferred_date, preferred_time, load_details, notes, consent
  ) values (
    v_request_reference, btrim(p_request_type), p_vehicle_category, btrim(p_customer_name), p_customer_phone,
    btrim(p_pickup_location), btrim(p_destination), p_preferred_date, p_preferred_time,
    coalesce(btrim(p_load_details), ''), coalesce(btrim(p_notes), ''), true
  );

  return v_request_reference;
end;
$$;

revoke all on function public.submit_kedu_logistics_request(
  text, text, text, text, text, text, date, time without time zone, text, text, boolean
) from public, anon, authenticated;
grant execute on function public.submit_kedu_logistics_request(
  text, text, text, text, text, text, date, time without time zone, text, text, boolean
) to anon;
