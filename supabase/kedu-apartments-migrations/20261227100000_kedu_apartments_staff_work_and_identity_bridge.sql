-- Additive Apartments operational queues and explicit Kedu Identity / legacy Auth crosswalk.
-- This targets only the shared Kedu Holdings/Apartments project after its base operations migration.
-- Identity principal UUIDs are external identifiers: no cross-project foreign keys or email matching.

begin;

create table if not exists public.kedu_apartments_property_identity_scopes (
  property_id uuid primary key references public.kedu_apartments_properties(id) on delete restrict,
  identity_scope_key text not null unique check (identity_scope_key ~ '^kedu-apartments\.[a-z0-9]+([.-][a-z0-9]+)*$'),
  identity_scope_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);

insert into public.kedu_apartments_property_identity_scopes(property_id,identity_scope_key)
select p.id, v.scope_key
from public.kedu_apartments_properties p
join (values
  ('Chala Town','kedu-apartments.chala-town'),
  ('Taveta Town','kedu-apartments.taveta-town'),
  ('Half London','kedu-apartments.half-london')
) as v(property_name,scope_key) on v.property_name=p.property_name
on conflict(property_id) do update set identity_scope_key=excluded.identity_scope_key,updated_at=clock_timestamp();

create table if not exists public.kedu_apartments_identity_links (
  id uuid primary key default gen_random_uuid(),
  identity_principal_id uuid not null unique,
  legacy_auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  link_status text not null default 'active' check (link_status in ('active','revoked')),
  link_method text not null check (link_method in ('dual_session_proof','administrator_verified')),
  linked_at timestamptz not null default clock_timestamp(),
  linked_by_identity_principal_id uuid not null,
  revoked_at timestamptz,
  constraint kedu_apartments_identity_link_revocation_check check ((link_status='active' and revoked_at is null) or (link_status='revoked' and revoked_at is not null))
);
create index if not exists kedu_apartments_identity_links_status_idx on public.kedu_apartments_identity_links(link_status,linked_at desc);

create table if not exists public.kedu_apartments_work_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.kedu_apartments_properties(id) on delete restrict,
  identity_scope_key text not null,
  task_type text not null check (task_type in ('maintenance','cleaning_turnover','security_patrol')),
  title text not null check (char_length(btrim(title)) between 3 and 160),
  instructions text not null default '' check (char_length(instructions)<=2000),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'assigned' check (status in ('assigned','accepted','in_progress','completed','cancelled')),
  assigned_identity_principal_id uuid not null,
  created_by_identity_principal_id uuid not null,
  checklist jsonb not null default '[]'::jsonb check (jsonb_typeof(checklist)='array' and jsonb_array_length(checklist)<=40),
  completion_note text check (completion_note is null or char_length(completion_note)<=2000),
  due_at timestamptz,
  accepted_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_apartments_work_scope_property_check foreign key(property_id) references public.kedu_apartments_property_identity_scopes(property_id) on delete restrict
);
create index if not exists kedu_apartments_work_assignee_idx on public.kedu_apartments_work_items(assigned_identity_principal_id,status,created_at desc);
create index if not exists kedu_apartments_work_scope_queue_idx on public.kedu_apartments_work_items(identity_scope_key,status,priority,created_at desc);

create table if not exists public.kedu_apartments_security_incidents (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.kedu_apartments_properties(id) on delete restrict,
  identity_scope_key text not null,
  incident_type text not null check (incident_type in ('safety','access_control','property_damage','disturbance','suspicious_activity','other')),
  severity text not null check (severity in ('low','medium','high','critical')),
  summary text not null check (char_length(btrim(summary)) between 5 and 500),
  location_detail text check (location_detail is null or char_length(location_detail)<=300),
  immediate_action text not null check (char_length(btrim(immediate_action)) between 1 and 1500),
  status text not null default 'open' check (status in ('open','under_review','resolved')),
  reported_by_identity_principal_id uuid not null,
  reviewed_by_identity_principal_id uuid,
  occurred_at timestamptz not null,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_apartments_incident_scope_property_check foreign key(property_id) references public.kedu_apartments_property_identity_scopes(property_id) on delete restrict
);
create index if not exists kedu_apartments_incidents_scope_idx on public.kedu_apartments_security_incidents(identity_scope_key,status,occurred_at desc);

