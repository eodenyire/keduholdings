-- Kwetu Connect foundation. Apply only after the Kedu Supabase project is intentionally resumed.
-- Public/anonymous clients receive no table policies; application server routes use the service role
-- only after staff authorization or the verified Safaricom callback flow.

create extension if not exists pgcrypto;

create table if not exists public.kwetu_locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  town text not null,
  county text not null default 'Taita Taveta',
  ssid text not null,
  status text not null default 'planned' check (status in ('planned', 'setup', 'live', 'suspended')),
  regulatory_approved boolean not null default false,
  upstream_resale_authorized boolean not null default false,
  network_tested boolean not null default false,
  go_live_approved_at timestamptz,
  go_live_approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_staff_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null check (role in ('group_admin', 'communication_manager', 'site_manager', 'network_engineer', 'finance', 'support', 'technician')),
  location_id uuid references public.kwetu_locations(id) on delete set null,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_packages (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.kwetu_locations(id) on delete restrict,
  name text not null,
  service_type text not null check (service_type in ('hotspot', 'home_broadband', 'office_broadband')),
  price_kes integer not null check (price_kes > 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  data_limit_mb bigint check (data_limit_mb is null or data_limit_mb > 0),
  download_mbps numeric(8,2) check (download_mbps is null or download_mbps > 0),
  upload_mbps numeric(8,2) check (upload_mbps is null or upload_mbps > 0),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (location_id, name)
);

create table if not exists public.kwetu_payments (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.kwetu_locations(id) on delete restrict,
  package_id uuid not null references public.kwetu_packages(id) on delete restrict,
  phone_e164 text not null check (phone_e164 ~ '^254[17][0-9]{8}$'),
  amount_kes integer not null check (amount_kes > 0),
  account_reference text not null unique,
  idempotency_key uuid not null unique,
  status text not null default 'stk_pending' check (status in ('stk_pending', 'paid_awaiting_network', 'active', 'failed', 'cancelled', 'review_required', 'refunded')),
  status_token_hash text not null,
  merchant_request_id text,
  checkout_request_id text unique,
  mpesa_receipt_number text unique,
  provider_response_description text,
  failure_reason text,
  network_reference text,
  callback_received_at timestamptz,
  payment_verified_at timestamptz,
  provider_result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_subscriptions (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.kwetu_payments(id) on delete restrict,
  location_id uuid not null references public.kwetu_locations(id) on delete restrict,
  package_id uuid not null references public.kwetu_packages(id) on delete restrict,
  phone_e164 text not null check (phone_e164 ~ '^254[17][0-9]{8}$'),
  status text not null default 'provisioning' check (status in ('provisioning', 'active', 'expired', 'suspended', 'failed')),
  starts_at timestamptz not null,
  expires_at timestamptz,
  activated_at timestamptz,
  network_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_network_devices (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.kwetu_locations(id) on delete restrict,
  name text not null,
  device_type text not null check (device_type in ('router', 'access_point', 'switch', 'cpe', 'upstream', 'power', 'other')),
  vendor text,
  model text,
  serial_number text,
  management_reference text,
  status text not null default 'planned' check (status in ('planned', 'online', 'offline', 'maintenance', 'retired')),
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kwetu_activation_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.kwetu_payments(id) on delete restrict,
  event_key text not null unique,
  status text not null check (status in ('pending', 'delivered', 'failed')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists kwetu_packages_location_active_idx on public.kwetu_packages(location_id, active);
create index if not exists kwetu_payments_location_created_idx on public.kwetu_payments(location_id, created_at desc);
create index if not exists kwetu_payments_status_created_idx on public.kwetu_payments(status, created_at desc);
create index if not exists kwetu_subscriptions_location_status_idx on public.kwetu_subscriptions(location_id, status);
create index if not exists kwetu_devices_location_status_idx on public.kwetu_network_devices(location_id, status);

create or replace function public.kwetu_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'kwetu_locations', 'kwetu_staff_profiles', 'kwetu_packages', 'kwetu_payments',
    'kwetu_subscriptions', 'kwetu_network_devices', 'kwetu_activation_events'
  ] loop
    execute format('drop trigger if exists %I on public.%I', table_name || '_updated_at', table_name);
    execute format('create trigger %I before update on public.%I for each row execute function public.kwetu_set_updated_at()', table_name || '_updated_at', table_name);
  end loop;
end;
$$;

alter table public.kwetu_locations enable row level security;
alter table public.kwetu_staff_profiles enable row level security;
alter table public.kwetu_packages enable row level security;
alter table public.kwetu_payments enable row level security;
alter table public.kwetu_subscriptions enable row level security;
alter table public.kwetu_network_devices enable row level security;
alter table public.kwetu_activation_events enable row level security;

-- Seed locations as planned, not available for sale. No package prices are pre-approved or inserted.
insert into public.kwetu_locations (slug, name, town, ssid, status) values
  ('chala', 'Chala', 'Chala, Taveta', 'Chala Connect', 'planned'),
  ('taveta', 'Taveta', 'Taveta Town', 'Taveta Connect', 'planned'),
  ('wundanyi', 'Wundanyi', 'Wundanyi', 'Wundanyi Connect', 'planned'),
  ('voi', 'Voi', 'Voi', 'Voi Connect', 'planned'),
  ('mwatate', 'Mwatate', 'Mwatate', 'Mwatate Connect', 'planned')
on conflict (slug) do update set
  name = excluded.name,
  town = excluded.town,
  ssid = excluded.ssid;
