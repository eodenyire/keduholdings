-- Separate Kedu Properties portfolio register. No asset facts are seeded until confirmed.
-- Apartments rentals remain in kedu_apartments_properties / kedu_apartments_inventory.

create table if not exists public.kedu_properties_staff_access (
  user_id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null default '',
  role text not null check (role in ('properties_admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.kedu_properties_register (
  id uuid primary key default gen_random_uuid(),
  property_name text not null unique,
  property_type text not null check (property_type in ('residential', 'commercial', 'land', 'mixed_use', 'development', 'other')),
  directions text not null,
  description text not null default '',
  development_status text not null default 'planned' check (development_status in ('planned', 'under_development', 'operational', 'other')),
  is_public boolean not null default false,
  is_active boolean not null default true,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_properties_register_archive_consistency check ((is_active and archived_at is null) or not is_active),
  constraint kedu_properties_register_name_length check (char_length(btrim(property_name)) between 1 and 120),
  constraint kedu_properties_register_directions_length check (char_length(btrim(directions)) between 1 and 500),
  constraint kedu_properties_register_description_length check (char_length(description) <= 3000)
);

create table if not exists public.kedu_properties_audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id text not null,
  action text not null,
  actor_id uuid,
  occurred_at timestamptz not null default clock_timestamp(),
  old_row jsonb,
  new_row jsonb
);

comment on table public.kedu_properties_register is 'Separate portfolio register for Kedu Properties; does not duplicate Apartments rental inventory.';
comment on table public.kedu_properties_audit_log is 'Append-only audit history for Kedu Properties portfolio changes.';
comment on column public.kedu_properties_register.is_public is 'Public listing is opt-in and requires operational status.';

create or replace function public.kedu_properties_append_audit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.kedu_properties_audit_log (table_name, record_id, action, actor_id, old_row, new_row)
  values (
    tg_table_name,
    coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'), (to_jsonb(new)->>'user_id'), (to_jsonb(old)->>'user_id')),
    tg_op,
    auth.uid(),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create or replace function public.kedu_properties_prevent_audit_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'Kedu Properties audit log is append-only' using errcode = '55000';
end;
$$;

drop trigger if exists kedu_properties_register_audit on public.kedu_properties_register;
create trigger kedu_properties_register_audit
after insert or update or delete on public.kedu_properties_register
for each row execute function public.kedu_properties_append_audit();

drop trigger if exists kedu_properties_staff_audit on public.kedu_properties_staff_access;
create trigger kedu_properties_staff_audit
after insert or update or delete on public.kedu_properties_staff_access
for each row execute function public.kedu_properties_append_audit();

drop trigger if exists kedu_properties_audit_no_update_delete on public.kedu_properties_audit_log;
create trigger kedu_properties_audit_no_update_delete
before update or delete on public.kedu_properties_audit_log
for each row execute function public.kedu_properties_prevent_audit_mutation();

alter table public.kedu_properties_staff_access enable row level security;
alter table public.kedu_properties_register enable row level security;
alter table public.kedu_properties_audit_log enable row level security;
revoke all on public.kedu_properties_staff_access, public.kedu_properties_register, public.kedu_properties_audit_log from public, anon, authenticated;
grant select, insert, update, delete on public.kedu_properties_staff_access, public.kedu_properties_register to service_role;
grant select, insert on public.kedu_properties_audit_log to service_role;
grant usage, select on sequence public.kedu_properties_audit_log_id_seq to service_role;

create or replace function public.kedu_properties_create_record(
  p_actor uuid,
  p_property_name text,
  p_property_type text,
  p_directions text,
  p_description text,
  p_development_status text,
  p_is_public boolean
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_id uuid;
begin
  if not exists (select 1 from public.kedu_properties_staff_access where user_id = p_actor and is_active and role = 'properties_admin') then
    raise exception 'Active Kedu Properties administrator required' using errcode = '42501';
  end if;
  if p_property_name is null or char_length(btrim(p_property_name)) not between 1 and 120
    or p_property_type is null or p_property_type not in ('residential', 'commercial', 'land', 'mixed_use', 'development', 'other')
    or p_directions is null or char_length(btrim(p_directions)) not between 1 and 500
    or p_description is null or char_length(p_description) > 3000
    or p_development_status is null or p_development_status not in ('planned', 'under_development', 'operational', 'other')
    or p_is_public is null then
    raise exception 'Invalid Kedu Properties record details' using errcode = '22023';
  end if;
  if p_is_public and p_development_status <> 'operational' then
    raise exception 'Only operational properties may be listed publicly' using errcode = '22023';
  end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  insert into public.kedu_properties_register (property_name, property_type, directions, description, development_status, is_public)
  values (btrim(p_property_name), p_property_type, btrim(p_directions), btrim(p_description), p_development_status, p_is_public)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.kedu_properties_update_record(
  p_actor uuid,
  p_id uuid,
  p_property_name text,
  p_property_type text,
  p_directions text,
  p_description text,
  p_development_status text,
  p_is_public boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if not exists (select 1 from public.kedu_properties_staff_access where user_id = p_actor and is_active and role = 'properties_admin') then
    raise exception 'Active Kedu Properties administrator required' using errcode = '42501';
  end if;
  if p_id is null or p_property_name is null or char_length(btrim(p_property_name)) not between 1 and 120
    or p_property_type is null or p_property_type not in ('residential', 'commercial', 'land', 'mixed_use', 'development', 'other')
    or p_directions is null or char_length(btrim(p_directions)) not between 1 and 500
    or p_description is null or char_length(p_description) > 3000
    or p_development_status is null or p_development_status not in ('planned', 'under_development', 'operational', 'other')
    or p_is_public is null then
    raise exception 'Invalid Kedu Properties record details' using errcode = '22023';
  end if;
  if p_is_public and p_development_status <> 'operational' then
    raise exception 'Only operational properties may be listed publicly' using errcode = '22023';
  end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  update public.kedu_properties_register
    set property_name = btrim(p_property_name), property_type = p_property_type,
        directions = btrim(p_directions), description = btrim(p_description),
        development_status = p_development_status, is_public = p_is_public, updated_at = now()
    where id = p_id and is_active;
  if not found then raise exception 'Active Kedu Properties record not found' using errcode = 'P0002'; end if;
end;
$$;

create or replace function public.kedu_properties_archive_record(p_actor uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if not exists (select 1 from public.kedu_properties_staff_access where user_id = p_actor and is_active and role = 'properties_admin') then
    raise exception 'Active Kedu Properties administrator required' using errcode = '42501';
  end if;
  if p_id is null then raise exception 'Property id is required' using errcode = '22023'; end if;
  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  update public.kedu_properties_register
    set is_active = false, is_public = false, archived_at = now(), updated_at = now()
    where id = p_id and is_active;
  if not found then raise exception 'Active Kedu Properties record not found' using errcode = 'P0002'; end if;
end;
$$;

revoke all on function public.kedu_properties_append_audit() from public, anon, authenticated, service_role;
revoke all on function public.kedu_properties_prevent_audit_mutation() from public, anon, authenticated, service_role;
revoke all on function public.kedu_properties_create_record(uuid, text, text, text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.kedu_properties_update_record(uuid, uuid, text, text, text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.kedu_properties_archive_record(uuid, uuid) from public, anon, authenticated;
grant execute on function public.kedu_properties_create_record(uuid, text, text, text, text, text, boolean) to service_role;
grant execute on function public.kedu_properties_update_record(uuid, uuid, text, text, text, text, text, boolean) to service_role;
grant execute on function public.kedu_properties_archive_record(uuid, uuid) to service_role;
