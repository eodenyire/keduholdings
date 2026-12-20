-- Kwetu Connect platform extensions (additive; does not rewrite the foundation migration).
-- Apply only after the Kedu Supabase project is intentionally resumed and reviewed.
-- All business operations remain server-side. No anonymous/authenticated table policies are added.

create table if not exists public.kwetu_customers (
  id uuid primary key default gen_random_uuid(),
  customer_number text not null unique default ('KWC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  full_name text not null default '',
  phone_e164 text not null unique check (phone_e164 ~ '^254[17][0-9]{8}$'),
  email text,
  customer_type text not null default 'individual' check (customer_type in ('individual', 'household', 'business', 'institution')),
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_service_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.kwetu_customers(id) on delete restrict,
  location_id uuid not null references public.kwetu_locations(id) on delete restrict,
  label text,
  address_line text not null,
  ward text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  is_primary boolean not null default false,
  serviceability_status text not null default 'unknown' check (serviceability_status in ('unknown', 'under_review', 'serviceable', 'not_serviceable')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (latitude is null or latitude between -90 and 90),
  check (longitude is null or longitude between -180 and 180)
);

create table if not exists public.kwetu_customer_consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.kwetu_customers(id) on delete restrict,
  consent_type text not null check (consent_type in ('terms_of_service', 'privacy_notice', 'service_updates', 'marketing')),
  notice_version text not null,
  source text not null default 'customer_portal',
  captured_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

create table if not exists public.kwetu_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  customer_id uuid not null references public.kwetu_customers(id) on delete restrict,
  subscription_id uuid references public.kwetu_subscriptions(id) on delete restrict,
  location_id uuid not null references public.kwetu_locations(id) on delete restrict,
  currency char(3) not null default 'KES' check (currency = 'KES'),
  subtotal numeric(12,2) not null check (subtotal >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total numeric(12,2) not null check (total >= 0),
  amount_due numeric(12,2) not null check (amount_due >= 0),
  status text not null default 'issued' check (status in ('draft', 'issued', 'part_paid', 'paid', 'void', 'overdue')),
  issued_at timestamptz not null default now(),
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.kwetu_invoices(id) on delete restrict,
  description text not null,
  quantity numeric(12,3) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

alter table public.kwetu_payments
  add column if not exists customer_id uuid references public.kwetu_customers(id) on delete restrict;

alter table public.kwetu_subscriptions
  add column if not exists customer_id uuid references public.kwetu_customers(id) on delete restrict,
  add column if not exists service_address_id uuid references public.kwetu_service_addresses(id) on delete restrict;

create table if not exists public.kwetu_payment_allocations (
  payment_id uuid not null references public.kwetu_payments(id) on delete restrict,
  invoice_id uuid not null references public.kwetu_invoices(id) on delete restrict,
  amount_allocated numeric(12,2) not null check (amount_allocated > 0),
  created_at timestamptz not null default now(),
  primary key (payment_id, invoice_id)
);

create table if not exists public.kwetu_network_accounts (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null unique references public.kwetu_subscriptions(id) on delete restrict,
  username text not null unique,
  credential_reference text,
  access_type text not null check (access_type in ('hotspot', 'pppoe')),
  radius_group text,
  status text not null default 'disabled' check (status in ('disabled', 'active', 'suspended', 'expired', 'revoked')),
  simultaneous_use integer not null default 1 check (simultaneous_use > 0),
  provisioned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.kwetu_network_accounts.credential_reference is 'Reference to a secret held in an approved secrets manager; never store a plaintext RADIUS password here.';

create table if not exists public.kwetu_network_sessions (
  id uuid primary key default gen_random_uuid(),
  network_account_id uuid not null references public.kwetu_network_accounts(id) on delete restrict,
  network_device_id uuid references public.kwetu_network_devices(id) on delete set null,
  nas_identifier text not null,
  radius_session_id text not null,
  calling_station_id text,
  called_station_id text,
  framed_ip inet,
  started_at timestamptz,
  ended_at timestamptz,
  session_seconds bigint not null default 0 check (session_seconds >= 0),
  input_bytes bigint not null default 0 check (input_bytes >= 0),
  output_bytes bigint not null default 0 check (output_bytes >= 0),
  status text not null default 'unknown' check (status in ('unknown', 'active', 'stopped', 'stale')),
  last_accounting_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (nas_identifier, radius_session_id)
);

create table if not exists public.kwetu_support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique default ('KWT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  customer_id uuid references public.kwetu_customers(id) on delete restrict,
  payment_id uuid references public.kwetu_payments(id) on delete restrict,
  subscription_id uuid references public.kwetu_subscriptions(id) on delete restrict,
  location_id uuid references public.kwetu_locations(id) on delete restrict,
  category text not null check (category in ('connectivity', 'payment', 'installation', 'speed', 'account', 'general')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'assigned', 'in_progress', 'waiting_customer', 'resolved', 'closed')),
  title text not null,
  description text not null,
  assigned_to uuid references auth.users(id) on delete set null,
  first_response_due_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_installations (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null unique references public.kwetu_subscriptions(id) on delete restrict,
  service_address_id uuid not null references public.kwetu_service_addresses(id) on delete restrict,
  technician_id uuid references auth.users(id) on delete set null,
  status text not null default 'requested' check (status in ('requested', 'scheduled', 'in_progress', 'completed', 'cancelled', 'failed')),
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  cpe_serial_number text,
  signal_reading text,
  installation_notes text,
  customer_accepted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_provider_events (
  id uuid primary key default gen_random_uuid(),
  provider_name text not null,
  event_key text not null,
  event_type text not null,
  checkout_request_id text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  status text not null default 'received' check (status in ('received', 'processing', 'retry', 'processed', 'needs_review', 'dead_letter')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  locked_by text,
  locked_at timestamptz,
  last_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider_name, event_key)
);

comment on table public.kwetu_provider_events is 'Minimized, access-restricted provider callback records; do not persist unfiltered request headers or customer PINs.';

create table if not exists public.kwetu_activation_outbox (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  payment_id uuid not null references public.kwetu_payments(id) on delete restrict,
  event_type text not null default 'kwetu.subscription.activate',
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  status text not null default 'pending' check (status in ('pending', 'processing', 'delivered', 'dead_letter')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  locked_by text,
  locked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_state jsonb,
  after_state jsonb,
  source_ip inet,
  correlation_id text,
  created_at timestamptz not null default now()
);

create index if not exists kwetu_customers_phone_idx on public.kwetu_customers(phone_e164);
create index if not exists kwetu_addresses_customer_idx on public.kwetu_service_addresses(customer_id, location_id);
create index if not exists kwetu_invoices_customer_due_idx on public.kwetu_invoices(customer_id, status, due_at desc);
create index if not exists kwetu_network_sessions_account_started_idx on public.kwetu_network_sessions(network_account_id, started_at desc);
create index if not exists kwetu_sessions_status_last_accounting_idx on public.kwetu_network_sessions(status, last_accounting_at);
create index if not exists kwetu_tickets_site_status_created_idx on public.kwetu_support_tickets(location_id, status, created_at desc);
create index if not exists kwetu_installations_status_schedule_idx on public.kwetu_installations(status, scheduled_start);
create index if not exists kwetu_provider_events_ready_idx on public.kwetu_provider_events(status, available_at, received_at);
create index if not exists kwetu_activation_outbox_ready_idx on public.kwetu_activation_outbox(status, available_at, created_at);
create index if not exists kwetu_audit_logs_entity_created_idx on public.kwetu_audit_logs(entity_type, entity_id, created_at desc);

create or replace function public.kwetu_reject_audit_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'Kwetu audit records are append-only';
end;
$$;

drop trigger if exists kwetu_audit_logs_no_update on public.kwetu_audit_logs;
create trigger kwetu_audit_logs_no_update before update or delete on public.kwetu_audit_logs
for each row execute function public.kwetu_reject_audit_mutation();

create or replace function public.kwetu_claim_provider_events(p_worker_id text, p_limit integer default 5)
returns table(id uuid, checkout_request_id text, payload jsonb, attempts integer)
language plpgsql security invoker set search_path = public as $$
begin
  return query
  with ready as (
    select e.id from public.kwetu_provider_events e
    where ((e.status in ('received', 'retry') and e.available_at <= now())
      or (e.status = 'processing' and e.locked_at < now() - interval '5 minutes'))
    order by e.received_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 5), 20))
  )
  update public.kwetu_provider_events e
  set status = 'processing', attempts = e.attempts + 1, locked_by = p_worker_id, locked_at = now(), last_error = null
  from ready where e.id = ready.id
  returning e.id, e.checkout_request_id, e.payload, e.attempts;
end;
$$;

create or replace function public.kwetu_finish_provider_event(p_event_id uuid, p_worker_id text, p_status text, p_error text default null)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if p_status not in ('processed', 'needs_review', 'retry', 'dead_letter') then
    raise exception 'Invalid provider-event completion state';
  end if;
  update public.kwetu_provider_events
  set status = p_status,
      available_at = case when p_status = 'retry' then now() + make_interval(secs => least(300, 15 * power(2, least(attempts, 4))::integer)) else available_at end,
      locked_by = null,
      locked_at = null,
      last_error = left(p_error, 500),
      processed_at = case when p_status in ('processed', 'needs_review', 'dead_letter') then now() else null end
  where id = p_event_id and status = 'processing' and locked_by = p_worker_id;
  if not found then raise exception 'Provider event lease was lost'; end if;

  if p_status in ('needs_review', 'dead_letter') then
    update public.kwetu_payments p
    set status = 'review_required',
        failure_reason = coalesce(nullif(left(p_error, 180), ''), 'M-PESA payment requires staff review.')
    where p.checkout_request_id = (
      select e.checkout_request_id from public.kwetu_provider_events e where e.id = p_event_id
    ) and p.status = 'stk_pending';
  end if;
end;
$$;

create or replace function public.kwetu_confirm_verified_payment(
  p_payment_id uuid,
  p_checkout_request_id text,
  p_provider_event_id uuid,
  p_worker_id text,
  p_amount integer,
  p_receipt text,
  p_phone text,
  p_callback jsonb
)
returns table(outcome text, subscription_id uuid, outbox_id uuid)
language plpgsql security invoker set search_path = public as $$
declare
  v_payment public.kwetu_payments%rowtype;
  v_package public.kwetu_packages%rowtype;
  v_location public.kwetu_locations%rowtype;
  v_customer_id uuid;
  v_subscription_id uuid;
  v_outbox_id uuid;
  v_payload jsonb;
begin
  select * into v_payment from public.kwetu_payments where id = p_payment_id for update;
  if not found then raise exception 'Payment was not found'; end if;
  if p_receipt is null or length(trim(p_receipt)) < 6 or p_phone !~ '^254[17][0-9]{8}$' then raise exception 'Verified payment details are invalid'; end if;

  if v_payment.status in ('paid_awaiting_network', 'active') then
    if v_payment.mpesa_receipt_number <> p_receipt then raise exception 'Payment already has a different provider receipt'; end if;
    update public.kwetu_provider_events set status = 'processed', processed_at = now(), locked_by = null, locked_at = null
      where id = p_provider_event_id and status = 'processing' and locked_by = p_worker_id;
    if not found then raise exception 'Provider event lease was lost'; end if;
    return query select 'already_processed'::text, (select s.id from public.kwetu_subscriptions s where s.payment_id = p_payment_id),
      (select o.id from public.kwetu_activation_outbox o where o.payment_id = p_payment_id);
    return;
  end if;

  if v_payment.status <> 'stk_pending' then raise exception 'Payment is no longer pending'; end if;
  if v_payment.checkout_request_id is distinct from p_checkout_request_id then raise exception 'Checkout request does not match'; end if;
  if v_payment.amount_kes <> p_amount or v_payment.phone_e164 <> p_phone then raise exception 'Verified payment does not match the order'; end if;
  if exists (select 1 from public.kwetu_payments where mpesa_receipt_number = p_receipt and id <> p_payment_id) then raise exception 'Provider receipt is already allocated'; end if;

  select * into v_package from public.kwetu_packages where id = v_payment.package_id;
  select * into v_location from public.kwetu_locations where id = v_payment.location_id;
  if v_package.id is null or v_package.service_type <> 'hotspot' then raise exception 'This payment path is reserved for hotspot packages'; end if;
  if v_location.id is null or v_location.status <> 'live' then raise exception 'Location is not live'; end if;

  insert into public.kwetu_customers(phone_e164)
  values (v_payment.phone_e164)
  on conflict (phone_e164) do update set updated_at = now()
  returning id into v_customer_id;

  update public.kwetu_payments
  set status = 'paid_awaiting_network',
      customer_id = v_customer_id,
      mpesa_receipt_number = p_receipt,
      callback_received_at = coalesce(callback_received_at, now()),
      payment_verified_at = now(),
      provider_result = p_callback,
      failure_reason = null
  where id = p_payment_id;

  insert into public.kwetu_subscriptions(payment_id, location_id, package_id, phone_e164, customer_id, status, starts_at, expires_at)
  values (p_payment_id, v_payment.location_id, v_payment.package_id, v_payment.phone_e164, v_customer_id,
    'provisioning', now(), case when v_package.duration_minutes is null then null else now() + make_interval(mins => v_package.duration_minutes) end)
  on conflict (payment_id) do update set customer_id = excluded.customer_id, status = 'provisioning'
  returning id into v_subscription_id;

  v_payload := jsonb_build_object(
    'event', 'kwetu.subscription.activate',
    'eventId', 'activate:' || p_payment_id::text,
    'paymentId', p_payment_id,
    'location', jsonb_build_object('id', v_location.id, 'slug', v_location.slug),
    'subscriber', jsonb_build_object('phone', v_payment.phone_e164),
    'service', jsonb_build_object(
      'packageId', v_package.id,
      'name', v_package.name,
      'serviceType', v_package.service_type,
      'durationMinutes', v_package.duration_minutes,
      'dataLimitMb', v_package.data_limit_mb,
      'downloadMbps', v_package.download_mbps,
      'uploadMbps', v_package.upload_mbps
    )
  );
  insert into public.kwetu_activation_outbox(event_key, payment_id, payload)
  values ('activate:' || p_payment_id::text, p_payment_id, v_payload)
  on conflict (event_key) do update set updated_at = now()
  returning id into v_outbox_id;

  update public.kwetu_provider_events set status = 'processed', processed_at = now(), locked_by = null, locked_at = null
    where id = p_provider_event_id and status = 'processing' and locked_by = p_worker_id;
  if not found then raise exception 'Provider event lease was lost'; end if;

  return query select 'confirmed'::text, v_subscription_id, v_outbox_id;
end;
$$;

create or replace function public.kwetu_claim_activation_events(p_worker_id text, p_limit integer default 3)
returns table(id uuid, payment_id uuid, payload jsonb, attempts integer)
language plpgsql security invoker set search_path = public as $$
begin
  return query
  with ready as (
    select e.id from public.kwetu_activation_outbox e
    where (e.status = 'pending' and e.available_at <= now())
      or (e.status = 'processing' and e.locked_at < now() - interval '5 minutes')
    order by e.created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 3), 10))
  )
  update public.kwetu_activation_outbox e
  set status = 'processing', attempts = e.attempts + 1, locked_by = p_worker_id, locked_at = now(), last_error = null
  from ready where e.id = ready.id
  returning e.id, e.payment_id, e.payload, e.attempts;
