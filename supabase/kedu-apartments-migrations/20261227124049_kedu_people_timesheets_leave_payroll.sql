-- Applied to the Kedu Holdings shared Supabase project (Kedu People domain).
-- Supabase migration history version: 20261227124049.
-- Never apply this Holdings migration to the dedicated Kedu Identity project.
--
-- Kedu Identity and Kedu Holdings are separate Supabase projects. The Identity
-- tenant, principal, and scope UUIDs below are external identifiers and cannot
-- have PostgreSQL foreign keys to the Identity project. The server must verify
-- each external reference and current permission against Identity on every
-- protected operation. Never authorize from a browser-supplied UUID.
--
-- This draft does not encode statutory payroll or leave rules, bank details,
-- salary calculations, or disbursement integrations. Amounts use integer minor
-- units and an explicit currency code. Store payslip files in a private bucket.

begin;

create table if not exists public.kedu_people_staff_profiles (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  identity_principal_id uuid not null,
  employee_code text not null,
  employment_status text not null default 'active'
    check (employment_status in ('invited', 'active', 'on_leave', 'suspended', 'ended')),
  hired_on date,
  ended_on date,
  created_by_identity_principal_id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_staff_code_format
    check (employee_code ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$'),
  constraint kedu_people_staff_dates
    check (ended_on is null or hired_on is null or ended_on >= hired_on),
  constraint kedu_people_staff_tenant_id_unique unique (identity_tenant_id, id),
  constraint kedu_people_staff_identity_unique unique (identity_tenant_id, identity_principal_id),
  constraint kedu_people_staff_code_unique unique (identity_tenant_id, employee_code)
);

create table if not exists public.kedu_people_timesheets (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  staff_profile_id uuid not null,
  period_start date not null,
  period_end date not null,
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'approved', 'rejected', 'locked')),
  submitted_at timestamptz,
  submitted_by_identity_principal_id uuid,
  reviewed_at timestamptz,
  reviewed_by_identity_principal_id uuid,
  review_note text check (review_note is null or char_length(review_note) <= 2000),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_timesheet_period check (period_end >= period_start),
  constraint kedu_people_timesheet_submission_state check (
    (status = 'draft' and submitted_at is null and submitted_by_identity_principal_id is null)
    or (status <> 'draft' and submitted_at is not null and submitted_by_identity_principal_id is not null)
  ),
  constraint kedu_people_timesheet_review_state check (
    (status in ('approved', 'rejected', 'locked') and reviewed_at is not null and reviewed_by_identity_principal_id is not null)
    or (status in ('draft', 'submitted') and reviewed_at is null and reviewed_by_identity_principal_id is null)
  ),
  constraint kedu_people_timesheet_reviewer_not_submitter check (
    reviewed_by_identity_principal_id is null
    or submitted_by_identity_principal_id is null
    or reviewed_by_identity_principal_id <> submitted_by_identity_principal_id
  ),
  constraint kedu_people_timesheet_tenant_id_unique unique (identity_tenant_id, id),
  constraint kedu_people_timesheet_once_per_period unique (identity_tenant_id, staff_profile_id, period_start, period_end),
  constraint kedu_people_timesheet_staff_fk foreign key (identity_tenant_id, staff_profile_id)
    references public.kedu_people_staff_profiles(identity_tenant_id, id) on delete restrict
);

create table if not exists public.kedu_people_timesheet_entries (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  timesheet_id uuid not null,
  work_date date not null,
  identity_scope_id uuid not null,
  clock_in_at timestamptz not null,
  clock_out_at timestamptz not null,
  unpaid_break_minutes integer not null default 0 check (unpaid_break_minutes between 0 and 1440),
  worked_minutes integer not null check (worked_minutes between 1 and 1440),
  work_summary text check (work_summary is null or char_length(work_summary) <= 1000),
  created_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_timesheet_entry_clock_order check (clock_out_at > clock_in_at),
  constraint kedu_people_timesheet_entry_break_within_shift check (
    unpaid_break_minutes <= floor(extract(epoch from (clock_out_at - clock_in_at)) / 60)::integer
  ),
  constraint kedu_people_timesheet_entry_duration_check check (
    worked_minutes <= floor(extract(epoch from (clock_out_at - clock_in_at)) / 60)::integer - unpaid_break_minutes
  ),
  constraint kedu_people_timesheet_entry_timesheet_fk foreign key (identity_tenant_id, timesheet_id)
    references public.kedu_people_timesheets(identity_tenant_id, id) on delete restrict
);

