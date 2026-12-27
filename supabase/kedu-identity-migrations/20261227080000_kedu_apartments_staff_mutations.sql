-- Apartments-specific server-only mutations; assignment state and audit event are one transaction.
-- Applies only to the dedicated Kedu Identity project.

begin;

create or replace function public.kedu_identity_apartments_invite_staff(
  p_tenant_id uuid,
  p_email text,
  p_token_hash text,
  p_role_id uuid,
  p_scope_id uuid,
  p_inviter_id uuid,
  p_expires_at timestamptz,
  p_reason text
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  v_id uuid;
  v_role_key text;
  v_scope_key text;
begin
  if p_tenant_id is null or p_inviter_id is null or p_role_id is null or p_scope_id is null
    or p_email is null or length(btrim(p_email)) not between 3 and 320
    or p_token_hash !~ '^[a-f0-9]{64}$'
    or p_reason is null or length(btrim(p_reason)) not between 5 and 1000
    or p_expires_at <= now() or p_expires_at > now() + interval '7 days' then
    raise exception 'Invalid invitation request' using errcode='22023';
  end if;

  select r.role_key into v_role_key from public.kedu_identity_roles r
  where r.tenant_id=p_tenant_id and r.id=p_role_id and r.status='active'
    and r.role_key in ('apartments_admin','apartments_manager','apartments_finance','apartments_caretaker','apartments_cleaner','apartments_security');
  select s.scope_key into v_scope_key from public.kedu_identity_scopes s
  where s.tenant_id=p_tenant_id and s.id=p_scope_id and s.status='active';
  if v_role_key is null or v_scope_key is null then raise exception 'Invalid Apartments role or scope' using errcode='23503'; end if;
  if not exists (select 1 from public.kedu_identity_tenants t where t.id=p_tenant_id and t.slug='kedu-holdings' and t.status='active') then
    raise exception 'Kedu Holdings tenant is unavailable' using errcode='42501';
  end if;

  if not exists (
    with recursive ancestors(id,parent_scope_id,depth,path) as (
      select s.id,s.parent_scope_id,0,array[s.id] from public.kedu_identity_scopes s where s.tenant_id=p_tenant_id and s.id=p_scope_id and s.status='active'
      union all
      select p.id,p.parent_scope_id,a.depth+1,a.path||p.id from ancestors a
      join public.kedu_identity_scopes p on p.tenant_id=p_tenant_id and p.id=a.parent_scope_id and p.status='active'
      where a.depth<31 and not p.id=any(a.path)
    )
    select 1 from ancestors target
    join public.kedu_identity_scopes app on app.tenant_id=p_tenant_id and app.scope_key='kedu-apartments' and app.status='active'
    where target.id=app.id
  ) then raise exception 'Scope is outside Kedu Apartments' using errcode='42501'; end if;

  if not exists (
    with recursive ancestors(id,parent_scope_id,depth,path) as (
      select s.id,s.parent_scope_id,0,array[s.id] from public.kedu_identity_scopes s where s.tenant_id=p_tenant_id and s.id=p_scope_id and s.status='active'
      union all
      select p.id,p.parent_scope_id,a.depth+1,a.path||p.id from ancestors a
      join public.kedu_identity_scopes p on p.tenant_id=p_tenant_id and p.id=a.parent_scope_id and p.status='active'
      where a.depth<31 and not p.id=any(a.path)
    )
    select 1 from ancestors target
    join public.kedu_identity_role_assignments aa on aa.tenant_id=p_tenant_id and aa.scope_id=target.id and aa.status='active'
      and aa.effective_from<=now() and (aa.effective_until is null or aa.effective_until>now())
    join public.kedu_identity_memberships am on am.tenant_id=p_tenant_id and am.id=aa.membership_id and am.principal_id=p_inviter_id
      and am.status='active' and (am.valid_from is null or am.valid_from<=now()) and (am.valid_until is null or am.valid_until>now())
    join public.kedu_identity_roles ar on ar.tenant_id=p_tenant_id and ar.id=aa.role_id and ar.status='active'
    join public.kedu_identity_role_permissions ap on ap.tenant_id=p_tenant_id and ap.role_id=ar.id and ap.permission_key='apartments.staff.invite'
  ) then raise exception 'Apartments invitation permission is required at this scope' using errcode='42501'; end if;

  if exists (
    select 1 from public.kedu_identity_role_permissions requested
    where requested.tenant_id=p_tenant_id and requested.role_id=p_role_id
      and not exists (
        with recursive ancestors(id,parent_scope_id,depth,path) as (
          select s.id,s.parent_scope_id,0,array[s.id] from public.kedu_identity_scopes s where s.tenant_id=p_tenant_id and s.id=p_scope_id and s.status='active'
          union all
          select p.id,p.parent_scope_id,a.depth+1,a.path||p.id from ancestors a
          join public.kedu_identity_scopes p on p.tenant_id=p_tenant_id and p.id=a.parent_scope_id and p.status='active'
          where a.depth<31 and not p.id=any(a.path)
        )
        select 1 from ancestors target
        join public.kedu_identity_role_assignments aa on aa.tenant_id=p_tenant_id and aa.scope_id=target.id and aa.status='active'
          and aa.effective_from<=now() and (aa.effective_until is null or aa.effective_until>now())
        join public.kedu_identity_memberships am on am.tenant_id=p_tenant_id and am.id=aa.membership_id and am.principal_id=p_inviter_id
          and am.status='active' and (am.valid_from is null or am.valid_from<=now()) and (am.valid_until is null or am.valid_until>now())
        join public.kedu_identity_roles ar on ar.tenant_id=p_tenant_id and ar.id=aa.role_id and ar.status='active'
        join public.kedu_identity_role_permissions ap on ap.tenant_id=p_tenant_id and ap.role_id=ar.id and ap.permission_key=requested.permission_key
      )
  ) then raise exception 'Requested role exceeds inviter authority' using errcode='42501'; end if;

  insert into public.kedu_identity_invitations(tenant_id,invitee_email,token_hash,role_id,scope_id,invited_by_principal_id,expires_at)
  values(p_tenant_id,lower(btrim(p_email)),p_token_hash,p_role_id,p_scope_id,p_inviter_id,p_expires_at)
  returning id into v_id;
  insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,reason,source,details)
  values(p_tenant_id,p_inviter_id,'apartments.staff.invited','invitation',v_id::text,p_scope_id,btrim(p_reason),'kedu-apartments-staff-api',jsonb_build_object('role_key',v_role_key,'invitee_email',lower(btrim(p_email))));
  return v_id;
