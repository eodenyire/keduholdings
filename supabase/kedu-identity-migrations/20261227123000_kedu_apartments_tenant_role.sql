begin;

do $$
declare v_tenant uuid; v_scope uuid; v_actor uuid; v_role uuid;
begin
  select id into v_tenant from public.kedu_identity_tenants where slug='kedu-holdings' and status='active';
  select id into v_scope from public.kedu_identity_scopes where tenant_id=v_tenant and scope_key='kedu-apartments' and status='active';
  select id into v_actor from public.kedu_identity_principals where lower(primary_email)='eodenyire@gmail.com' and status='active';
  if v_tenant is null or v_scope is null or v_actor is null then raise exception 'Kedu Identity Apartments foundation is required'; end if;
  insert into public.kedu_identity_permissions(permission_key,description,risk_level) values
    ('apartments.tenant.portal','Read the authenticated tenant portal records assigned to the tenant principal.','standard'),
    ('apartments.tenant.maintenance','Submit and view maintenance requests for the authenticated tenant tenancy.','standard'),
    ('apartments.tenant.manage','Create and manage tenant profiles, leases, notices, and maintenance workflows.','sensitive')
  on conflict(permission_key) do update set description=excluded.description,risk_level=excluded.risk_level;
  insert into public.kedu_identity_roles(tenant_id,role_key,display_name,description,is_system_role,status,created_by_principal_id)
  values(v_tenant,'apartments_tenant','Apartments Tenant','Access only to the signed-in tenant profile, active lease, notices, rent balance, and own maintenance requests.',true,'active',v_actor)
  on conflict(tenant_id,role_key) do update set display_name=excluded.display_name,description=excluded.description,status='active'
  returning id into v_role;
  if v_role is null then select id into v_role from public.kedu_identity_roles where tenant_id=v_tenant and role_key='apartments_tenant'; end if;
  delete from public.kedu_identity_role_permissions where tenant_id=v_tenant and role_id=v_role;
  insert into public.kedu_identity_role_permissions(tenant_id,role_id,permission_key,granted_by_principal_id) values
    (v_tenant,v_role,'apartments.tenant.portal',v_actor),(v_tenant,v_role,'apartments.tenant.maintenance',v_actor);
end $$;

create or replace function public.kedu_identity_apartments_invite_tenant(
  p_tenant_id uuid,p_email text,p_token_hash text,p_role_id uuid,p_scope_id uuid,p_inviter_id uuid,p_expires_at timestamptz,p_reason text
) returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$
declare v_id uuid; v_role_key text;
begin
  if p_email is null or length(btrim(p_email)) not between 3 and 320 or p_token_hash !~ '^[a-f0-9]{64}$' or p_reason is null or length(btrim(p_reason)) not between 5 and 1000 or p_expires_at <= now() or p_expires_at > now()+interval '7 days' then raise exception 'Invalid invitation request' using errcode='22023'; end if;
  select role_key into v_role_key from public.kedu_identity_roles where tenant_id=p_tenant_id and id=p_role_id and role_key='apartments_tenant' and status='active';
  if v_role_key is null then raise exception 'Tenant role is unavailable' using errcode='23503'; end if;
  if not exists(select 1 from public.kedu_identity_scopes where tenant_id=p_tenant_id and id=p_scope_id and status='active' and (scope_key='kedu-apartments' or parent_scope_id is not null)) then raise exception 'Invalid Apartments scope' using errcode='23503'; end if;
  if not exists(
    select 1 from public.kedu_identity_role_assignments a join public.kedu_identity_memberships m on m.id=a.membership_id and m.tenant_id=p_tenant_id join public.kedu_identity_roles r on r.id=a.role_id and r.tenant_id=p_tenant_id join public.kedu_identity_role_permissions rp on rp.role_id=r.id and rp.tenant_id=p_tenant_id
    where a.tenant_id=p_tenant_id and a.scope_id=p_scope_id and a.status='active' and a.effective_from<=now() and (a.effective_until is null or a.effective_until>now()) and m.principal_id=p_inviter_id and m.status='active' and rp.permission_key='apartments.staff.invite'
  ) then raise exception 'Apartments invitation permission is required at this scope' using errcode='42501'; end if;
  insert into public.kedu_identity_invitations(tenant_id,invitee_email,token_hash,role_id,scope_id,invited_by_principal_id,expires_at) values(p_tenant_id,lower(btrim(p_email)),p_token_hash,p_role_id,p_scope_id,p_inviter_id,p_expires_at) returning id into v_id;
  insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,reason,source,details) values(p_tenant_id,p_inviter_id,'apartments.tenant.invited','invitation',v_id::text,p_scope_id,btrim(p_reason),'kedu-apartments-tenant-api',jsonb_build_object('invitee_email',lower(btrim(p_email))));
  return v_id;
end $$;

commit;
