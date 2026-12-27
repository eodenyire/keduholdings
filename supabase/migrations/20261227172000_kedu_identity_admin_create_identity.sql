-- Direct identity creation by a Kedu Identity administrator.
--
-- Invitations remain available, but an administrator may also create a
-- complete identity in one step: an authenticated account is created by
-- the server (Supabase Auth admin API), then this function atomically
-- creates the principal, provider link, active membership and role
-- assignment, and writes an audit event. The person later signs in with
-- the email/password (or Google) for the account the admin created and
-- completes the mandatory authenticator enrollment on first sign-in.
--
-- Callable only with the server-side Supabase secret key (service_role).
-- The calling server code must first verify the acting session
-- (verified email + MFA AAL2) and that the actor holds
-- identity.invites.create and may grant the target role at the scope.

create or replace function public.kedu_identity_admin_create_identity(
  p_tenant_id uuid,
  p_actor_principal_id uuid,
  p_auth_user_id uuid,
  p_email text,
  p_display_name text,
  p_issuer text,
  p_provider_key text,
  p_role_id uuid,
  p_scope_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_principal_id uuid;
  v_membership_id uuid;
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_name text := pg_catalog.btrim(coalesce(p_display_name, ''));
  v_reason text := pg_catalog.btrim(coalesce(p_reason, ''));
begin
  if p_tenant_id is null
    or p_actor_principal_id is null
    or p_auth_user_id is null
    or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    or pg_catalog.char_length(v_email) > 320
    or pg_catalog.char_length(v_name) not between 1 and 160
    or p_issuer is null
    or pg_catalog.char_length(pg_catalog.btrim(p_issuer)) < 12
    or p_provider_key is distinct from 'supabase_auth'
    or p_role_id is null
    or p_scope_id is null
    or pg_catalog.char_length(v_reason) not between 5 and 1000 then
    raise exception 'Direct identity creation request is invalid' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.kedu_identity_tenants
    where id = p_tenant_id and status = 'active'
  ) then
    raise exception 'Tenant is not active' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.kedu_identity_roles
    where tenant_id = p_tenant_id and id = p_role_id and status = 'active'
  ) then
    raise exception 'Role is not active for this tenant' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.kedu_identity_scopes
    where tenant_id = p_tenant_id and id = p_scope_id and status = 'active'
  ) then
    raise exception 'Scope is not active for this tenant' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.kedu_identity_principals
    where pg_catalog.lower(primary_email) = v_email
  ) or exists (
    select 1 from public.kedu_identity_provider_identities
    where issuer = pg_catalog.btrim(p_issuer) and subject = p_auth_user_id::text
  ) then
    raise exception 'An identity already exists for this email or account' using errcode = '23505';
  end if;

  insert into public.kedu_identity_principals (display_name, primary_email, email_verified_at, status)
  values (v_name, v_email, null, 'active')
  returning id into v_principal_id;

  insert into public.kedu_identity_provider_identities (principal_id, issuer, subject, provider_key, last_authenticated_at)
  values (v_principal_id, pg_catalog.btrim(p_issuer), p_auth_user_id::text, 'supabase_auth', null);

  insert into public.kedu_identity_memberships (tenant_id, principal_id, status, valid_from, invited_by_principal_id)
  values (p_tenant_id, v_principal_id, 'active', pg_catalog.now(), p_actor_principal_id)
  returning id into v_membership_id;

  insert into public.kedu_identity_role_assignments (
    tenant_id, membership_id, role_id, scope_id, status, effective_from, assigned_by_principal_id, reason
  ) values (
    p_tenant_id, v_membership_id, p_role_id, p_scope_id, 'active', pg_catalog.now(), p_actor_principal_id, v_reason
  );

  insert into public.kedu_identity_audit_events (
    tenant_id, actor_principal_id, event_key, target_type, target_id, scope_id, reason, source, details
  ) values (
    p_tenant_id,
    p_actor_principal_id,
    'identity.principal.created_by_admin',
    'principal',
    v_principal_id::text,
    p_scope_id,
    v_reason,
    'kedu-identity-admin-create',
    pg_catalog.jsonb_build_object('email', v_email, 'role_id', p_role_id)
  );

  return pg_catalog.jsonb_build_object(
    'status', 'created',
    'principal_id', v_principal_id,
    'membership_id', v_membership_id
  );
end;
$$;

revoke all on function public.kedu_identity_admin_create_identity(uuid, uuid, uuid, text, text, text, text, uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.kedu_identity_admin_create_identity(uuid, uuid, uuid, text, text, text, text, uuid, uuid, text)
  to service_role;
