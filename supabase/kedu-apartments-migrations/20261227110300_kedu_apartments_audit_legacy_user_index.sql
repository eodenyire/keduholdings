-- Additive performance follow-up for the optional legacy Auth-user audit reference.
begin;

create index if not exists kedu_apartments_identity_audit_legacy_user_idx
  on public.kedu_apartments_identity_audit_events (legacy_auth_user_id);

commit;
