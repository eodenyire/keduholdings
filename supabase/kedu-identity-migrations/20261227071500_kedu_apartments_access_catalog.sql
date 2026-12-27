-- DRAFT ONLY. Apply only to the dedicated Kedu Identity project after disposable-project testing.
-- Kedu Technologies owns Identity; Kedu Holdings is the tenant/customer; Apartments is a business-unit scope.
-- This explicitly assigns Apartments administration to the already-bootstrapped first admin.
-- It does not change Apartments Auth, application data, or legacy staff rows.

begin;

do $$
declare
  v_tenant_id uuid;
  v_root_scope_id uuid;
  v_apartments_scope_id uuid;
  v_actor_id uuid;
  v_admin_role_id uuid;
  v_membership_id uuid;
  v_role record;
  v_grant record;
  v_permissions jsonb := jsonb_build_array(
    jsonb_build_object('permission_key','apartments.staff.read','description','Read Apartments staff within authorized site scopes.','risk_level','standard'),
    jsonb_build_object('permission_key','apartments.staff.invite','description','Invite Apartments staff with a permitted role and property scope.','risk_level','sensitive'),
    jsonb_build_object('permission_key','apartments.staff.assign','description','Assign Apartments roles within authorized property scopes.','risk_level','sensitive'),
    jsonb_build_object('permission_key','apartments.staff.suspend','description','Suspend Apartments role assignments within authorized property scopes.','risk_level','sensitive'),
    jsonb_build_object('permission_key','apartments.work.read','description','Read assigned Apartments work items at authorized sites.','risk_level','standard'),
    jsonb_build_object('permission_key','apartments.work.update','description','Update assigned Apartments work items at authorized sites.','risk_level','standard'),
    jsonb_build_object('permission_key','apartments.work.assign','description','Create and assign Apartments work items within authorized property scopes.','risk_level','sensitive'),
    jsonb_build_object('permission_key','apartments.security.incidents.read','description','Read permitted security incidents at authorized sites.','risk_level','sensitive'),
    jsonb_build_object('permission_key','apartments.security.incidents.record','description','Record a security incident at an authorized site.','risk_level','sensitive'),
    jsonb_build_object('permission_key','apartments.finance.read','description','Read Apartments finance records within authorized scopes.','risk_level','sensitive'),
    jsonb_build_object('permission_key','apartments.finance.verify','description','Verify Apartments payments against Till evidence.','risk_level','privileged')
  );
