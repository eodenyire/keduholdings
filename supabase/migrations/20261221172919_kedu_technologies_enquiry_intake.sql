-- Kedu Technologies public enquiry intake only; it is not the client portal, ERP or staff system.
-- Anonymous visitors may submit one validated enquiry and receive only a public reference.
-- Direct anonymous table read/write access is denied; the function exposes no contact details.

create table public.kedu_technologies_customer_enquiries (
  id uuid primary key default gen_random_uuid(),
  request_reference text not null unique,
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 100),
  organisation text not null default '' check (char_length(organisation) <= 120),
  customer_phone text not null check (
    char_length(btrim(customer_phone)) between 7 and 30
    and customer_phone ~ '^[+0-9(). -]+$'
    and char_length(regexp_replace(customer_phone, '[^0-9]', '', 'g')) between 7 and 15
  ),
  customer_email text,
  request_type text not null check (request_type in (
    'Digital product or package',
    'Professional service',
    'Recurring subscription',
    'Hardware procurement',
    'Consultation or advice',
    'Support for an existing project'
  )),
  service_division text not null check (service_division in (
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
  )),
  preferred_window text not null default '' check (char_length(preferred_window) <= 100),
  request_details text not null check (char_length(btrim(request_details)) between 1 and 1200),
  consent boolean not null check (consent is true),
  consent_version text not null default 'technologies-enquiry-v1-2026-12-21',
  request_status text not null default 'received' check (request_status in (
    'received', 'in_review', 'contacted', 'proposal_preparing', 'converted', 'closed', 'spam'
  )),
  source text not null default 'customer_website' check (source = 'customer_website'),
  created_at timestamptz not null default now(),
  constraint kedu_technologies_reference_format check (request_reference ~ '^KT-[A-F0-9]{8}$'),
  constraint kedu_technologies_email_valid check (
    customer_email is null or (
      char_length(customer_email) <= 254
      and customer_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    )
  )
);

comment on table public.kedu_technologies_customer_enquiries is
  'Consent-based customer website enquiries. A reference confirms receipt only; it is not a quote, appointment, order, payment, support ticket, or client portal record.';
comment on column public.kedu_technologies_customer_enquiries.request_status is
  'Operational lead status for future staff triage. Public visitors cannot read or change it.';
comment on column public.kedu_technologies_customer_enquiries.consent_version is
  'Version of the consent wording shown at submission.';

create index kedu_technologies_enquiries_created_idx
  on public.kedu_technologies_customer_enquiries (created_at desc);
create index kedu_technologies_enquiries_status_created_idx
  on public.kedu_technologies_customer_enquiries (request_status, created_at desc);

alter table public.kedu_technologies_customer_enquiries enable row level security;
revoke all on table public.kedu_technologies_customer_enquiries from public, anon, authenticated;
grant all on table public.kedu_technologies_customer_enquiries to service_role;
grant usage on schema public to anon;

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
    or p_customer_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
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
