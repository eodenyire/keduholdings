-- Kedu Rides foundation: persistent customer requests and controlled dispatch state.
-- This does not contact drivers, charge riders, or expose operational records publicly.

create table public.kedu_rides_drivers (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  home_town text not null check (char_length(btrim(home_town)) between 1 and 120),
  ride_modes text[] not null default '{}'::text[],
  status text not null default 'pending_review' check (status in ('pending_review', 'eligible', 'suspended', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kedu_rides_vehicles (
  id uuid primary key default gen_random_uuid(),
  vehicle_label text not null check (char_length(btrim(vehicle_label)) between 1 and 120),
  vehicle_type text not null check (vehicle_type in ('car', 'boda', 'seat', 'van')),
  home_town text not null check (char_length(btrim(home_town)) between 1 and 120),
  capacity integer not null check (capacity between 1 and 50),
  status text not null default 'pending_review' check (status in ('pending_review', 'ready', 'service_hold', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kedu_rides_requests (
  id uuid primary key default gen_random_uuid(),
  request_reference text not null unique default ('KDR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  request_mode text not null default 'customer' check (request_mode in ('demo', 'customer')),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 120),
  customer_phone text not null check (customer_phone ~ '^254[17][0-9]{8}$'),
  customer_email text check (customer_email is null or char_length(customer_email) <= 254),
  origin text not null check (char_length(btrim(origin)) between 1 and 120),
  destination text not null check (char_length(btrim(destination)) between 1 and 120),
  pickup_note text not null default '' check (char_length(pickup_note) <= 240),
  dropoff_note text not null default '' check (char_length(dropoff_note) <= 240),
  ride_mode text not null check (ride_mode in ('car', 'boda', 'seat', 'van')),
  passengers integer not null default 1 check (passengers between 1 and 50),
  requested_for timestamptz,
  fare_quote_kes integer check (fare_quote_kes is null or fare_quote_kes > 0),
  status text not null default 'requested' check (status in ('requested', 'dispatching', 'assigned', 'en_route', 'arrived', 'in_progress', 'completed', 'cancelled', 'needs_review')),
  dispatch_status text not null default 'unassigned' check (dispatch_status in ('unassigned', 'assigned', 'declined', 'reassigned', 'closed')),
  assigned_driver_id uuid references public.kedu_rides_drivers(id),
  assigned_vehicle_id uuid references public.kedu_rides_vehicles(id),
  consent boolean not null check (consent is true),
  consent_version text not null default 'kedu-rides-intake-v1-2026-12-22',
  source text not null default 'website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_rides_reference_format check (request_reference ~ '^KDR-[A-F0-9]{10}$'),
  constraint kedu_rides_assignment_pair check ((assigned_driver_id is null and assigned_vehicle_id is null) or (assigned_driver_id is not null and assigned_vehicle_id is not null))
);

create table public.kedu_rides_dispatch_events (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.kedu_rides_requests(id) on delete restrict,
  event_type text not null check (event_type in ('request_received', 'dispatch_started', 'driver_assigned', 'driver_declined', 'status_changed', 'cancelled', 'completed', 'manual_review')),
  from_status text,
  to_status text,
  actor_id uuid,
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

create index kedu_rides_requests_created_idx on public.kedu_rides_requests (created_at desc);
create index kedu_rides_requests_dispatch_idx on public.kedu_rides_requests (status, dispatch_status, created_at desc);
create index kedu_rides_events_request_idx on public.kedu_rides_dispatch_events (request_id, created_at desc);

alter table public.kedu_rides_drivers enable row level security;
alter table public.kedu_rides_vehicles enable row level security;
alter table public.kedu_rides_requests enable row level security;
alter table public.kedu_rides_dispatch_events enable row level security;

revoke all on public.kedu_rides_drivers, public.kedu_rides_vehicles, public.kedu_rides_requests, public.kedu_rides_dispatch_events from public, anon, authenticated;
grant all on public.kedu_rides_drivers, public.kedu_rides_vehicles, public.kedu_rides_requests, public.kedu_rides_dispatch_events to service_role;

comment on table public.kedu_rides_requests is 'Persistent customer ride requests and dispatch state. This foundation does not imply driver availability, a confirmed booking, or payment.';
comment on column public.kedu_rides_requests.status is 'Operational lifecycle state; only authorized staff or future dispatch workers may advance it.';
comment on column public.kedu_rides_requests.request_mode is 'demo requests are retained for testing and must never be dispatched or charged.';