create table if not exists public.kedu_apartments_identity_audit_events (
  id bigint generated always as identity primary key,
  actor_identity_principal_id uuid not null,
  legacy_auth_user_id uuid references auth.users(id) on delete restrict,
  event_key text not null check (event_key ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9]*){1,6}$'),
  resource_type text not null check (char_length(btrim(resource_type)) between 1 and 100),
  resource_id text,
  identity_scope_key text,
  reason text check (reason is null or char_length(reason)<=1000),
  correlation_id text,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details)='object'),
  occurred_at timestamptz not null default clock_timestamp()
);
create index if not exists kedu_apartments_identity_audit_recent_idx on public.kedu_apartments_identity_audit_events(occurred_at desc);
create or replace function public.kedu_apartments_identity_audit_immutable()
returns trigger language plpgsql set search_path=pg_catalog
as $$ begin raise exception 'Apartments Identity audit events are append-only' using errcode='55000'; end $$;
drop trigger if exists kedu_apartments_identity_audit_no_mutation on public.kedu_apartments_identity_audit_events;
create trigger kedu_apartments_identity_audit_no_mutation before update or delete on public.kedu_apartments_identity_audit_events for each row execute function public.kedu_apartments_identity_audit_immutable();

create table if not exists public.kedu_apartments_identity_sync_nonces (
  nonce text primary key check (nonce ~ '^[A-Za-z0-9_-]{16,128}$'),
  expires_at timestamptz not null
);
create index if not exists kedu_apartments_identity_sync_nonce_expiry_idx on public.kedu_apartments_identity_sync_nonces(expires_at);

alter table public.kedu_apartments_property_identity_scopes enable row level security;
alter table public.kedu_apartments_identity_links enable row level security;
alter table public.kedu_apartments_work_items enable row level security;
alter table public.kedu_apartments_security_incidents enable row level security;
alter table public.kedu_apartments_identity_audit_events enable row level security;
alter table public.kedu_apartments_identity_sync_nonces enable row level security;
revoke all on public.kedu_apartments_property_identity_scopes,public.kedu_apartments_identity_links,
  public.kedu_apartments_work_items,public.kedu_apartments_security_incidents,
  public.kedu_apartments_identity_audit_events,public.kedu_apartments_identity_sync_nonces from public,anon,authenticated;
grant select,insert,update on public.kedu_apartments_identity_links to service_role;
grant select,insert,update on public.kedu_apartments_property_identity_scopes to service_role;
grant select on public.kedu_apartments_work_items,public.kedu_apartments_security_incidents,public.kedu_apartments_identity_audit_events to service_role;
grant insert,select,delete on public.kedu_apartments_identity_sync_nonces to service_role;
grant usage,select on sequence public.kedu_apartments_identity_audit_events_id_seq to service_role;

create or replace function public.kedu_apartments_create_identity_work_item(
  p_actor_identity_principal_id uuid,p_assignee_identity_principal_id uuid,p_property_id uuid,p_scope_key text,
  p_task_type text,p_title text,p_instructions text,p_priority text,p_checklist jsonb,p_due_at timestamptz,p_reason text,p_correlation_id text
) returns uuid language plpgsql security definer set search_path=pg_catalog,public
as $$
declare v_id uuid;
begin
  if p_actor_identity_principal_id is null or p_assignee_identity_principal_id is null or p_property_id is null
    or p_scope_key is null or p_task_type not in ('maintenance','cleaning_turnover','security_patrol')
    or p_title is null or char_length(btrim(p_title)) not between 3 and 160
    or p_priority not in ('low','normal','high','urgent') or p_checklist is null or jsonb_typeof(p_checklist)<>'array'
    or jsonb_array_length(p_checklist)>40 or p_reason is null or char_length(btrim(p_reason)) not between 5 and 1000 then
    raise exception 'Invalid work item' using errcode='22023';
  end if;
  if not exists(select 1 from public.kedu_apartments_property_identity_scopes s join public.kedu_apartments_properties p on p.id=s.property_id where s.property_id=p_property_id and s.identity_scope_key=p_scope_key and p.is_active) then
    raise exception 'Property scope unavailable' using errcode='P0002';
  end if;
  insert into public.kedu_apartments_work_items(property_id,identity_scope_key,task_type,title,instructions,priority,assigned_identity_principal_id,created_by_identity_principal_id,checklist,due_at)
  values(p_property_id,p_scope_key,p_task_type,btrim(p_title),coalesce(btrim(p_instructions),''),p_priority,p_assignee_identity_principal_id,p_actor_identity_principal_id,p_checklist,p_due_at)
  returning id into v_id;
  insert into public.kedu_apartments_identity_audit_events(actor_identity_principal_id,event_key,resource_type,resource_id,identity_scope_key,reason,correlation_id,details)
  values(p_actor_identity_principal_id,'apartments.work.assigned','work_item',v_id::text,p_scope_key,btrim(p_reason),p_correlation_id,jsonb_build_object('assignee_identity_principal_id',p_assignee_identity_principal_id,'task_type',p_task_type));
  return v_id;
end $$;