end;
$$;

create or replace function public.kwetu_finish_activation_event(p_event_id uuid, p_worker_id text, p_network_reference text)
returns void language plpgsql security invoker set search_path = public as $$
declare v_payment_id uuid;
begin
  update public.kwetu_activation_outbox
  set status = 'delivered', delivered_at = now(), locked_by = null, locked_at = null, last_error = null
  where id = p_event_id and status = 'processing' and locked_by = p_worker_id
  returning payment_id into v_payment_id;
  if not found then raise exception 'Activation event lease was lost'; end if;

  update public.kwetu_subscriptions
  set status = 'active', network_reference = p_network_reference, activated_at = now()
  where payment_id = v_payment_id and status = 'provisioning';
  update public.kwetu_payments
  set status = 'active', network_reference = p_network_reference, failure_reason = null
  where id = v_payment_id and status = 'paid_awaiting_network';
end;
$$;

create or replace function public.kwetu_fail_activation_event(p_event_id uuid, p_worker_id text, p_error text)
returns void language plpgsql security invoker set search_path = public as $$
declare v_attempts integer;
begin
  update public.kwetu_activation_outbox
  set status = case when attempts >= 10 then 'dead_letter' else 'pending' end,
      available_at = now() + make_interval(secs => least(3600, 30 * power(2, least(attempts, 6))::integer)),
      locked_by = null,
      locked_at = null,
      last_error = left(p_error, 500)
  where id = p_event_id and status = 'processing' and locked_by = p_worker_id
  returning attempts into v_attempts;
  if not found then raise exception 'Activation event lease was lost'; end if;

  update public.kwetu_payments p
  set status = case when v_attempts >= 10 then 'review_required' else p.status end,
      failure_reason = case when v_attempts >= 10 then 'Payment verified; network activation requires staff intervention.' else 'Payment verified; network activation will retry.' end
  from public.kwetu_activation_outbox e
  where e.id = p_event_id and p.id = e.payment_id and p.status = 'paid_awaiting_network';
