-- Identity audit event keys use dot-separated names such as identity.bootstrap.completed.
-- The prior CHECK was double-escaped and rejected valid dotted event keys.
ALTER TABLE public.kedu_identity_audit_events
  DROP CONSTRAINT IF EXISTS kedu_identity_audit_event_key_format,
  ADD CONSTRAINT kedu_identity_audit_event_key_format
    CHECK (event_key ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9]*){1,6}$');
