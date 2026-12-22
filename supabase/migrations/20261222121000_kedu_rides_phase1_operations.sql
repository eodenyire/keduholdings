-- Kedu Rides Phase 1: authenticated riders/drivers and auditable trip operations.
-- Payment rows are ledger records; no charge is initiated by this migration.

create table public.kedu_rides_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'rider' check (role in ('rider', 'driver', 'staff')),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  phone text not null check (phone ~ '^254[17][0-9]{8}$'),
  status text not null default 'active' check (status in ('active', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kedu_rides_driver_profiles (
  user_id uuid primary key references public.kedu_rides_profiles(id) on delete cascade,
  approval_status text not null default 'pending_review' check (approval_status in ('pending_review', 'approved', 'rejected', 'suspended')),
  license_reference text check (license_reference is null or char_length(btrim(license_reference)) between 1 and 120),
  availability_status text not null default 'offline' check (availability_status in ('offline', 'available', 'busy', 'paused')),
  approved_at timestamptz,
  approved_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.kedu_rides_requests
  add column if not exists rider_user_id uuid references public.kedu_rides_profiles(id),
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancelled_by uuid references auth.users(id),
  add column if not exists cancellation_reason text not null default '' check (char_length(cancellation_reason) <= 240);

create table public.kedu_rides_trips (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.kedu_rides_requests(id) on delete restrict,
  rider_user_id uuid references public.kedu_rides_profiles(id),
  driver_user_id uuid references public.kedu_rides_driver_profiles(user_id),
  status text not null default 'requested' check (status in ('requested', 'accepted', 'driver_en_route', 'driver_arrived', 'in_progress', 'completed', 'cancelled', 'disputed')),
  accepted_at timestamptz,
  arrived_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  fare_final_kes integer check (fare_final_kes is null or fare_final_kes > 0),
  driver_earnings_kes integer check (driver_earnings_kes is null or driver_earnings_kes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.kedu_rides_trip_events (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.kedu_rides_trips(id) on delete restrict,
  actor_id uuid references auth.users(id),
  from_status text,
  to_status text not null,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create table public.kedu_rides_payments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.kedu_rides_trips(id) on delete restrict,
  payer_user_id uuid references public.kedu_rides_profiles(id),
  amount_kes integer not null check (amount_kes > 0),
  status text not null default 'pending' check (status in ('pending', 'initiated', 'paid', 'failed', 'refunded', 'review')),
  provider text not null default 'safaricom_daraja',
  checkout_request_id text unique,
  receipt_reference text unique,
  provider_event_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table public.kedu_rides_feedback (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.kedu_rides_trips(id) on delete restrict,
  author_user_id uuid not null references public.kedu_rides_profiles(id),
  subject_user_id uuid references public.kedu_rides_profiles(id),
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (trip_id, author_user_id)
);

create index kedu_rides_profiles_role_idx on public.kedu_rides_profiles(role, status);
create index kedu_rides_drivers_availability_idx on public.kedu_rides_driver_profiles(approval_status, availability_status);
create index kedu_rides_trips_driver_idx on public.kedu_rides_trips(driver_user_id, status, created_at desc);
create index kedu_rides_trips_rider_idx on public.kedu_rides_trips(rider_user_id, created_at desc);
create index kedu_rides_payments_trip_idx on public.kedu_rides_payments(trip_id, status);

alter table public.kedu_rides_profiles enable row level security;
alter table public.kedu_rides_driver_profiles enable row level security;
alter table public.kedu_rides_requests enable row level security;
alter table public.kedu_rides_trips enable row level security;
alter table public.kedu_rides_trip_events enable row level security;
alter table public.kedu_rides_payments enable row level security;
alter table public.kedu_rides_feedback enable row level security;

revoke all on public.kedu_rides_profiles, public.kedu_rides_driver_profiles, public.kedu_rides_requests, public.kedu_rides_trips, public.kedu_rides_trip_events, public.kedu_rides_payments, public.kedu_rides_feedback from public, anon, authenticated;
grant all on public.kedu_rides_profiles, public.kedu_rides_driver_profiles, public.kedu_rides_requests, public.kedu_rides_trips, public.kedu_rides_trip_events, public.kedu_rides_payments, public.kedu_rides_feedback to service_role;

comment on table public.kedu_rides_payments is 'Ledger and Daraja callback records. Real charges remain disabled until payment credentials and launch controls are configured.';
comment on table public.kedu_rides_feedback is 'Post-trip rider and driver feedback with one submission per author and trip.';
