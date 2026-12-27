-- The Identity permission vocabulary uses dot-separated keys such as identity.members.read.
-- The prior CHECK was double-escaped and rejected valid dotted keys during first-admin bootstrap.
ALTER TABLE public.kedu_identity_permissions
  DROP CONSTRAINT IF EXISTS kedu_identity_permission_key_format,
  ADD CONSTRAINT kedu_identity_permission_key_format
    CHECK (permission_key ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9]*){1,5}$');
