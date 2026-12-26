-- One-time first administrator bootstrap for the Kedu Identity pilot.
-- Apply only to the dedicated pilot project after Google OAuth is configured.
-- The function is callable only with the server-side Supabase secret key.

create table if not exists public.kedu_identity_bootstrap_state (
  bootstrap_key text primary key check (bootstrap_key = 'first_admin'),
  tenant_id uuid not null references public.kedu_identity_tenants(id) on delete restrict,
  root_scope_id uuid not null,
  principal_id uuid not null references public.kedu_identity_principals(id) on delete restrict,
  membership_id uuid not null,
  role_id uuid not null,
  completed_at timestamptz not null default now(),
  constraint kedu_identity_bootstrap_state_only_one check (bootstrap_key = 'first_admin'),
  foreign key (tenant_id, root_scope_id) references public.kedu_identity_scopes(tenant_id, id) on delete restrict,
  foreign key (tenant_id, membership_id) references public.kedu_identity_memberships(tenant_id, id) on delete restrict,
  foreign key (tenant_id, role_id) references public.kedu_identity_roles(tenant_id, id) on delete restrict
);

alter table public.kedu_identity_bootstrap_state enable row level security;
revoke all on table public.kedu_identity_bootstrap_state from public, anon, authenticated;
grant select on table public.kedu_identity_bootstrap_state to service_role;

create or replace function public.kedu_identity_bootstrap_first_admin(
  p_auth_user_id uuid,
  p_email text,
  p_display_name text,
  p_issuer text,
  p_provider_key text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_tenant_id uuid;
  v_root_scope_id uuid;
  v_principal_id uuid;
  v_membership_id uuid;
  v_role_id uuid;
  v_permission record;
  v_reason constant text := 'One-time verified bootstrap for the first Kedu Identity administrator';
begin
  if p_auth_user_id is null
    or pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, ''))) <> 'eodenyire@gmail.com'
    or p_provider_key is distinct from 'google'
    or p_issuer is null
    or pg_catalog.char_length(pg_catalog.btrim(p_issuer)) < 12
    or pg_catalog.char_length(pg_catalog.btrim(coalesce(p_display_name, ''))) not between 1 and 160 then
    raise exception 'First administrator bootstrap is not eligible' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('kedu-identity:first-admin-bootstrap', 0)
  );

  if exists (
    select 1 from public.kedu_identity_bootstrap_state
    where bootstrap_key = 'first_admin'
  ) then
    raise exception 'First administrator bootstrap has already completed' using errcode = '23505';
  end if;

  if exists (select 1 from public.kedu_identity_tenants where slug = 'kedu-holdings')
    or exists (
      select 1 from public.kedu_identity_provider_identities
      where issuer = p_issuer and subject = p_auth_user_id::text
    )
    or exists (
      select 1 from public.kedu_identity_principals
      where pg_catalog.lower(primary_email) = 'eodenyire@gmail.com'
    ) then
    raise exception 'Existing Identity records prevent first administrator bootstrap' using errcode = '23505';
  end if;

  insert into public.kedu_identity_tenants (slug, display_name, tenant_kind, status)
  values ('kedu-holdings', 'Kedu Holdings', 'internal', 'active')
  returning id into v_tenant_id;

  insert into public.kedu_identity_scopes (tenant_id, parent_scope_id, scope_type, scope_key, display_name, status)
  values (v_tenant_id, null, 'tenant', 'kedu-holdings', 'Kedu Holdings', 'active')
  returning id into v_root_scope_id;

  insert into public.kedu_identity_principals (display_name, primary_email, email_verified_at, status)
  values (pg_catalog.btrim(p_display_name), 'eodenyire@gmail.com', pg_catalog.now(), 'active')
  returning id into v_principal_id;

  insert into public.kedu_identity_provider_identities (principal_id, issuer, subject, provider_key, last_authenticated_at)
  values (v_principal_id, pg_catalog.btrim(p_issuer), p_auth_user_id::text, 'google', pg_catalog.now());

  insert into public.kedu_identity_memberships (tenant_id, principal_id, status, valid_from)
  values (v_tenant_id, v_principal_id, 'active', pg_catalog.now())
  returning id into v_membership_id;

  insert into public.kedu_identity_roles (tenant_id, role_key, display_name, description, is_system_role, status, created_by_principal_id)
  values (
    v_tenant_id,
    'identity_administrator',
    'Kedu Identity Administrator',
    'Scoped administrator for Kedu Identity only; this role grants no permissions in business applications.',
    true,
    'active',
    v_principal_id
  )
  returning id into v_role_id;

  insert into public.kedu_identity_permissions (permission_key, description, risk_level) values
    ('identity.members.read', 'Read Identity members within the assigned scope.', 'standard'),
    ('identity.members.manage', 'Manage Identity memberships within the assigned scope.', 'sensitive'),
    ('identity.roles.read', 'Read Identity role definitions and assignments.', 'standard'),
    ('identity.roles.manage', 'Manage Identity role definitions within the tenant.', 'privileged'),
    ('identity.roles.assign', 'Assign Identity roles within the assigned scope.', 'privileged'),
    ('identity.scopes.read', 'Read Identity organizational scope nodes.', 'standard'),
    ('identity.scopes.manage', 'Manage Identity organizational scope nodes.', 'privileged'),
    ('identity.invites.create', 'Create Identity invitations within the assigned scope.', 'sensitive'),
    ('identity.invites.revoke', 'Revoke Identity invitations within the assigned scope.', 'sensitive'),
    ('identity.audit.read', 'Read Identity audit events within the assigned scope.', 'sensitive'),
    ('identity.settings.read', 'Read Kedu Identity service settings.', 'sensitive'),
    ('identity.settings.manage', 'Manage Kedu Identity service settings.', 'privileged')
  on conflict (permission_key) do nothing;

  for v_permission in
    select permission_key from public.kedu_identity_permissions
    where permission_key in (
      'identity.members.read', 'identity.members.manage',
      'identity.roles.read', 'identity.roles.manage', 'identity.roles.assign',
      'identity.scopes.read', 'identity.scopes.manage',
      'identity.invites.create', 'identity.invites.revoke', 'identity.audit.read',
      'identity.settings.read', 'identity.settings.manage'
    )
  loop
    insert into public.kedu_identity_role_permissions (tenant_id, role_id, permission_key, granted_by_principal_id)
    values (v_tenant_id, v_role_id, v_permission.permission_key, v_principal_id);
  end loop;

  insert into public.kedu_identity_role_assignments (
    tenant_id, membership_id, role_id, scope_id, status, effective_from, assigned_by_principal_id, reason
  ) values (
    v_tenant_id, v_membership_id, v_role_id, v_root_scope_id, 'active', pg_catalog.now(), v_principal_id, v_reason
  );

  insert into public.kedu_identity_audit_events (
    tenant_id, actor_principal_id, event_key, target_type, target_id, scope_id, reason, source, details
  ) values (
    v_tenant_id,
    v_principal_id,
    'identity.bootstrap.completed',
    'principal',
    v_principal_id::text,
    v_root_scope_id,
    v_reason,
    'kedu-identity-bootstrap',
    pg_catalog.jsonb_build_object('provider', 'google', 'role', 'identity_administrator')
  );

  insert into public.kedu_identity_bootstrap_state (
    bootstrap_key, tenant_id, root_scope_id, principal_id, membership_id, role_id
  ) values ('first_admin', v_tenant_id, v_root_scope_id, v_principal_id, v_membership_id, v_role_id);

  return pg_catalog.jsonb_build_object('status', 'created');
