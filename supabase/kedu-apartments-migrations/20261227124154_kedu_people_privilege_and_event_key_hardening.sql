-- Applied to the Kedu Holdings shared Supabase project (Kedu People domain).
-- Supabase migration history version: 20261227124154.
-- Narrows service_role to required DML and protects audit append-only semantics.

begin;

alter table public.kedu_people_audit_events
  drop constraint kedu_people_audit_events_event_key_check;
alter table public.kedu_people_audit_events
  add constraint kedu_people_audit_events_event_key_check
  check (event_key ~ '^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){1,7}$');

revoke all on table public.kedu_people_staff_profiles,
  public.kedu_people_timesheets,
  public.kedu_people_timesheet_entries,
  public.kedu_people_leave_requests,
  public.kedu_people_salary_advance_requests,
  public.kedu_people_payroll_runs,
  public.kedu_people_payslips,
  public.kedu_people_payslip_items,
  public.kedu_people_audit_events
from service_role;

grant select, insert, update, delete on table public.kedu_people_staff_profiles,
  public.kedu_people_timesheets,
  public.kedu_people_timesheet_entries,
  public.kedu_people_leave_requests,
  public.kedu_people_salary_advance_requests,
  public.kedu_people_payroll_runs,
  public.kedu_people_payslips,
  public.kedu_people_payslip_items
to service_role;
grant select, insert on table public.kedu_people_audit_events to service_role;

revoke all on sequence public.kedu_people_audit_events_id_seq from service_role;
grant usage, select on sequence public.kedu_people_audit_events_id_seq to service_role;
revoke all on function public.kedu_people_prevent_audit_mutation() from public, anon, authenticated;
grant execute on function public.kedu_people_prevent_audit_mutation() to service_role;

commit;