create or replace function public.kedu_apartments_update_identity_work_item(
  p_actor_identity_principal_id uuid,p_task_id uuid,p_action text,p_completion_note text,p_checklist jsonb,p_reason text,p_can_manage boolean,p_correlation_id text
) returns boolean language plpgsql security definer set search_path=pg_catalog,public
as $$
declare v_item public.kedu_apartments_work_items%rowtype; v_status text; v_now timestamptz:=clock_timestamp();
begin
  if p_reason is null or char_length(btrim(p_reason)) not between 5 and 1000 or p_action not in ('accept','start','complete','cancel','checklist') then
    raise exception 'Invalid work update' using errcode='22023';
  end if;
  select * into v_item from public.kedu_apartments_work_items where id=p_task_id for update;
  if not found then raise exception 'Work item unavailable' using errcode='P0002'; end if;
  if v_item.assigned_identity_principal_id<>p_actor_identity_principal_id and not coalesce(p_can_manage,false) then raise exception 'Work item is not assigned to this staff member' using errcode='42501'; end if;
  if p_action='accept' and v_item.status='assigned' then v_status:='accepted';
  elsif p_action='start' and v_item.status in ('assigned','accepted') then v_status:='in_progress';
  elsif p_action='complete' and v_item.status='in_progress' then v_status:='completed';
  elsif p_action='cancel' and coalesce(p_can_manage,false) and v_item.status in ('assigned','accepted','in_progress') then v_status:='cancelled';
  elsif p_action='checklist' and v_item.status in ('accepted','in_progress') then v_status:=v_item.status;
  else raise exception 'Invalid work-item state transition' using errcode='55000'; end if;
  if p_checklist is not null and (jsonb_typeof(p_checklist)<>'array' or jsonb_array_length(p_checklist)>40) then raise exception 'Invalid checklist' using errcode='22023'; end if;
  if p_checklist is not null and exists(
    select 1 from jsonb_array_elements(p_checklist) as step(value)
    where jsonb_typeof(step.value)<>'object'
      or coalesce(step.value->>'id','') !~ '^[A-Za-z0-9_-]{1,40}$'
      or coalesce(step.value->>'label','') = ''
      or char_length(step.value->>'label') > 120
      or coalesce(step.value->>'completed','false') not in ('true','false')
  ) then raise exception 'Invalid checklist entry' using errcode='22023'; end if;
  if p_action='checklist' and p_checklist is null then raise exception 'Checklist is required' using errcode='22023'; end if;
  if p_action='complete' and exists(
    select 1 from jsonb_array_elements(coalesce(p_checklist,v_item.checklist)) as step(value)
    where coalesce(step.value->>'completed','false')<>'true'
  ) then raise exception 'Complete every checklist item before closing work' using errcode='55000'; end if;
  if p_action='complete' and p_completion_note is not null and char_length(p_completion_note)>2000 then raise exception 'Completion note is too long' using errcode='22023'; end if;
  update public.kedu_apartments_work_items set status=v_status,
    accepted_at=case when p_action='accept' then coalesce(accepted_at,v_now) else accepted_at end,
    started_at=case when p_action='start' then coalesce(started_at,v_now) else started_at end,
    completed_at=case when p_action='complete' then v_now else completed_at end,
    cancelled_at=case when p_action='cancel' then v_now else cancelled_at end,
    completion_note=case when p_action='complete' then nullif(btrim(p_completion_note),'') else completion_note end,
    checklist=coalesce(p_checklist,checklist),updated_at=v_now where id=p_task_id;
  insert into public.kedu_apartments_identity_audit_events(actor_identity_principal_id,event_key,resource_type,resource_id,identity_scope_key,reason,correlation_id,details)
  values(p_actor_identity_principal_id,'apartments.work.'||case p_action when 'accept' then 'accepted' when 'start' then 'started' when 'complete' then 'completed' when 'checklist' then 'checklist.updated' else 'cancelled' end,'work_item',p_task_id::text,v_item.identity_scope_key,btrim(p_reason),p_correlation_id,jsonb_build_object('from_status',v_item.status,'to_status',v_status));
  return true;
end $$;