end;
$$;

revoke all on function public.kedu_identity_bootstrap_first_admin(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.kedu_identity_bootstrap_first_admin(uuid, text, text, text, text)
  to service_role;

-- Complete the FK index coverage identified by the pilot security advisor.
create index if not exists kedu_identity_provider_principal_idx
  on public.kedu_identity_provider_identities(principal_id);
create index if not exists kedu_identity_memberships_invited_by_idx
  on public.kedu_identity_memberships(invited_by_principal_id) where invited_by_principal_id is not null;
create index if not exists kedu_identity_roles_created_by_idx
  on public.kedu_identity_roles(created_by_principal_id) where created_by_principal_id is not null;
create index if not exists kedu_identity_role_permissions_permission_idx
  on public.kedu_identity_role_permissions(permission_key);
create index if not exists kedu_identity_role_permissions_granted_by_idx
  on public.kedu_identity_role_permissions(granted_by_principal_id) where granted_by_principal_id is not null;
create index if not exists kedu_identity_assignments_role_scope_idx
  on public.kedu_identity_role_assignments(tenant_id, role_id, scope_id);
create index if not exists kedu_identity_assignments_assigned_by_idx
  on public.kedu_identity_role_assignments(assigned_by_principal_id) where assigned_by_principal_id is not null;
create index if not exists kedu_identity_invitations_membership_idx
  on public.kedu_identity_invitations(tenant_id, membership_id) where membership_id is not null;
create index if not exists kedu_identity_invitations_role_idx
  on public.kedu_identity_invitations(tenant_id, role_id) where role_id is not null;
create index if not exists kedu_identity_invitations_scope_idx
  on public.kedu_identity_invitations(tenant_id, scope_id) where scope_id is not null;
create index if not exists kedu_identity_invitations_invited_by_idx
  on public.kedu_identity_invitations(invited_by_principal_id);
create index if not exists kedu_identity_audit_scope_idx
  on public.kedu_identity_audit_events(tenant_id, scope_id);
