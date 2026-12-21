-- Customer-facing Kedu Safaris enquiries only; this is not the Kedu ERP or staff system.
-- Customers can submit one validated request through an invoker RPC and receive only a reference.
-- Public/anonymous users have no direct read, update, or delete access to stored requests.

create table if not exists public.kedu_safaris_customer_enquiries (
  id uuid primary key default gen_random_uuid(),
  request_reference text not null unique,
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 100),
  customer_email text,
  requested_services text[] not null check (cardinality(requested_services) between 1 and 7),
  enquiry_details jsonb not null check (
    jsonb_typeof(enquiry_details) = 'object'
    and octet_length(enquiry_details::text) <= 16000
  ),
  consent boolean not null check (consent is true),
  consent_version text not null default 'safaris-intake-2026-12-21',
  request_status text not null default 'whatsapp_draft_prepared' check (
    request_status in ('whatsapp_draft_prepared', 'responded', 'quoted', 'accepted', 'cancelled', 'closed')
  ),
  source text not null default 'customer_website' check (source = 'customer_website'),
  created_at timestamptz not null default now(),
  constraint kedu_safaris_reference_format check (request_reference ~ '^KS-[A-F0-9]{8}$'),
  constraint kedu_safaris_email_length check (customer_email is null or char_length(customer_email) <= 254),
  constraint kedu_safaris_services_valid check (
    requested_services <@ array['planning', 'flights', 'hotel', 'safari', 'passport', 'visa', 'travelInfo']::text[]
  )
);

comment on table public.kedu_safaris_customer_enquiries is
  'Website customer enquiry intake only. Not a booking, payment, confirmed WhatsApp delivery, ERP, or staff-system record.';
comment on column public.kedu_safaris_customer_enquiries.request_status is
  'whatsapp_draft_prepared means the website saved the enquiry and enabled an unsent WhatsApp draft; it does not mean the customer opened or sent it.';
comment on column public.kedu_safaris_customer_enquiries.consent_version is
  'Version of the consent wording shown at the time the customer submitted this enquiry.';

create index if not exists kedu_safaris_enquiries_created_idx
  on public.kedu_safaris_customer_enquiries (created_at desc);
create index if not exists kedu_safaris_enquiries_status_created_idx
  on public.kedu_safaris_customer_enquiries (request_status, created_at desc);

alter table public.kedu_safaris_customer_enquiries enable row level security;
revoke all on table public.kedu_safaris_customer_enquiries from public, anon, authenticated;
grant all on table public.kedu_safaris_customer_enquiries to service_role;
grant usage on schema public to anon;
grant insert (
  request_reference, customer_name, customer_email, requested_services,
  enquiry_details, consent, consent_version, request_status, source
) on public.kedu_safaris_customer_enquiries to anon;

create policy kedu_safaris_anon_insert_customer_enquiry
  on public.kedu_safaris_customer_enquiries
  for insert to anon
  with check (
    request_reference ~ '^KS-[A-F0-9]{8}$'
    and char_length(btrim(customer_name)) between 1 and 100
    and (customer_email is null or char_length(customer_email) <= 254)
    and cardinality(requested_services) between 1 and 7
    and requested_services <@ array['planning', 'flights', 'hotel', 'safari', 'passport', 'visa', 'travelInfo']::text[]
    and jsonb_typeof(enquiry_details) = 'object'
    and octet_length(enquiry_details::text) <= 16000
    and consent is true
    and consent_version = 'safaris-intake-2026-12-21'
    and request_status = 'whatsapp_draft_prepared'
    and source = 'customer_website'
  );

create or replace function public.submit_kedu_safaris_enquiry(
  p_customer_name text,
  p_customer_email text,
  p_requested_services text[],
  p_enquiry_details jsonb,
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
  if p_customer_name is null or char_length(btrim(p_customer_name)) not between 1 and 100 then
    raise exception 'Invalid customer name' using errcode = '22023';
  end if;
  if p_customer_email is not null and char_length(p_customer_email) > 254 then
    raise exception 'Invalid customer email' using errcode = '22023';
  end if;
  if p_requested_services is null or cardinality(p_requested_services) not between 1 and 7
    or not (p_requested_services <@ array['planning', 'flights', 'hotel', 'safari', 'passport', 'visa', 'travelInfo']::text[]) then
    raise exception 'Invalid requested services' using errcode = '22023';
  end if;
  if p_enquiry_details is null or jsonb_typeof(p_enquiry_details) <> 'object'
    or octet_length(p_enquiry_details::text) > 16000 then
    raise exception 'Invalid enquiry details' using errcode = '22023';
  end if;
  if p_consent is distinct from true then
    raise exception 'Consent is required' using errcode = '22023';
  end if;

  v_request_reference := 'KS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.kedu_safaris_customer_enquiries (
    request_reference, customer_name, customer_email, requested_services,
    enquiry_details, consent, consent_version, request_status, source
  ) values (
    v_request_reference, btrim(p_customer_name), nullif(btrim(p_customer_email), ''),
    p_requested_services, p_enquiry_details, true, 'safaris-intake-2026-12-21',
    'whatsapp_draft_prepared', 'customer_website'
  );

  return v_request_reference;
end;
$$;

revoke all on function public.submit_kedu_safaris_enquiry(text, text, text[], jsonb, boolean)
  from public, anon, authenticated;
grant execute on function public.submit_kedu_safaris_enquiry(text, text, text[], jsonb, boolean)
  to anon;
