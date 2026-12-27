-- Secure administrator editing for the Kedu Identity directory.
-- Auth email and credential mutations remain in Supabase Auth Admin; this
-- migration only adds Identity permissions and atomic profile/audit RPCs.

insert into public.kedu_identity_permissions (permission_key, description, risk_level)
values
  ('identity.members.email.manage', 'Request verified login-email changes for members in the assigned scope.', 'sensitive'),
  ('identity.credentials.reset', 'Issue one-time password-recovery links for members in the assigned scope.', 'sensitive')
on conflict (permission_key) do update
set description = excluded.description,
    risk_level = excluded.risk_level;

insert into public.kedu_identity_role_permissions (tenant_id, role_id, permission_key, granted_by_principal_id)
select t.id, r.id, permission.permission_key, state.principal_id
from public.kedu_identity_tenants t
join public.kedu_identity_roles r on r.tenant_id = t.id and r.role_key = 'identity_administrator' and r.status = 'active'
join public.kedu_identity_bootstrap_state state on state.tenant_id = t.id and state.bootstrap_key = 'first_admin'
cross join (values ('identity.members.email.manage'), ('identity.credentials.reset')) as permission(permission_key)
where t.slug = 'kedu-holdings'
on conflict (tenant_id, role_id, permission_key) do nothing;

create or replace function public.kedu_identity_admin_update_principal(
  p_tenant_id uuid,
  p_principal_id uuid,
  p_actor_id uuid,
  p_display_name text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_display_name text := pg_catalog.btrim(coalesce(p_display_name, ''));
begin
  if p_tenant_id is null or p_principal_id is null or p_actor_id is null
    or pg_catalog.char_length(v_display_name) not between 1 and 160 then
    raise exception 'Invalid Identity profile update' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.kedu_identity_memberships m
    where m.tenant_id = p_tenant_id and m.principal_id = p_principal_id
  ) then
    raise exception 'Identity principal is outside the tenant' using errcode = '42501';
  end if;

  update public.kedu_identity_principals
    set display_name = v_display_name, updated_at = pg_catalog.now()
    where id = p_principal_id;
  if not found then
    raise exception 'Identity principal not found' using errcode = 'P0002';
  end if;

  insert into public.kedu_identity_audit_events (
    tenant_id, actor_principal_id, event_key, target_type, target_id, reason, source, details
  ) values (
    p_tenant_id, p_actor_id, 'identity.member.profile_updated', 'principal', p_principal_id::text,
    'Identity profile updated by an authorized administrator', 'kedu-identity-admin',
    pg_catalog.jsonb_build_object('changed_fields', pg_catalog.jsonb_build_array('display_name'))
  );

  return true;
end;
$$;

create or replace function public.kedu_identity_admin_record_action(
  p_tenant_id uuid,
  p_principal_id uuid,
  p_actor_id uuid,
  p_event_key text,
  p_outcome text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if p_tenant_id is null or p_principal_id is null or p_actor_id is null
    or p_event_key is null or p_outcome is null
    or p_event_key not in (
      'identity.member.email_change_requested',
      'identity.member.email_verification_resent',
      'identity.credentials.reset_link_requested'
    )
    or p_outcome not in ('link_generated', 'email_sent', 'email_unavailable', 'generation_failed') then
    raise exception 'Invalid Identity audit action' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.kedu_identity_memberships m
    where m.tenant_id = p_tenant_id and m.principal_id = p_principal_id
  ) then
    raise exception 'Identity principal is outside the tenant' using errcode = '42501';
  end if;

  insert into public.kedu_identity_audit_events (
    tenant_id, actor_principal_id, event_key, target_type, target_id, reason, source, details
  ) values (
    p_tenant_id, p_actor_id, p_event_key, 'principal', p_principal_id::text,
    'Requested by an authorized Identity administrator', 'kedu-identity-admin',
    pg_catalog.jsonb_build_object('outcome', p_outcome)
  );
  return true;
end;
$$;

create or replace function public.kedu_identity_sync_verified_email(
  p_principal_id uuid,
  p_email text,
  p_verified_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_existing_email text;
  v_existing_verified_at timestamptz;
begin
  if p_principal_id is null or p_verified_at is null
    or pg_catalog.char_length(v_email) not between 3 and 320
    or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid confirmed Identity email' using errcode = '22023';
  end if;

  select primary_email, email_verified_at into v_existing_email, v_existing_verified_at
    from public.kedu_identity_principals where id = p_principal_id for update;
  if not found then
    raise exception 'Identity principal not found' using errcode = 'P0002';
  end if;
  if pg_catalog.lower(coalesce(v_existing_email, '')) = v_email and v_existing_verified_at is not null then
    return true;
  end if;

  update public.kedu_identity_principals
    set primary_email = v_email, email_verified_at = p_verified_at, updated_at = pg_catalog.now()
    where id = p_principal_id;
  insert into public.kedu_identity_audit_events (
    actor_principal_id, event_key, target_type, target_id, reason, source, details
  ) values (
    null, 'identity.member.email_verified', 'principal', p_principal_id::text,
    'Provider-confirmed email synchronized to the Identity directory', 'kedu-identity-auth-callback',
    pg_catalog.jsonb_build_object('provider', 'supabase_auth')
  );
  return true;
end;
$$;

revoke all on function public.kedu_identity_admin_update_principal(uuid, uuid, uuid, text)
  from public, anon, authenticated;
revoke all on function public.kedu_identity_admin_record_action(uuid, uuid, uuid, text, text)
  from public, anon, authenticated;
revoke all on function public.kedu_identity_sync_verified_email(uuid, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.kedu_identity_admin_update_principal(uuid, uuid, uuid, text)
  to service_role;
grant execute on function public.kedu_identity_admin_record_action(uuid, uuid, uuid, text, text)
  to service_role;
grant execute on function public.kedu_identity_sync_verified_email(uuid, text, timestamptz)
  to service_role;