create or replace function public.kedu_apartments_record_identity_security_incident(
  p_actor_identity_principal_id uuid,p_property_id uuid,p_scope_key text,p_incident_type text,p_severity text,
  p_summary text,p_location_detail text,p_immediate_action text,p_occurred_at timestamptz,p_reason text,p_correlation_id text
) returns uuid language plpgsql security definer set search_path=pg_catalog,public
as $$
declare v_id uuid;
begin
  if p_actor_identity_principal_id is null or p_incident_type not in ('safety','access_control','property_damage','disturbance','suspicious_activity','other')
    or p_severity not in ('low','medium','high','critical') or p_summary is null or char_length(btrim(p_summary)) not between 5 and 500
    or p_immediate_action is null or char_length(btrim(p_immediate_action)) not between 1 and 1500
    or p_occurred_at is null or p_occurred_at>clock_timestamp()+interval '5 minutes'
    or p_reason is null or char_length(btrim(p_reason)) not between 5 and 1000 then raise exception 'Invalid security incident' using errcode='22023'; end if;
  if not exists(select 1 from public.kedu_apartments_property_identity_scopes s join public.kedu_apartments_properties p on p.id=s.property_id where s.property_id=p_property_id and s.identity_scope_key=p_scope_key and p.is_active) then raise exception 'Property scope unavailable' using errcode='P0002'; end if;
  insert into public.kedu_apartments_security_incidents(property_id,identity_scope_key,incident_type,severity,summary,location_detail,immediate_action,reported_by_identity_principal_id,occurred_at)
  values(p_property_id,p_scope_key,p_incident_type,p_severity,btrim(p_summary),nullif(btrim(p_location_detail),''),btrim(p_immediate_action),p_actor_identity_principal_id,p_occurred_at) returning id into v_id;
  insert into public.kedu_apartments_identity_audit_events(actor_identity_principal_id,event_key,resource_type,resource_id,identity_scope_key,reason,correlation_id,details)
  values(p_actor_identity_principal_id,'apartments.security.incident.recorded','security_incident',v_id::text,p_scope_key,btrim(p_reason),p_correlation_id,jsonb_build_object('incident_type',p_incident_type,'severity',p_severity));
  return v_id;
end $$;

create or replace function public.kedu_apartments_link_identity_to_legacy_user(
  p_identity_principal_id uuid,p_legacy_auth_user_id uuid,p_linked_by_identity_principal_id uuid
) returns uuid language plpgsql security definer set search_path=pg_catalog,public
as $$
declare v_id uuid;
begin
  if p_identity_principal_id is null or p_legacy_auth_user_id is null or p_linked_by_identity_principal_id is null or p_identity_principal_id<>p_linked_by_identity_principal_id then
    raise exception 'Link requires proof of both current accounts' using errcode='22023';
  end if;
  insert into public.kedu_apartments_identity_links(identity_principal_id,legacy_auth_user_id,link_method,linked_by_identity_principal_id)
  values(p_identity_principal_id,p_legacy_auth_user_id,'dual_session_proof',p_linked_by_identity_principal_id)
  returning id into v_id;
  insert into public.kedu_apartments_identity_audit_events(actor_identity_principal_id,legacy_auth_user_id,event_key,resource_type,resource_id,reason,details)
  values(p_linked_by_identity_principal_id,p_legacy_auth_user_id,'apartments.identity.legacy.linked','identity_link',v_id::text,'Proved simultaneous control of Kedu Identity and legacy Apartments sessions','{}'::jsonb);
  return v_id;
end $$;

create or replace function public.kedu_apartments_claim_identity_sync_nonce(p_nonce text,p_expires_at timestamptz)
returns boolean language plpgsql security definer set search_path=pg_catalog,public
as $$
begin
  if p_nonce !~ '^[A-Za-z0-9_-]{16,128}$' or p_expires_at<=clock_timestamp() or p_expires_at>clock_timestamp()+interval '10 minutes' then return false; end if;
  delete from public.kedu_apartments_identity_sync_nonces where expires_at<=clock_timestamp();
  insert into public.kedu_apartments_identity_sync_nonces(nonce,expires_at) values(p_nonce,p_expires_at) on conflict do nothing;
  return found;
end $$;

revoke all on function public.kedu_apartments_create_identity_work_item(uuid,uuid,uuid,text,text,text,text,text,jsonb,timestamptz,text,text) from public,anon,authenticated;
revoke all on function public.kedu_apartments_update_identity_work_item(uuid,uuid,text,text,jsonb,text,boolean,text) from public,anon,authenticated;
revoke all on function public.kedu_apartments_record_identity_security_incident(uuid,uuid,text,text,text,text,text,text,timestamptz,text,text) from public,anon,authenticated;
revoke all on function public.kedu_apartments_link_identity_to_legacy_user(uuid,uuid,uuid) from public,anon,authenticated;
revoke all on function public.kedu_apartments_claim_identity_sync_nonce(text,timestamptz) from public,anon,authenticated;
grant execute on function public.kedu_apartments_create_identity_work_item(uuid,uuid,uuid,text,text,text,text,text,jsonb,timestamptz,text,text) to service_role;
grant execute on function public.kedu_apartments_update_identity_work_item(uuid,uuid,text,text,jsonb,text,boolean,text) to service_role;
grant execute on function public.kedu_apartments_record_identity_security_incident(uuid,uuid,text,text,text,text,text,text,timestamptz,text,text) to service_role;
grant execute on function public.kedu_apartments_link_identity_to_legacy_user(uuid,uuid,uuid) to service_role;
grant execute on function public.kedu_apartments_claim_identity_sync_nonce(text,timestamptz) to service_role;

commit;