end;
$$;

create or replace function public.kedu_identity_apartments_assign_staff(
  p_tenant_id uuid,p_target_principal_id uuid,p_role_id uuid,p_scope_id uuid,p_actor_id uuid,p_reason text
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_assignment_id uuid; v_target_membership uuid; v_role_key text;
begin
  if p_reason is null or length(btrim(p_reason)) not between 5 and 1000 then raise exception 'A valid reason is required' using errcode='22023'; end if;
  select id into v_target_membership from public.kedu_identity_memberships
  where tenant_id=p_tenant_id and principal_id=p_target_principal_id and status='active'
    and (valid_from is null or valid_from<=now()) and (valid_until is null or valid_until>now());
  select role_key into v_role_key from public.kedu_identity_roles where tenant_id=p_tenant_id and id=p_role_id and status='active'
    and role_key in ('apartments_admin','apartments_manager','apartments_finance','apartments_caretaker','apartments_cleaner','apartments_security');
  if v_target_membership is null or v_role_key is null then raise exception 'Target membership or role is unavailable' using errcode='P0002'; end if;
  if not exists (
    with recursive ancestors(id,parent_scope_id,depth,path) as (
      select s.id,s.parent_scope_id,0,array[s.id] from public.kedu_identity_scopes s where s.tenant_id=p_tenant_id and s.id=p_scope_id and s.status='active'
      union all select p.id,p.parent_scope_id,a.depth+1,a.path||p.id from ancestors a join public.kedu_identity_scopes p on p.tenant_id=p_tenant_id and p.id=a.parent_scope_id and p.status='active' where a.depth<31 and not p.id=any(a.path)
    )
    select 1 from ancestors target
    join public.kedu_identity_scopes app on app.tenant_id=p_tenant_id and app.scope_key='kedu-apartments' and app.status='active'
    where exists (select 1 from ancestors a where a.id=app.id)
      and exists (select 1 from public.kedu_identity_role_assignments aa join public.kedu_identity_memberships am on am.tenant_id=aa.tenant_id and am.id=aa.membership_id join public.kedu_identity_roles ar on ar.tenant_id=aa.tenant_id and ar.id=aa.role_id join public.kedu_identity_role_permissions ap on ap.tenant_id=aa.tenant_id and ap.role_id=aa.role_id where aa.tenant_id=p_tenant_id and aa.scope_id=target.id and aa.status='active' and aa.effective_from<=now() and (aa.effective_until is null or aa.effective_until>now()) and am.principal_id=p_actor_id and am.status='active' and (am.valid_from is null or am.valid_from<=now()) and (am.valid_until is null or am.valid_until>now()) and ar.status='active' and ap.permission_key='apartments.staff.assign')
  ) then raise exception 'Apartments assignment permission is required at this scope' using errcode='42501'; end if;
  if exists (
    select 1 from public.kedu_identity_role_permissions rp
    where rp.tenant_id=p_tenant_id and rp.role_id=p_role_id and not exists (
      with recursive ancestors(id,parent_scope_id,depth,path) as (
        select s.id,s.parent_scope_id,0,array[s.id] from public.kedu_identity_scopes s
        where s.tenant_id=p_tenant_id and s.id=p_scope_id and s.status='active'
        union all
        select parent.id,parent.parent_scope_id,a.depth+1,a.path||parent.id
        from ancestors a join public.kedu_identity_scopes parent
          on parent.tenant_id=p_tenant_id and parent.id=a.parent_scope_id and parent.status='active'
        where a.depth<31 and not parent.id=any(a.path)
      )
      select 1 from ancestors target
      join public.kedu_identity_role_assignments aa on aa.tenant_id=p_tenant_id and aa.scope_id=target.id
        and aa.status='active' and aa.effective_from<=now() and (aa.effective_until is null or aa.effective_until>now())
      join public.kedu_identity_memberships am on am.tenant_id=p_tenant_id and am.id=aa.membership_id
        and am.principal_id=p_actor_id and am.status='active'
        and (am.valid_from is null or am.valid_from<=now()) and (am.valid_until is null or am.valid_until>now())
      join public.kedu_identity_roles ar on ar.tenant_id=p_tenant_id and ar.id=aa.role_id and ar.status='active'
      join public.kedu_identity_role_permissions ap on ap.tenant_id=p_tenant_id and ap.role_id=ar.id
        and ap.permission_key=rp.permission_key
    )
  ) then raise exception 'Requested role exceeds administrator authority' using errcode='42501'; end if;
  if exists(select 1 from public.kedu_identity_role_assignments where tenant_id=p_tenant_id and membership_id=v_target_membership and role_id=p_role_id and scope_id=p_scope_id and status='active' and effective_from<=now() and (effective_until is null or effective_until>now())) then raise exception 'Assignment already exists' using errcode='23505'; end if;
  insert into public.kedu_identity_role_assignments(tenant_id,membership_id,role_id,scope_id,status,effective_from,assigned_by_principal_id,reason)
  values(p_tenant_id,v_target_membership,p_role_id,p_scope_id,'active',now(),p_actor_id,btrim(p_reason)) returning id into v_assignment_id;
  insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,reason,source,details)
  values(p_tenant_id,p_actor_id,'apartments.staff.role.assigned','role_assignment',v_assignment_id::text,p_scope_id,btrim(p_reason),'kedu-apartments-staff-api',jsonb_build_object('target_principal_id',p_target_principal_id,'role_key',v_role_key));
  return v_assignment_id;
