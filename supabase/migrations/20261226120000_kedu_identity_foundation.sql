-- Kedu Identity foundation schema.
-- Provider-neutral identity records: this migration does not create credentials,
-- passwords, sessions, access tokens, refresh tokens, or signing keys.
-- Apply only to the approved Kedu OS Identity database after provider review.

create table if not exists public.kedu_identity_tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  tenant_kind text not null check (tenant_kind in ('internal', 'external')),
  status text not null default 'provisioning' check (status in ('provisioning', 'active', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_identity_tenant_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint kedu_identity_tenant_name_length check (char_length(btrim(display_name)) between 2 and 160),
  unique (id)
);

create table if not exists public.kedu_identity_principals (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  primary_email text,
  email_verified_at timestamptz,
  status text not null default 'invited' check (status in ('invited', 'active', 'suspended', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_identity_principal_name_length check (char_length(btrim(display_name)) between 1 and 160),
  constraint kedu_identity_principal_email_length check (primary_email is null or char_length(primary_email) <= 320)
);

create table if not exists public.kedu_identity_provider_identities (
  id uuid primary key default gen_random_uuid(),
  principal_id uuid not null references public.kedu_identity_principals(id) on delete restrict,
  issuer text not null,
  subject text not null,
  provider_key text not null,
  linked_at timestamptz not null default now(),
  last_authenticated_at timestamptz,
  created_at timestamptz not null default now(),
  constraint kedu_identity_provider_issuer_length check (char_length(issuer) between 1 and 2048),
  constraint kedu_identity_provider_subject_length check (char_length(subject) between 1 and 512),
  constraint kedu_identity_provider_key_format check (provider_key ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  unique (issuer, subject),
  unique (principal_id, issuer, subject)
);

create table if not exists public.kedu_identity_scopes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.kedu_identity_tenants(id) on delete restrict,
  parent_scope_id uuid,
  scope_type text not null check (scope_type in ('tenant', 'legal_entity', 'business_unit', 'site', 'department', 'team')),
  scope_key text not null,
  display_name text not null,
  status text not null default 'active' check (status in ('active', 'suspended', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_identity_scope_key_format check (scope_key ~ '^[a-z0-9]+([._-][a-z0-9]+)*$'),
  constraint kedu_identity_scope_name_length check (char_length(btrim(display_name)) between 1 and 160),
  constraint kedu_identity_scope_not_self_parent check (parent_scope_id is null or parent_scope_id <> id),
  unique (tenant_id, id),
  unique (tenant_id, scope_key),
  foreign key (tenant_id, parent_scope_id)
    references public.kedu_identity_scopes(tenant_id, id) on delete restrict
);

create index if not exists kedu_identity_scopes_parent_idx
  on public.kedu_identity_scopes(tenant_id, parent_scope_id);

create table if not exists public.kedu_identity_memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.kedu_identity_tenants(id) on delete restrict,
  principal_id uuid not null references public.kedu_identity_principals(id) on delete restrict,
  status text not null default 'invited' check (status in ('invited', 'active', 'suspended', 'ended')),
  valid_from timestamptz,
  valid_until timestamptz,
  invited_by_principal_id uuid references public.kedu_identity_principals(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_identity_membership_validity check (valid_until is null or valid_from is null or valid_until > valid_from),
  unique (tenant_id, id),
  unique (tenant_id, principal_id)
);

create index if not exists kedu_identity_memberships_principal_idx
  on public.kedu_identity_memberships(principal_id, status);

create table if not exists public.kedu_identity_permissions (
  permission_key text primary key,
  description text not null,
  risk_level text not null default 'standard' check (risk_level in ('standard', 'sensitive', 'privileged')),
  created_at timestamptz not null default now(),
  constraint kedu_identity_permission_key_format check (permission_key ~ '^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){1,5}$'),
  constraint kedu_identity_permission_description_length check (char_length(btrim(description)) between 5 and 500)
);

create table if not exists public.kedu_identity_roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.kedu_identity_tenants(id) on delete restrict,
  role_key text not null,
  display_name text not null,
  description text not null default '',
  is_system_role boolean not null default false,
  status text not null default 'active' check (status in ('active', 'disabled')),
  created_by_principal_id uuid references public.kedu_identity_principals(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kedu_identity_role_key_format check (role_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  constraint kedu_identity_role_name_length check (char_length(btrim(display_name)) between 2 and 120),
  constraint kedu_identity_role_description_length check (char_length(description) <= 1000),
  unique (tenant_id, id),
  unique (tenant_id, role_key)
);

create table if not exists public.kedu_identity_role_permissions (
  tenant_id uuid not null,
  role_id uuid not null,
  permission_key text not null references public.kedu_identity_permissions(permission_key) on delete restrict,
  granted_by_principal_id uuid references public.kedu_identity_principals(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (tenant_id, role_id, permission_key),
  foreign key (tenant_id, role_id)
    references public.kedu_identity_roles(tenant_id, id) on delete restrict
);

create table if not exists public.kedu_identity_role_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  membership_id uuid not null,
  role_id uuid not null,
  scope_id uuid not null,
  status text not null default 'active' check (status in ('active', 'suspended', 'ended')),
  effective_from timestamptz not null default now(),
  effective_until timestamptz,
  assigned_by_principal_id uuid references public.kedu_identity_principals(id) on delete restrict,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint kedu_identity_assignment_validity check (effective_until is null or effective_until > effective_from),
  constraint kedu_identity_assignment_reason_length check (char_length(btrim(reason)) between 5 and 1000),
  foreign key (tenant_id, membership_id)
    references public.kedu_identity_memberships(tenant_id, id) on delete restrict,
  foreign key (tenant_id, role_id)
    references public.kedu_identity_roles(tenant_id, id) on delete restrict,
  foreign key (tenant_id, scope_id)
    references public.kedu_identity_scopes(tenant_id, id) on delete restrict,
  unique (tenant_id, membership_id, role_id, scope_id, effective_from)
);

create index if not exists kedu_identity_assignments_member_scope_idx
  on public.kedu_identity_role_assignments(tenant_id, membership_id, status, scope_id);

create table if not exists public.kedu_identity_invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  invitee_email text not null,
  token_hash text not null unique,
  membership_id uuid,
  role_id uuid,
  scope_id uuid,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by_principal_id uuid not null references public.kedu_identity_principals(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint kedu_identity_invite_email_length check (char_length(invitee_email) between 3 and 320),
  constraint kedu_identity_invite_token_hash_format check (token_hash ~ '^[a-f0-9]{64}$'),
  constraint kedu_identity_invite_state check (
    (status = 'pending' and accepted_at is null and revoked_at is null)
    or (status = 'accepted' and accepted_at is not null and revoked_at is null)
    or (status = 'revoked' and revoked_at is not null and accepted_at is null)
    or (status = 'expired' and accepted_at is null and revoked_at is null)
  ),
  foreign key (tenant_id, membership_id)
    references public.kedu_identity_memberships(tenant_id, id) on delete restrict,
  foreign key (tenant_id, role_id)
    references public.kedu_identity_roles(tenant_id, id) on delete restrict,
  foreign key (tenant_id, scope_id)
    references public.kedu_identity_scopes(tenant_id, id) on delete restrict
);

create unique index if not exists kedu_identity_one_pending_invite_email_idx
  on public.kedu_identity_invitations(tenant_id, lower(invitee_email))
  where status = 'pending';

create index if not exists kedu_identity_invitations_tenant_status_idx
  on public.kedu_identity_invitations(tenant_id, status, expires_at desc);

create table if not exists public.kedu_identity_audit_events (
  id bigint generated always as identity primary key,
  tenant_id uuid references public.kedu_identity_tenants(id) on delete restrict,
  actor_principal_id uuid references public.kedu_identity_principals(id) on delete restrict,
  event_key text not null,
  target_type text not null,
  target_id text,
  scope_id uuid,
  reason text,
  correlation_id text,
  source text not null default 'kedu-identity',
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default clock_timestamp(),
  constraint kedu_identity_audit_event_key_format check (event_key ~ '^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){1,6}$'),
  constraint kedu_identity_audit_target_type_length check (char_length(btrim(target_type)) between 1 and 120),
  constraint kedu_identity_audit_target_id_length check (target_id is null or char_length(target_id) <= 256),
  constraint kedu_identity_audit_source_length check (char_length(btrim(source)) between 1 and 120),
  constraint kedu_identity_audit_correlation_length check (correlation_id is null or char_length(correlation_id) <= 128),
  constraint kedu_identity_audit_details_object check (jsonb_typeof(details) = 'object'),
  constraint kedu_identity_audit_scope_requires_tenant check (scope_id is null or tenant_id is not null),
  foreign key (tenant_id, scope_id)
    references public.kedu_identity_scopes(tenant_id, id) on delete restrict
);

create index if not exists kedu_identity_audit_tenant_time_idx
  on public.kedu_identity_audit_events(tenant_id, occurred_at desc);

create index if not exists kedu_identity_audit_actor_time_idx
  on public.kedu_identity_audit_events(actor_principal_id, occurred_at desc);

create or replace function public.kedu_identity_prevent_audit_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'Kedu Identity audit events are append-only' using errcode = '55000';
end;
$$;

drop trigger if exists kedu_identity_audit_no_update_delete on public.kedu_identity_audit_events;
create trigger kedu_identity_audit_no_update_delete
before update or delete on public.kedu_identity_audit_events
for each row execute function public.kedu_identity_prevent_audit_mutation();

comment on table public.kedu_identity_tenants is 'Kedu Identity organization boundary; external tenant activation requires a separate release gate.';
comment on table public.kedu_identity_principals is 'Kedu person directory; authentication credentials remain with the selected identity provider.';
comment on table public.kedu_identity_provider_identities is 'Provider subject mapping keyed by issuer and subject, never by email alone.';
comment on table public.kedu_identity_scopes is 'Tenant-owned organizational hierarchy used for access scoping.';
comment on table public.kedu_identity_role_assignments is 'Effective-dated role grants scoped to one tenant hierarchy node.';
comment on table public.kedu_identity_invitations is 'Invitation metadata stores only a one-way token hash, never a raw bearer token.';
comment on table public.kedu_identity_audit_events is 'Append-only Identity audit events; details must exclude credentials and unnecessary personal data.';

alter table public.kedu_identity_tenants enable row level security;
alter table public.kedu_identity_principals enable row level security;
alter table public.kedu_identity_provider_identities enable row level security;
alter table public.kedu_identity_scopes enable row level security;
alter table public.kedu_identity_memberships enable row level security;
alter table public.kedu_identity_permissions enable row level security;
alter table public.kedu_identity_roles enable row level security;
alter table public.kedu_identity_role_permissions enable row level security;
alter table public.kedu_identity_role_assignments enable row level security;
alter table public.kedu_identity_invitations enable row level security;
alter table public.kedu_identity_audit_events enable row level security;

-- No anon/authenticated policies are defined. Browser roles have no table access.
revoke all on public.kedu_identity_tenants,
  public.kedu_identity_principals,
  public.kedu_identity_provider_identities,
  public.kedu_identity_scopes,
  public.kedu_identity_memberships,
  public.kedu_identity_permissions,
  public.kedu_identity_roles,
  public.kedu_identity_role_permissions,
  public.kedu_identity_role_assignments,
  public.kedu_identity_invitations,
  public.kedu_identity_audit_events
from public, anon, authenticated;

grant select, insert, update, delete on public.kedu_identity_tenants,
  public.kedu_identity_principals,
  public.kedu_identity_provider_identities,
  public.kedu_identity_scopes,
  public.kedu_identity_memberships,
  public.kedu_identity_permissions,
  public.kedu_identity_roles,
  public.kedu_identity_role_permissions,
  public.kedu_identity_role_assignments,
  public.kedu_identity_invitations
 to service_role;

grant select, insert on public.kedu_identity_audit_events to service_role;
grant usage, select on sequence public.kedu_identity_audit_events_id_seq to service_role;
grant execute on function public.kedu_identity_prevent_audit_mutation() to service_role;
