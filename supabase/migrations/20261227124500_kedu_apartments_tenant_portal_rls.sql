begin;

-- Tenant and staff records are accessed through server-side APIs only.
-- The authenticated browser session belongs to Kedu Identity Pilot, while these
-- tables belong to Kedu Holdings, so auth.uid() cannot be used as a tenant
-- principal key until an explicit, audited cross-project identity bridge exists.

alter table public.kedu_apartments_tenant_profiles enable row level security;
alter table public.kedu_apartments_leases enable row level security;
alter table public.kedu_apartments_notices enable row level security;
alter table public.kedu_apartments_maintenance_requests enable row level security;

-- service_role bypasses RLS and is the only database role used by the protected
-- Next.js server APIs. These policies make accidental browser access fail closed.
create policy kedu_apartments_tenant_profiles_no_direct_client_access
  on public.kedu_apartments_tenant_profiles for all to anon, authenticated
  using (false) with check (false);
create policy kedu_apartments_leases_no_direct_client_access
  on public.kedu_apartments_leases for all to anon, authenticated
  using (false) with check (false);
create policy kedu_apartments_notices_no_direct_client_access
  on public.kedu_apartments_notices for all to anon, authenticated
  using (false) with check (false);
create policy kedu_apartments_maintenance_no_direct_client_access
  on public.kedu_apartments_maintenance_requests for all to anon, authenticated
  using (false) with check (false);

-- FUTURE POLICY TEMPLATE — DO NOT ENABLE until a same-database identity bridge
-- exists and is tested. The bridge must expose a trusted, server-maintained
-- Holdings-side mapping from auth.uid() to identity principal ID; never compare
-- tenant_principal_id to auth.uid() across the two Supabase projects.
--
-- create or replace function public.kedu_apartments_current_principal_id()
-- returns uuid language sql stable security definer set search_path = pg_catalog, public
-- as $$ select identity_principal_id from public.kedu_apartments_auth_principal_map
--      where auth_user_id = auth.uid() and is_active $$;
-- revoke all on function public.kedu_apartments_current_principal_id() from public;
-- grant execute on function public.kedu_apartments_current_principal_id() to authenticated;
--
-- drop policy kedu_apartments_tenant_profiles_no_direct_client_access
--   on public.kedu_apartments_tenant_profiles;
-- create policy kedu_apartments_tenant_profile_self_read
--   on public.kedu_apartments_tenant_profiles for select to authenticated
--   using (identity_principal_id = public.kedu_apartments_current_principal_id());
--
-- drop policy kedu_apartments_leases_no_direct_client_access
--   on public.kedu_apartments_leases;
-- create policy kedu_apartments_lease_self_read
--   on public.kedu_apartments_leases for select to authenticated
--   using (tenant_principal_id = public.kedu_apartments_current_principal_id() and status = 'active');
--
-- drop policy kedu_apartments_notices_no_direct_client_access
--   on public.kedu_apartments_notices;
-- create policy kedu_apartments_notice_tenant_read
--   on public.kedu_apartments_notices for select to authenticated
--   using (
--     (property_id is null or exists (
--       select 1 from public.kedu_apartments_leases l
--       where l.tenant_principal_id = public.kedu_apartments_current_principal_id()
--         and l.property_id = kedu_apartments_notices.property_id and l.status = 'active'
--     )) and (expires_at is null or expires_at > now())
--   );
--
-- drop policy kedu_apartments_maintenance_no_direct_client_access
--   on public.kedu_apartments_maintenance_requests;
-- create policy kedu_apartments_maintenance_self_read
--   on public.kedu_apartments_maintenance_requests for select to authenticated
--   using (tenant_principal_id = public.kedu_apartments_current_principal_id());
-- create policy kedu_apartments_maintenance_self_insert
--   on public.kedu_apartments_maintenance_requests for insert to authenticated
--   with check (tenant_principal_id = public.kedu_apartments_current_principal_id());

commit;
