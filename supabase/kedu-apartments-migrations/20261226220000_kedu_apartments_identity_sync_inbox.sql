-- DRAFT ONLY. Apply only to the Kedu Holdings shared Supabase project after review.
-- This migration adds namespaced sync tables only. It does not alter existing Auth users or business records.
-- The Identity outbox worker posts signed events to the Apartments API; no cross-database trigger call exists.

begin;

create table if not exists public.kedu_apartments_identity_sync_inbox (
  event_id uuid primary key,
  integration_key text not null check (integration_key = 'kedu-apartments'),
  tenant_id uuid not null,
  entity_type text not null check (entity_type in ('tenant','scope','membership','role','role_permissions','role_assignment')),
  entity_id uuid not null,
  entity_version bigint not null check (entity_version > 0),
  event_action text not null check (event_action in ('upsert','delete','snapshot')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  received_at timestamptz not null default clock_timestamp(),
  processed_at timestamptz,
  processing_state text not null default 'received' check (processing_state in ('received','applied','stale')),
  constraint kedu_apartments_identity_sync_inbox_version_unique
    unique (integration_key, entity_type, entity_id, entity_version)
);

create index if not exists kedu_apartments_identity_sync_inbox_received_idx
  on public.kedu_apartments_identity_sync_inbox(received_at desc);

-- Versioned latest-state projection. It supports diagnostics and lookups, but is not the authorization authority.
create table if not exists public.kedu_apartments_identity_projection (
  integration_key text not null check (integration_key = 'kedu-apartments'),
  tenant_id uuid not null,
  entity_type text not null check (entity_type in ('tenant','scope','membership','role','role_permissions','role_assignment')),
  entity_id uuid not null,
  source_version bigint not null check (source_version > 0),
  event_action text not null check (event_action in ('upsert','delete','snapshot')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  synced_at timestamptz not null default clock_timestamp(),
  primary key (integration_key, entity_type, entity_id)
);

create index if not exists kedu_apartments_identity_projection_tenant_type_idx
  on public.kedu_apartments_identity_projection(tenant_id, entity_type, synced_at desc);

alter table public.kedu_apartments_identity_sync_inbox enable row level security;
alter table public.kedu_apartments_identity_projection enable row level security;
revoke all on public.kedu_apartments_identity_sync_inbox,
  public.kedu_apartments_identity_projection from public, anon, authenticated;
grant insert, select on public.kedu_apartments_identity_sync_inbox to service_role;
grant select on public.kedu_apartments_identity_projection to service_role;

create or replace function public.kedu_apartments_apply_identity_sync_event()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_rows integer;
begin
  insert into public.kedu_apartments_identity_projection
    (integration_key, tenant_id, entity_type, entity_id, source_version, event_action, payload, synced_at)
  values
    (new.integration_key, new.tenant_id, new.entity_type, new.entity_id, new.entity_version,
     new.event_action, new.payload, clock_timestamp())
  on conflict (integration_key, entity_type, entity_id)
  do update set tenant_id = excluded.tenant_id,
                source_version = excluded.source_version,
                event_action = excluded.event_action,
                payload = excluded.payload,
                synced_at = clock_timestamp()
  where excluded.source_version > public.kedu_apartments_identity_projection.source_version;

  get diagnostics v_rows = row_count;
  update public.kedu_apartments_identity_sync_inbox
  set processed_at = clock_timestamp(),
      processing_state = case when v_rows = 1 then 'applied' else 'stale' end
  where event_id = new.event_id;
  return new;
end;
$$;

drop trigger if exists kedu_apartments_apply_identity_sync_event_after_insert on public.kedu_apartments_identity_sync_inbox;
create trigger kedu_apartments_apply_identity_sync_event_after_insert
  after insert on public.kedu_apartments_identity_sync_inbox
  for each row execute function public.kedu_apartments_apply_identity_sync_event();

revoke all on function public.kedu_apartments_apply_identity_sync_event() from public, anon, authenticated, service_role;

commit;
