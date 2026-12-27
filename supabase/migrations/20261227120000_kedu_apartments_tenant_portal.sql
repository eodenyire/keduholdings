begin;

create table if not exists public.kedu_apartments_tenant_profiles (
  id uuid primary key default gen_random_uuid(),
  identity_principal_id uuid not null unique,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  phone text,
  status text not null default 'active' check (status in ('pending','active','suspended','ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kedu_apartments_leases (
  id uuid primary key default gen_random_uuid(),
  tenant_principal_id uuid not null,
  property_id uuid not null references public.kedu_apartments_properties(id),
  inventory_id uuid references public.kedu_apartments_inventory(id),
  unit_label text not null check (char_length(btrim(unit_label)) between 1 and 80),
  lease_start date not null,
  lease_end date,
  monthly_rent_ksh integer not null check (monthly_rent_ksh > 0),
  balance_ksh integer not null default 0 check (balance_ksh >= 0),
  status text not null default 'active' check (status in ('draft','active','ended','cancelled')),
  created_by_identity_principal_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_apartments_lease_dates check (lease_end is null or lease_end >= lease_start)
);

create table if not exists public.kedu_apartments_notices (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.kedu_apartments_properties(id),
  title text not null check (char_length(btrim(title)) between 3 and 160),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  published_at timestamptz not null default now(),
  expires_at timestamptz,
  created_by_identity_principal_id uuid,
  created_at timestamptz not null default now(),
  constraint kedu_apartments_notice_dates check (expires_at is null or expires_at > published_at)
);

create table if not exists public.kedu_apartments_maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_principal_id uuid not null,
  lease_id uuid references public.kedu_apartments_leases(id),
  property_id uuid not null references public.kedu_apartments_properties(id),
  title text not null check (char_length(btrim(title)) between 3 and 160),
  description text not null check (char_length(btrim(description)) between 1 and 3000),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','acknowledged','in_progress','resolved','closed')),
  staff_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists kedu_apartments_leases_tenant_idx on public.kedu_apartments_leases(tenant_principal_id, status);
create index if not exists kedu_apartments_notices_property_idx on public.kedu_apartments_notices(property_id, published_at desc);
create index if not exists kedu_apartments_maintenance_tenant_idx on public.kedu_apartments_maintenance_requests(tenant_principal_id, created_at desc);
create index if not exists kedu_apartments_maintenance_property_idx on public.kedu_apartments_maintenance_requests(property_id, status, created_at desc);

comment on table public.kedu_apartments_tenant_profiles is 'Tenant portal profile linked to a Kedu Identity principal; authentication remains in Kedu Identity.';
comment on table public.kedu_apartments_leases is 'Staff-managed tenancy records used by the tenant portal.';
comment on table public.kedu_apartments_notices is 'Notices visible to all tenants or tenants assigned to one property.';
comment on table public.kedu_apartments_maintenance_requests is 'Tenant-submitted requests and staff operational updates.';

commit;