end;
$$;

-- Tables are server-only. No anon/authenticated policies are defined.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'kwetu_customers', 'kwetu_service_addresses', 'kwetu_customer_consents', 'kwetu_invoices',
    'kwetu_invoice_lines', 'kwetu_payment_allocations', 'kwetu_network_accounts', 'kwetu_network_sessions',
    'kwetu_support_tickets', 'kwetu_installations', 'kwetu_provider_events', 'kwetu_activation_outbox', 'kwetu_audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from anon, authenticated', table_name);
    execute format('grant all on public.%I to service_role', table_name);
  end loop;
  execute 'revoke all on public.kwetu_payments from anon, authenticated';
  execute 'revoke all on public.kwetu_subscriptions from anon, authenticated';
  execute 'grant all on public.kwetu_payments, public.kwetu_subscriptions to service_role';
end;
$$;

revoke all on function public.kwetu_claim_provider_events(text, integer) from public, anon, authenticated;
revoke all on function public.kwetu_finish_provider_event(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.kwetu_confirm_verified_payment(uuid, text, uuid, text, integer, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.kwetu_claim_activation_events(text, integer) from public, anon, authenticated;
revoke all on function public.kwetu_finish_activation_event(uuid, text, text) from public, anon, authenticated;
revoke all on function public.kwetu_fail_activation_event(uuid, text, text) from public, anon, authenticated;
grant execute on function public.kwetu_claim_provider_events(text, integer) to service_role;
grant execute on function public.kwetu_finish_provider_event(uuid, text, text, text) to service_role;
grant execute on function public.kwetu_confirm_verified_payment(uuid, text, uuid, text, integer, text, text, jsonb) to service_role;
grant execute on function public.kwetu_claim_activation_events(text, integer) to service_role;
grant execute on function public.kwetu_finish_activation_event(uuid, text, text) to service_role;
grant execute on function public.kwetu_fail_activation_event(uuid, text, text) to service_role;

-- Keep update timestamps consistent on mutable extension tables.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'kwetu_customers', 'kwetu_service_addresses', 'kwetu_invoices', 'kwetu_network_accounts',
    'kwetu_network_sessions', 'kwetu_support_tickets', 'kwetu_installations', 'kwetu_activation_outbox'
  ] loop
    execute format('drop trigger if exists %I on public.%I', table_name || '_updated_at', table_name);
    execute format('create trigger %I before update on public.%I for each row execute function public.kwetu_set_updated_at()', table_name || '_updated_at', table_name);
  end loop;
end;
$$;

grant usage, select on sequence public.kwetu_audit_logs_id_seq to service_role;