end;
$$;

create or replace function public.kedu_identity_apartments_suspend_staff(
  p_tenant_id uuid,p_target_principal_id uuid,p_assignment_id uuid,p_actor_id uuid,p_reason text
) returns boolean
language plpgsql security definer set search_path = pg_catalog, public
as $$
declare v_assignment public.kedu_identity_role_assignments%rowtype; v_role_key text;
begin
  if p_reason is null or length(btrim(p_reason)) not between 5 and 1000 then raise exception 'A valid reason is required' using errcode='22023'; end if;
  select a.* into v_assignment from public.kedu_identity_role_assignments a
  join public.kedu_identity_memberships m on m.tenant_id=a.tenant_id and m.id=a.membership_id and m.principal_id=p_target_principal_id
  where a.tenant_id=p_tenant_id and a.id=p_assignment_id for update;
  if not found or v_assignment.status <> 'active' then raise exception 'Active assignment is unavailable' using errcode='P0002'; end if;
  select role_key into v_role_key from public.kedu_identity_roles where tenant_id=p_tenant_id and id=v_assignment.role_id and status='active'
    and role_key in ('apartments_admin','apartments_manager','apartments_finance','apartments_caretaker','apartments_cleaner','apartments_security');
  if v_role_key is null then raise exception 'Apartments role is unavailable' using errcode='P0002'; end if;
  if not exists (
    with recursive ancestors(id,parent_scope_id,depth,path) as (
      select s.id,s.parent_scope_id,0,array[s.id] from public.kedu_identity_scopes s where s.tenant_id=p_tenant_id and s.id=v_assignment.scope_id and s.status='active'
      union all select p.id,p.parent_scope_id,a.depth+1,a.path||p.id from ancestors a join public.kedu_identity_scopes p on p.tenant_id=p_tenant_id and p.id=a.parent_scope_id and p.status='active' where a.depth<31 and not p.id=any(a.path)
    )
    select 1 from ancestors target join public.kedu_identity_scopes app on app.tenant_id=p_tenant_id and app.scope_key='kedu-apartments' and app.status='active'
    where exists(select 1 from ancestors a where a.id=app.id)
      and exists(select 1 from public.kedu_identity_role_assignments aa join public.kedu_identity_memberships am on am.tenant_id=aa.tenant_id and am.id=aa.membership_id join public.kedu_identity_roles ar on ar.tenant_id=aa.tenant_id and ar.id=aa.role_id join public.kedu_identity_role_permissions ap on ap.tenant_id=aa.tenant_id and ap.role_id=aa.role_id where aa.tenant_id=p_tenant_id and aa.scope_id=target.id and aa.status='active' and aa.effective_from<=now() and (aa.effective_until is null or aa.effective_until>now()) and am.principal_id=p_actor_id and am.status='active' and (am.valid_from is null or am.valid_from<=now()) and (am.valid_until is null or am.valid_until>now()) and ar.status='active' and ap.permission_key='apartments.staff.suspend')
  ) then raise exception 'Apartments suspension permission is required at this scope' using errcode='42501'; end if;
  update public.kedu_identity_role_assignments set status='suspended',effective_until=least(coalesce(effective_until,now()),now()) where id=v_assignment.id;
  insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,reason,source,details)
  values(p_tenant_id,p_actor_id,'apartments.staff.assignment.suspended','role_assignment',v_assignment.id::text,v_assignment.scope_id,btrim(p_reason),'kedu-apartments-staff-api',jsonb_build_object('target_principal_id',p_target_principal_id,'role_key',v_role_key));
  return true;
end;
$$;

revoke all on function public.kedu_identity_apartments_invite_staff(uuid,text,text,uuid,uuid,uuid,timestamptz,text) from public,anon,authenticated;
revoke all on function public.kedu_identity_apartments_assign_staff(uuid,uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
revoke all on function public.kedu_identity_apartments_suspend_staff(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.kedu_identity_apartments_invite_staff(uuid,text,text,uuid,uuid,uuid,timestamptz,text) to service_role;
grant execute on function public.kedu_identity_apartments_assign_staff(uuid,uuid,uuid,uuid,uuid,text) to service_role;
grant execute on function public.kedu_identity_apartments_suspend_staff(uuid,uuid,uuid,uuid,text) to service_role;

commit;