create table if not exists public.kedu_people_leave_requests (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  staff_profile_id uuid not null,
  requester_identity_principal_id uuid not null,
  leave_type text not null
    check (leave_type in ('annual', 'sick', 'unpaid', 'parental', 'compassionate', 'other')),
  starts_on date not null,
  ends_on date not null,
  requested_days numeric(6,2) not null check (requested_days > 0 and requested_days <= 366),
  reason text check (reason is null or char_length(reason) <= 1000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  requested_at timestamptz not null default clock_timestamp(),
  reviewed_at timestamptz,
  reviewed_by_identity_principal_id uuid,
  decision_note text check (decision_note is null or char_length(decision_note) <= 2000),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_leave_dates check (ends_on >= starts_on),
  constraint kedu_people_leave_review_state check (
    (status in ('approved', 'rejected') and reviewed_at is not null and reviewed_by_identity_principal_id is not null)
    or (status in ('pending', 'cancelled') and reviewed_at is null and reviewed_by_identity_principal_id is null)
  ),
  constraint kedu_people_leave_no_self_review check (
    reviewed_by_identity_principal_id is null
    or reviewed_by_identity_principal_id <> requester_identity_principal_id
  ),
  constraint kedu_people_leave_staff_fk foreign key (identity_tenant_id, staff_profile_id)
    references public.kedu_people_staff_profiles(identity_tenant_id, id) on delete restrict
);

create table if not exists public.kedu_people_salary_advance_requests (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  staff_profile_id uuid not null,
  requester_identity_principal_id uuid not null,
  requested_amount_minor bigint not null check (requested_amount_minor > 0),
  currency_code text not null default 'KES' check (currency_code ~ '^[A-Z]{3}$'),
  reason text not null check (char_length(btrim(reason)) between 5 and 1000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  requested_at timestamptz not null default clock_timestamp(),
  reviewed_at timestamptz,
  reviewed_by_identity_principal_id uuid,
  approved_amount_minor bigint,
  decision_note text check (decision_note is null or char_length(decision_note) <= 2000),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_advance_approved_amount check (
    approved_amount_minor is null
    or (approved_amount_minor > 0 and approved_amount_minor <= requested_amount_minor)
  ),
  constraint kedu_people_advance_review_state check (
    (status in ('approved', 'rejected') and reviewed_at is not null and reviewed_by_identity_principal_id is not null)
    or (status in ('pending', 'cancelled') and reviewed_at is null and reviewed_by_identity_principal_id is null)
  ),
  constraint kedu_people_advance_no_self_review check (
    reviewed_by_identity_principal_id is null
    or reviewed_by_identity_principal_id <> requester_identity_principal_id
  ),
  constraint kedu_people_advance_approval_amount_state check (
    (status = 'approved' and approved_amount_minor is not null)
    or (status <> 'approved' and approved_amount_minor is null)
  ),
  constraint kedu_people_advance_staff_fk foreign key (identity_tenant_id, staff_profile_id)
    references public.kedu_people_staff_profiles(identity_tenant_id, id) on delete restrict
);

create table if not exists public.kedu_people_payroll_runs (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  period_start date not null,
  period_end date not null,
  currency_code text not null default 'KES' check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'draft'
    check (status in ('draft', 'calculated', 'approved', 'paid', 'void')),
  prepared_by_identity_principal_id uuid not null,
  prepared_at timestamptz not null default clock_timestamp(),
  approved_by_identity_principal_id uuid,
  approved_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_payroll_period check (period_end >= period_start),
  constraint kedu_people_payroll_approval_separation check (
    approved_by_identity_principal_id is null
    or approved_by_identity_principal_id <> prepared_by_identity_principal_id
  ),
  constraint kedu_people_payroll_approval_state check (
    (status in ('approved', 'paid') and approved_by_identity_principal_id is not null and approved_at is not null)
    or (status in ('draft', 'calculated', 'void') and approved_by_identity_principal_id is null and approved_at is null)
  ),
  constraint kedu_people_payroll_paid_state check (
    (status = 'paid' and paid_at is not null)
    or (status <> 'paid' and paid_at is null)
  ),
  constraint kedu_people_payroll_tenant_id_unique unique (identity_tenant_id, id),
  constraint kedu_people_payroll_period_unique unique (identity_tenant_id, period_start, period_end, currency_code)
);

create table if not exists public.kedu_people_payslips (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  payroll_run_id uuid not null,
  staff_profile_id uuid not null,
  gross_amount_minor bigint not null check (gross_amount_minor >= 0),
  deductions_amount_minor bigint not null check (deductions_amount_minor >= 0),
  net_amount_minor bigint not null,
  currency_code text not null default 'KES' check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'draft' check (status in ('draft', 'published', 'void')),
  private_storage_object_key text check (
    private_storage_object_key is null or
    (char_length(private_storage_object_key) between 1 and 1024 and private_storage_object_key !~ '^https?://')
  ),
  published_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_payslip_net_amount check (
    net_amount_minor = gross_amount_minor - deductions_amount_minor
  ),
  constraint kedu_people_payslip_publish_state check (
    (status = 'published' and published_at is not null)
    or (status in ('draft', 'void') and published_at is null)
  ),
  constraint kedu_people_payslip_tenant_id_unique unique (identity_tenant_id, id),
  constraint kedu_people_payslip_once_per_employee_run unique (identity_tenant_id, payroll_run_id, staff_profile_id),
  constraint kedu_people_payslip_run_fk foreign key (identity_tenant_id, payroll_run_id)
    references public.kedu_people_payroll_runs(identity_tenant_id, id) on delete restrict,
  constraint kedu_people_payslip_staff_fk foreign key (identity_tenant_id, staff_profile_id)
    references public.kedu_people_staff_profiles(identity_tenant_id, id) on delete restrict
);

create table if not exists public.kedu_people_payslip_items (
  id uuid primary key default gen_random_uuid(),
  identity_tenant_id uuid not null,
  payslip_id uuid not null,
  item_kind text not null check (item_kind in ('earning', 'deduction')),
  item_code text not null check (item_code ~ '^[a-z][a-z0-9_.-]{0,63}$'),
  description text not null check (char_length(btrim(description)) between 1 and 240),
  amount_minor bigint not null check (amount_minor > 0),
  created_at timestamptz not null default clock_timestamp(),
  constraint kedu_people_payslip_item_fk foreign key (identity_tenant_id, payslip_id)
    references public.kedu_people_payslips(identity_tenant_id, id) on delete restrict
);

create table if not exists public.kedu_people_audit_events (
  id bigint generated always as identity primary key,
  identity_tenant_id uuid not null,
  actor_identity_principal_id uuid not null,
  event_key text not null check (event_key ~ '^[a-z][a-z0-9]*(\\.[a-z][a-z0-9]*){1,7}$'),
  target_type text not null check (char_length(btrim(target_type)) between 1 and 120),
  target_id text check (target_id is null or char_length(target_id) <= 256),
  reason text check (reason is null or char_length(reason) <= 1000),
  correlation_id text check (correlation_id is null or char_length(correlation_id) <= 128),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  occurred_at timestamptz not null default clock_timestamp()
);

create index if not exists kedu_people_timesheets_staff_period_idx
  on public.kedu_people_timesheets(identity_tenant_id, staff_profile_id, period_start desc);
create index if not exists kedu_people_timesheet_entries_timesheet_date_idx
  on public.kedu_people_timesheet_entries(identity_tenant_id, timesheet_id, work_date);
create index if not exists kedu_people_leave_staff_status_start_idx
  on public.kedu_people_leave_requests(identity_tenant_id, staff_profile_id, status, starts_on desc);
create index if not exists kedu_people_advances_staff_status_created_idx
  on public.kedu_people_salary_advance_requests(identity_tenant_id, staff_profile_id, status, created_at desc);
create index if not exists kedu_people_payroll_runs_status_period_idx
  on public.kedu_people_payroll_runs(identity_tenant_id, status, period_start desc);
create index if not exists kedu_people_payslips_staff_idx
  on public.kedu_people_payslips(identity_tenant_id, staff_profile_id, created_at desc);
create index if not exists kedu_people_payslip_items_payslip_idx
  on public.kedu_people_payslip_items(identity_tenant_id, payslip_id);
create index if not exists kedu_people_audit_tenant_time_idx
  on public.kedu_people_audit_events(identity_tenant_id, occurred_at desc);
create index if not exists kedu_people_audit_actor_time_idx
  on public.kedu_people_audit_events(actor_identity_principal_id, occurred_at desc);

create or replace function public.kedu_people_prevent_audit_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'Kedu People audit events are append-only' using errcode = '55000';
end;
$$;

drop trigger if exists kedu_people_audit_no_update_delete on public.kedu_people_audit_events;
create trigger kedu_people_audit_no_update_delete
  before update or delete on public.kedu_people_audit_events
  for each row execute function public.kedu_people_prevent_audit_mutation();

comment on table public.kedu_people_staff_profiles is
  'Minimal Holdings-side staff link. Identity tenant/principal UUIDs are external references verified by the server.';
comment on column public.kedu_people_timesheet_entries.identity_scope_id is
  'External Kedu Identity scope UUID; server must validate active membership and scope before accepting an entry.';
comment on table public.kedu_people_leave_requests is
  'Leave requests are access-controlled HR records; do not store diagnoses or unnecessary medical details.';
comment on table public.kedu_people_salary_advance_requests is
  'Salary advance requests only; approval does not itself disburse funds.';
comment on table public.kedu_people_payroll_runs is
  'Payroll preparation and approval records; a different principal must prepare and approve a run.';
comment on column public.kedu_people_payslips.private_storage_object_key is
  'Private storage object key only; never store a public URL or expose the bucket to anonymous access.';
comment on table public.kedu_people_audit_events is
  'Append-only audit events. Do not include credentials, full payroll detail, or unnecessary personal data in details.';

alter table public.kedu_people_staff_profiles enable row level security;
alter table public.kedu_people_timesheets enable row level security;
alter table public.kedu_people_timesheet_entries enable row level security;
alter table public.kedu_people_leave_requests enable row level security;
alter table public.kedu_people_salary_advance_requests enable row level security;
alter table public.kedu_people_payroll_runs enable row level security;
alter table public.kedu_people_payslips enable row level security;
alter table public.kedu_people_payslip_items enable row level security;
alter table public.kedu_people_audit_events enable row level security;

-- No direct browser table access. RLS is defense in depth. The server-side API
-- must perform live Identity checks before using service_role, which bypasses RLS.
revoke all on public.kedu_people_staff_profiles,
  public.kedu_people_timesheets,
  public.kedu_people_timesheet_entries,
  public.kedu_people_leave_requests,
  public.kedu_people_salary_advance_requests,
  public.kedu_people_payroll_runs,
  public.kedu_people_payslips,
  public.kedu_people_payslip_items,
  public.kedu_people_audit_events
from public, anon, authenticated;

create policy kedu_people_staff_profiles_no_direct_client_access
  on public.kedu_people_staff_profiles for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_timesheets_no_direct_client_access
  on public.kedu_people_timesheets for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_timesheet_entries_no_direct_client_access
  on public.kedu_people_timesheet_entries for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_leave_requests_no_direct_client_access
  on public.kedu_people_leave_requests for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_salary_advance_no_direct_client_access
  on public.kedu_people_salary_advance_requests for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_payroll_runs_no_direct_client_access
  on public.kedu_people_payroll_runs for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_payslips_no_direct_client_access
  on public.kedu_people_payslips for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_payslip_items_no_direct_client_access
  on public.kedu_people_payslip_items for all to anon, authenticated
  using (false) with check (false);
create policy kedu_people_audit_no_direct_client_access
  on public.kedu_people_audit_events for all to anon, authenticated
  using (false) with check (false);

-- Service-role grants are for protected server routes and trusted workers only.
grant select, insert, update, delete on public.kedu_people_staff_profiles,
  public.kedu_people_timesheets,
  public.kedu_people_timesheet_entries,
  public.kedu_people_leave_requests,
  public.kedu_people_salary_advance_requests,
  public.kedu_people_payroll_runs,
  public.kedu_people_payslips,
  public.kedu_people_payslip_items
 to service_role;
grant select, insert on public.kedu_people_audit_events to service_role;
grant usage, select on sequence public.kedu_people_audit_events_id_seq to service_role;
grant execute on function public.kedu_people_prevent_audit_mutation() to service_role;

commit;