begin
  select id into v_tenant_id from public.kedu_identity_tenants where slug='kedu-holdings' and status='active';
  if v_tenant_id is null then raise exception 'Active Kedu Holdings tenant is required'; end if;
  select id into v_root_scope_id from public.kedu_identity_scopes where tenant_id=v_tenant_id and scope_key='kedu-holdings' and scope_type='tenant' and status='active';
  if v_root_scope_id is null then raise exception 'Kedu Holdings root scope is required'; end if;
  select id into v_actor_id from public.kedu_identity_principals where lower(primary_email)='eodenyire@gmail.com' and status='active';
  if v_actor_id is null then raise exception 'First Identity administrator principal is required'; end if;

  insert into public.kedu_identity_scopes(tenant_id,parent_scope_id,scope_type,scope_key,display_name,status)
  values(v_tenant_id,v_root_scope_id,'business_unit','kedu-apartments','Kedu Apartments','active')
  on conflict(tenant_id,scope_key) do update set display_name=excluded.display_name,status='active'
  returning id into v_apartments_scope_id;

  insert into public.kedu_identity_scopes(tenant_id,parent_scope_id,scope_type,scope_key,display_name,status) values
    (v_tenant_id,v_apartments_scope_id,'site','kedu-apartments.chala-town','Chala Town','active'),
    (v_tenant_id,v_apartments_scope_id,'site','kedu-apartments.taveta-town','Taveta Town','active'),
    (v_tenant_id,v_apartments_scope_id,'site','kedu-apartments.half-london','Half London','active')
  on conflict(tenant_id,scope_key) do update set parent_scope_id=excluded.parent_scope_id,display_name=excluded.display_name,status='active';

  insert into public.kedu_identity_permissions(permission_key,description,risk_level)
  select x->>'permission_key',x->>'description',x->>'risk_level' from jsonb_array_elements(v_permissions) x
  on conflict(permission_key) do update set description=excluded.description,risk_level=excluded.risk_level;

  for v_role in select * from (values
    ('apartments_admin','Apartments Administrator','Manage staff and operational access across Kedu Apartments.',true),
    ('apartments_manager','Apartments Manager','Manage permitted staff and work across assigned property scopes.',true),
    ('apartments_finance','Apartments Finance','Handle finance workflows only at assigned property scopes.',true),
    ('apartments_caretaker','Caretaker','Handle assigned property maintenance and care work.',true),
    ('apartments_cleaner','Cleaner','Handle assigned cleaning and turnover work.',true),
    ('apartments_security','Security','Handle permitted visitor and incident work at assigned sites.',true)
  ) as r(role_key,display_name,description,is_system_role) loop
    insert into public.kedu_identity_roles(tenant_id,role_key,display_name,description,is_system_role,status,created_by_principal_id)
    values(v_tenant_id,v_role.role_key,v_role.display_name,v_role.description,v_role.is_system_role,'active',v_actor_id)
    on conflict(tenant_id,role_key) do update set display_name=excluded.display_name,description=excluded.description,status='active'
    returning id into v_admin_role_id;
  end loop;

  -- Replace only the permission catalog grants for these six application-owned roles.
  delete from public.kedu_identity_role_permissions rp
  using public.kedu_identity_roles r
  where rp.tenant_id=v_tenant_id and rp.role_id=r.id and r.tenant_id=v_tenant_id
    and r.role_key in ('apartments_admin','apartments_manager','apartments_finance','apartments_caretaker','apartments_cleaner','apartments_security');

  for v_grant in select * from (values
    ('apartments_admin','apartments.staff.read'),('apartments_admin','apartments.staff.invite'),('apartments_admin','apartments.staff.assign'),('apartments_admin','apartments.staff.suspend'),('apartments_admin','apartments.work.read'),('apartments_admin','apartments.work.update'),('apartments_admin','apartments.work.assign'),('apartments_admin','apartments.security.incidents.read'),('apartments_admin','apartments.security.incidents.record'),('apartments_admin','apartments.finance.read'),('apartments_admin','apartments.finance.verify'),
    ('apartments_manager','apartments.staff.read'),('apartments_manager','apartments.staff.invite'),('apartments_manager','apartments.staff.assign'),('apartments_manager','apartments.work.read'),('apartments_manager','apartments.work.update'),('apartments_manager','apartments.work.assign'),('apartments_manager','apartments.security.incidents.read'),('apartments_manager','apartments.security.incidents.record'),
    ('apartments_finance','apartments.work.read'),('apartments_finance','apartments.finance.read'),('apartments_finance','apartments.finance.verify'),
    ('apartments_caretaker','apartments.work.read'),('apartments_caretaker','apartments.work.update'),
    ('apartments_cleaner','apartments.work.read'),('apartments_cleaner','apartments.work.update'),
    ('apartments_security','apartments.work.read'),('apartments_security','apartments.work.update'),('apartments_security','apartments.security.incidents.read'),('apartments_security','apartments.security.incidents.record')
  ) as g(role_key,permission_key) loop
    insert into public.kedu_identity_role_permissions(tenant_id,role_id,permission_key,granted_by_principal_id)
    select v_tenant_id,r.id,v_grant.permission_key,v_actor_id from public.kedu_identity_roles r
    where r.tenant_id=v_tenant_id and r.role_key=v_grant.role_key;
  end loop;

  select id into v_membership_id from public.kedu_identity_memberships where tenant_id=v_tenant_id and principal_id=v_actor_id and status='active';
  if v_membership_id is null then raise exception 'Active Kedu Holdings membership for first admin is required'; end if;
  select id into v_admin_role_id from public.kedu_identity_roles where tenant_id=v_tenant_id and role_key='apartments_admin';
  if not exists(select 1 from public.kedu_identity_role_assignments where tenant_id=v_tenant_id and membership_id=v_membership_id and role_id=v_admin_role_id and scope_id=v_apartments_scope_id and status='active') then
    insert into public.kedu_identity_role_assignments(tenant_id,membership_id,role_id,scope_id,status,effective_from,assigned_by_principal_id,reason)
    values(v_tenant_id,v_membership_id,v_admin_role_id,v_apartments_scope_id,'active',now(),v_actor_id,'Explicit initial Kedu Apartments Administrator assignment');
    insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,reason,source,details)
    values(v_tenant_id,v_actor_id,'apartments.access.initialized','role_assignment',v_membership_id::text,v_apartments_scope_id,'Explicit initial Kedu Apartments Administrator assignment','kedu-apartments-access-catalog',jsonb_build_object('role_key','apartments_admin'));
  end if;
end;
$$;

commit;
