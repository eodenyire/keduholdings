-- Correct the Technologies email pattern using a character class for the literal dot.
-- This avoids SQL-string escaping ambiguity in both the table constraint and public intake RPC.
alter table public.kedu_technologies_customer_enquiries
  drop constraint if exists kedu_technologies_email_valid;

alter table public.kedu_technologies_customer_enquiries
  add constraint kedu_technologies_email_valid check (
    customer_email is null or (
      char_length(customer_email) <= 254
      and customer_email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    )
  );

create or replace function public.submit_kedu_technologies_enquiry(
  p_customer_name text,
  p_organisation text,
  p_customer_phone text,
  p_customer_email text,
  p_request_type text,
  p_service_division text,
  p_preferred_window text,
  p_request_details text,
  p_consent boolean,
  p_honeypot text default ''
)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_request_reference text;
begin
  -- Return a plausible reference without storing data when the hidden bot field is filled.
  if coalesce(btrim(p_honeypot), '') <> '' then
    return 'KT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  end if;

  if p_customer_name is null or char_length(btrim(p_customer_name)) not between 1 and 100 then
    raise exception 'Invalid customer name' using errcode = '22023';
  end if;
  if p_organisation is null or char_length(p_organisation) > 120 then
    raise exception 'Invalid organisation' using errcode = '22023';
  end if;
  if p_customer_phone is null or char_length(btrim(p_customer_phone)) not between 7 and 30
    or p_customer_phone !~ '^[+0-9(). -]+$'
    or char_length(regexp_replace(p_customer_phone, '[^0-9]', '', 'g')) not between 7 and 15 then
    raise exception 'Invalid customer phone' using errcode = '22023';
  end if;
  if p_customer_email is not null and (
    char_length(p_customer_email) > 254
    or p_customer_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ) then
    raise exception 'Invalid customer email' using errcode = '22023';
  end if;
  if p_request_type is null or p_request_type not in (
    'Digital product or package', 'Professional service', 'Recurring subscription',
    'Hardware procurement', 'Consultation or advice', 'Support for an existing project'
  ) then
    raise exception 'Invalid request type' using errcode = '22023';
  end if;
  if p_service_division is null or p_service_division not in (
    'Software engineering & application development',
    'Artificial intelligence & automation',
    'Cloud, infrastructure & platform engineering',
    'Cybersecurity & information security',
    'Data engineering, analytics & data science',
    'Networking & telecommunications',
    'Digital experiences & web solutions',
    'IT support & managed technology services',
    'Technology consulting & digital transformation',
    'Technology training & capacity building'
  ) then
    raise exception 'Invalid service division' using errcode = '22023';
  end if;
  if p_preferred_window is null or char_length(p_preferred_window) > 100 then
    raise exception 'Invalid preferred consultation window' using errcode = '22023';
  end if;
  if p_request_details is null or char_length(btrim(p_request_details)) not between 1 and 1200 then
    raise exception 'Invalid request details' using errcode = '22023';
  end if;
  if p_consent is distinct from true then
    raise exception 'Consent is required' using errcode = '22023';
  end if;

  v_request_reference := 'KT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.kedu_technologies_customer_enquiries (
    request_reference, customer_name, organisation, customer_phone, customer_email,
    request_type, service_division, preferred_window, request_details,
    consent, consent_version, request_status, source
  ) values (
    v_request_reference, btrim(p_customer_name), btrim(p_organisation), btrim(p_customer_phone),
    nullif(btrim(p_customer_email), ''), btrim(p_request_type), btrim(p_service_division),
    btrim(p_preferred_window), btrim(p_request_details), true,
    'technologies-enquiry-v1-2026-12-21', 'received', 'customer_website'
  );

  return v_request_reference;
end;
$$;

revoke all on function public.submit_kedu_technologies_enquiry(text, text, text, text, text, text, text, text, boolean, text)
  from public, anon, authenticated;
grant execute on function public.submit_kedu_technologies_enquiry(text, text, text, text, text, text, text, text, boolean, text)
  to anon;
