-- Supabase may apply default service_role privileges to new public tables.
-- Keep the one-time state readable by the server, but require all writes to use
-- the SECURITY DEFINER atomic bootstrap function.
revoke all on table public.kedu_identity_bootstrap_state from service_role;
grant select on table public.kedu_identity_bootstrap_state to service_role;

-- Cover all remaining FK references reported by the pilot database advisor.
create index if not exists kedu_identity_bootstrap_state_tenant_idx
  on public.kedu_identity_bootstrap_state(tenant_id);
create index if not exists kedu_identity_bootstrap_state_root_scope_idx
  on public.kedu_identity_bootstrap_state(tenant_id, root_scope_id);
create index if not exists kedu_identity_bootstrap_state_principal_idx
  on public.kedu_identity_bootstrap_state(principal_id);
create index if not exists kedu_identity_bootstrap_state_membership_idx
  on public.kedu_identity_bootstrap_state(tenant_id, membership_id);
create index if not exists kedu_identity_bootstrap_state_role_idx
  on public.kedu_identity_bootstrap_state(tenant_id, role_id);
create index if not exists kedu_identity_assignments_scope_idx
  on public.kedu_identity_role_assignments(tenant_id, scope_id);
