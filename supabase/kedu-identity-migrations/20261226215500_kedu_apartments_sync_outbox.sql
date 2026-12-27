-- DRAFT ONLY. Apply only to dedicated Kedu Identity Supabase project after review.
-- This trigger writes a local transactional outbox. It never makes a network call.
-- A server worker must deliver events to Kedu Apartments; live authorization remains Identity-owned.

begin;

create table if not exists public.kedu_identity_apartments_sync_counters (
  integration_key text not null check (integration_key = 'kedu-apartments'),
  entity_type text not null check (entity_type in ('tenant','scope','membership','role','role_permissions','role_assignment')),
  entity_id uuid not null,
  last_version bigint not null default 0 check (last_version > 0),
  primary key (integration_key, entity_type, entity_id)
);

create table if not exists public.kedu_identity_apartments_sync_outbox (
  event_id uuid primary key default gen_random_uuid(),
  integration_key text not null default 'kedu-apartments' check (integration_key = 'kedu-apartments'),
  tenant_id uuid not null references public.kedu_identity_tenants(id) on delete restrict,
  entity_type text not null check (entity_type in ('tenant','scope','membership','role','role_permissions','role_assignment')),
  entity_id uuid not null,
  entity_version bigint not null check (entity_version > 0),
  event_action text not null check (event_action in ('upsert','delete','snapshot')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default clock_timestamp(),
  available_at timestamptz not null default clock_timestamp(),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  lease_token uuid,
  lease_until timestamptz,
  delivered_at timestamptz,
  last_error text,
  constraint kedu_identity_apartments_outbox_version_unique unique (integration_key, entity_type, entity_id, entity_version),
  constraint kedu_identity_apartments_outbox_error_length check (last_error is null or char_length(last_error) <= 500)
);

create index if not exists kedu_identity_apartments_outbox_pending_idx
  on public.kedu_identity_apartments_sync_outbox(available_at, created_at)
  where delivered_at is null;

alter table public.kedu_identity_apartments_sync_counters enable row level security;
alter table public.kedu_identity_apartments_sync_outbox enable row level security;
revoke all on public.kedu_identity_apartments_sync_counters,
  public.kedu_identity_apartments_sync_outbox from public, anon, authenticated, service_role;

create or replace function public.kedu_identity_queue_apartments_sync_event(
  p_tenant_id uuid,
  p_entity_type text,
  p_entity_id uuid,
  p_event_action text,
  p_payload jsonb
) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_tenant_slug text;
  v_version bigint;
  v_event_id uuid;
begin
  if p_tenant_id is null or p_entity_id is null
    or p_entity_type not in ('tenant','scope','membership','role','role_permissions','role_assignment')
    or p_event_action not in ('upsert','delete','snapshot')
    or p_payload is null or pg_catalog.jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Invalid Kedu Apartments sync event' using errcode = '22023';
  end if;

  if p_entity_type = 'tenant' then
    v_tenant_slug := p_payload->>'slug';
  else
    select t.slug into v_tenant_slug
    from public.kedu_identity_tenants t
    where t.id = p_tenant_id;
  end if;

  -- The internal Apartments integration must never receive external-tenant data.
  if v_tenant_slug is distinct from 'kedu-holdings' then
    return null;
  end if;

  insert into public.kedu_identity_apartments_sync_counters
    (integration_key, entity_type, entity_id, last_version)
  values ('kedu-apartments', p_entity_type, p_entity_id, 1)
  on conflict (integration_key, entity_type, entity_id)
  do update set last_version = public.kedu_identity_apartments_sync_counters.last_version + 1
  returning last_version into v_version;

  insert into public.kedu_identity_apartments_sync_outbox
    (tenant_id, entity_type, entity_id, entity_version, event_action, payload)
  values (p_tenant_id, p_entity_type, p_entity_id, v_version, p_event_action, p_payload)
  returning event_id into v_event_id;

  return v_event_id;
end;
$$;

create or replace function public.kedu_identity_emit_apartments_sync_event()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_row jsonb;
  v_tenant_id uuid;
  v_entity_id uuid;
  v_entity_type text := tg_argv[0];
  v_action text;
  v_payload jsonb;
  v_permissions jsonb;
  v_principal_id uuid;
begin
  if tg_op = 'DELETE' then
    v_row := pg_catalog.to_jsonb(old);
    v_action := 'delete';
  else
    v_row := pg_catalog.to_jsonb(new);
    v_action := 'upsert';
  end if;

  if v_entity_type = 'tenant' then
    v_tenant_id := (v_row->>'id')::uuid;
    v_entity_id := v_tenant_id;
  else
    v_tenant_id := (v_row->>'tenant_id')::uuid;
    if v_entity_type = 'role_permissions' then
      v_entity_id := (v_row->>'role_id')::uuid;
      select coalesce(pg_catalog.jsonb_agg(rp.permission_key order by rp.permission_key), '[]'::jsonb)
        into v_permissions
      from public.kedu_identity_role_permissions rp
      where rp.tenant_id = v_tenant_id and rp.role_id = v_entity_id;
      v_action := 'snapshot';
    else
      v_entity_id := (v_row->>'id')::uuid;
    end if;
  end if;

  if v_entity_type = 'tenant' then
    v_payload := pg_catalog.jsonb_build_object(
      'id', v_row->'id', 'slug', v_row->'slug', 'display_name', v_row->'display_name',
      'tenant_kind', v_row->'tenant_kind', 'status', v_row->'status'
    );
  elsif v_entity_type = 'scope' then
    v_payload := pg_catalog.jsonb_build_object(
      'id', v_row->'id', 'tenant_id', v_row->'tenant_id', 'parent_scope_id', v_row->'parent_scope_id',
      'scope_type', v_row->'scope_type', 'scope_key', v_row->'scope_key',
      'display_name', v_row->'display_name', 'status', v_row->'status'
    );
  elsif v_entity_type = 'membership' then
    v_payload := pg_catalog.jsonb_build_object(
      'id', v_row->'id', 'tenant_id', v_row->'tenant_id', 'principal_id', v_row->'principal_id',
      'status', v_row->'status', 'valid_from', v_row->'valid_from', 'valid_until', v_row->'valid_until'
    );
  elsif v_entity_type = 'role' then
    v_payload := pg_catalog.jsonb_build_object(
      'id', v_row->'id', 'tenant_id', v_row->'tenant_id', 'role_key', v_row->'role_key',
      'display_name', v_row->'display_name', 'status', v_row->'status'
    );
  elsif v_entity_type = 'role_permissions' then
    v_payload := pg_catalog.jsonb_build_object(
      'tenant_id', v_tenant_id, 'role_id', v_entity_id, 'permission_keys', v_permissions
    );
  elsif v_entity_type = 'role_assignment' then
    select m.principal_id into v_principal_id
    from public.kedu_identity_memberships m
    where m.tenant_id = v_tenant_id and m.id = (v_row->>'membership_id')::uuid;
    v_payload := pg_catalog.jsonb_build_object(
      'id', v_row->'id', 'tenant_id', v_row->'tenant_id', 'membership_id', v_row->'membership_id',
      'principal_id', v_principal_id, 'role_id', v_row->'role_id', 'scope_id', v_row->'scope_id',
      'status', v_row->'status', 'effective_from', v_row->'effective_from',
      'effective_until', v_row->'effective_until'
    );
  else
    raise exception 'Unsupported Kedu Apartments sync entity' using errcode = '22023';
  end if;

  perform public.kedu_identity_queue_apartments_sync_event(
    v_tenant_id, v_entity_type, v_entity_id, v_action, v_payload
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

-- Enqueue an initial snapshot after the Kedu Apartments roles and scopes have been seeded.
create or replace function public.kedu_identity_enqueue_apartments_snapshot()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_tenant_id uuid;
  v_row record;
  v_permissions jsonb;
  v_principal_id uuid;
  v_count integer := 0;
begin
  select id into v_tenant_id from public.kedu_identity_tenants where slug = 'kedu-holdings' and status = 'active';
  if v_tenant_id is null then
    raise exception 'Active Kedu Holdings tenant is missing' using errcode = 'P0002';
  end if;

  for v_row in select id, slug, display_name, tenant_kind, status from public.kedu_identity_tenants where id = v_tenant_id loop
    perform public.kedu_identity_queue_apartments_sync_event(v_tenant_id, 'tenant', v_row.id, 'snapshot',
      pg_catalog.jsonb_build_object('id',v_row.id,'slug',v_row.slug,'display_name',v_row.display_name,'tenant_kind',v_row.tenant_kind,'status',v_row.status));
    v_count := v_count + 1;
  end loop;

  for v_row in select id, tenant_id, parent_scope_id, scope_type, scope_key, display_name, status
    from public.kedu_identity_scopes where tenant_id = v_tenant_id loop
    perform public.kedu_identity_queue_apartments_sync_event(v_tenant_id, 'scope', v_row.id, 'upsert',
      pg_catalog.jsonb_build_object('id',v_row.id,'tenant_id',v_row.tenant_id,'parent_scope_id',v_row.parent_scope_id,
        'scope_type',v_row.scope_type,'scope_key',v_row.scope_key,'display_name',v_row.display_name,'status',v_row.status));
    v_count := v_count + 1;
  end loop;

  for v_row in select id, tenant_id, principal_id, status, valid_from, valid_until
    from public.kedu_identity_memberships where tenant_id = v_tenant_id loop
    perform public.kedu_identity_queue_apartments_sync_event(v_tenant_id, 'membership', v_row.id, 'upsert',
      pg_catalog.jsonb_build_object('id',v_row.id,'tenant_id',v_row.tenant_id,'principal_id',v_row.principal_id,
        'status',v_row.status,'valid_from',v_row.valid_from,'valid_until',v_row.valid_until));
    v_count := v_count + 1;
  end loop;

  for v_row in select id, tenant_id, role_key, display_name, status
    from public.kedu_identity_roles where tenant_id = v_tenant_id loop
    perform public.kedu_identity_queue_apartments_sync_event(v_tenant_id, 'role', v_row.id, 'upsert',
      pg_catalog.jsonb_build_object('id',v_row.id,'tenant_id',v_row.tenant_id,'role_key',v_row.role_key,
        'display_name',v_row.display_name,'status',v_row.status));
    select coalesce(pg_catalog.jsonb_agg(rp.permission_key order by rp.permission_key), '[]'::jsonb)
      into v_permissions from public.kedu_identity_role_permissions rp
      where rp.tenant_id = v_tenant_id and rp.role_id = v_row.id;
    perform public.kedu_identity_queue_apartments_sync_event(v_tenant_id, 'role_permissions', v_row.id, 'snapshot',
      pg_catalog.jsonb_build_object('tenant_id',v_tenant_id,'role_id',v_row.id,'permission_keys',v_permissions));
    v_count := v_count + 2;
  end loop;

  for v_row in select id, tenant_id, membership_id, role_id, scope_id, status, effective_from, effective_until
    from public.kedu_identity_role_assignments where tenant_id = v_tenant_id loop
    select principal_id into v_principal_id from public.kedu_identity_memberships
      where tenant_id = v_tenant_id and id = v_row.membership_id;
    perform public.kedu_identity_queue_apartments_sync_event(v_tenant_id, 'role_assignment', v_row.id, 'upsert',
      pg_catalog.jsonb_build_object('id',v_row.id,'tenant_id',v_row.tenant_id,'membership_id',v_row.membership_id,
        'principal_id',v_principal_id,'role_id',v_row.role_id,'scope_id',v_row.scope_id,'status',v_row.status,
        'effective_from',v_row.effective_from,'effective_until',v_row.effective_until));
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

create or replace function public.kedu_identity_claim_apartments_sync_events(p_batch_size integer default 50, p_lease_seconds integer default 60)
returns table(event_id uuid, tenant_id uuid, entity_type text, entity_id uuid, entity_version bigint,
  event_action text, payload jsonb, lease_token uuid)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_lease_token uuid := gen_random_uuid();
  v_lease_seconds integer := least(greatest(coalesce(p_lease_seconds,60),10),300);
  v_batch_size integer := least(greatest(coalesce(p_batch_size,50),1),100);
begin
  return query
  with candidates as (
    select o.event_id from public.kedu_identity_apartments_sync_outbox o
    where o.delivered_at is null and o.available_at <= clock_timestamp()
      and (o.lease_until is null or o.lease_until <= clock_timestamp())
    order by o.created_at
    for update skip locked
    limit v_batch_size
  ), claimed as (
    update public.kedu_identity_apartments_sync_outbox o
    set lease_token = v_lease_token, lease_until = clock_timestamp() + make_interval(secs => v_lease_seconds),
        attempt_count = o.attempt_count + 1
    from candidates c where o.event_id = c.event_id
    returning o.event_id, o.tenant_id, o.entity_type, o.entity_id, o.entity_version, o.event_action, o.payload
  )
  select c.event_id, c.tenant_id, c.entity_type, c.entity_id, c.entity_version,
         c.event_action, c.payload, v_lease_token from claimed c;
end;
$$;

create or replace function public.kedu_identity_ack_apartments_sync_event(p_event_id uuid, p_lease_token uuid)
returns boolean
language plpgsql security definer set search_path = pg_catalog, public
as $$
begin
  update public.kedu_identity_apartments_sync_outbox
  set delivered_at = clock_timestamp(), lease_token = null, lease_until = null, last_error = null
  where event_id = p_event_id and lease_token = p_lease_token and delivered_at is null;
  return found;
end;
$$;

create or replace function public.kedu_identity_retry_apartments_sync_event(
  p_event_id uuid, p_lease_token uuid, p_retry_after_seconds integer, p_safe_error_code text
) returns boolean
language plpgsql security definer set search_path = pg_catalog, public
as $$
begin
  update public.kedu_identity_apartments_sync_outbox
  set available_at = clock_timestamp() + make_interval(secs => least(greatest(coalesce(p_retry_after_seconds,30),5),3600)),
      lease_token = null, lease_until = null,
      last_error = left(coalesce(nullif(btrim(p_safe_error_code),''),'delivery_failed'),500)
  where event_id = p_event_id and lease_token = p_lease_token and delivered_at is null;
  return found;
end;
$$;

-- Triggers enqueue only Kedu Holdings changes. No trigger performs cross-project network calls.
drop trigger if exists kedu_identity_apartments_sync_tenant on public.kedu_identity_tenants;
create trigger kedu_identity_apartments_sync_tenant
  after insert or update or delete on public.kedu_identity_tenants
  for each row execute function public.kedu_identity_emit_apartments_sync_event('tenant');
drop trigger if exists kedu_identity_apartments_sync_scope on public.kedu_identity_scopes;
create trigger kedu_identity_apartments_sync_scope
  after insert or update or delete on public.kedu_identity_scopes
  for each row execute function public.kedu_identity_emit_apartments_sync_event('scope');
drop trigger if exists kedu_identity_apartments_sync_membership on public.kedu_identity_memberships;
create trigger kedu_identity_apartments_sync_membership
  after insert or update or delete on public.kedu_identity_memberships
  for each row execute function public.kedu_identity_emit_apartments_sync_event('membership');
drop trigger if exists kedu_identity_apartments_sync_role on public.kedu_identity_roles;
create trigger kedu_identity_apartments_sync_role
  after insert or update or delete on public.kedu_identity_roles
  for each row execute function public.kedu_identity_emit_apartments_sync_event('role');
drop trigger if exists kedu_identity_apartments_sync_role_permissions on public.kedu_identity_role_permissions;
create trigger kedu_identity_apartments_sync_role_permissions
  after insert or update or delete on public.kedu_identity_role_permissions
  for each row execute function public.kedu_identity_emit_apartments_sync_event('role_permissions');
drop trigger if exists kedu_identity_apartments_sync_role_assignment on public.kedu_identity_role_assignments;
create trigger kedu_identity_apartments_sync_role_assignment
  after insert or update or delete on public.kedu_identity_role_assignments
  for each row execute function public.kedu_identity_emit_apartments_sync_event('role_assignment');

revoke all on function public.kedu_identity_queue_apartments_sync_event(uuid,text,uuid,text,jsonb) from public, anon, authenticated, service_role;
revoke all on function public.kedu_identity_emit_apartments_sync_event() from public, anon, authenticated, service_role;
revoke all on function public.kedu_identity_enqueue_apartments_snapshot() from public, anon, authenticated;
revoke all on function public.kedu_identity_claim_apartments_sync_events(integer,integer) from public, anon, authenticated;
revoke all on function public.kedu_identity_ack_apartments_sync_event(uuid,uuid) from public, anon, authenticated;
revoke all on function public.kedu_identity_retry_apartments_sync_event(uuid,uuid,integer,text) from public, anon, authenticated;
grant execute on function public.kedu_identity_enqueue_apartments_snapshot() to service_role;
grant execute on function public.kedu_identity_claim_apartments_sync_events(integer,integer) to service_role;
grant execute on function public.kedu_identity_ack_apartments_sync_event(uuid,uuid) to service_role;
grant execute on function public.kedu_identity_retry_apartments_sync_event(uuid,uuid,integer,text) to service_role;

commit;
