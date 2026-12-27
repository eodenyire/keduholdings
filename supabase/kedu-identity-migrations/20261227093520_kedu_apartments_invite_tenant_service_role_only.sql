-- Kedu Identity only. Keep tenant-invitation execution on the trusted server path.
begin;

revoke all privileges on function public.kedu_identity_apartments_invite_tenant(
  uuid, text, text, uuid, uuid, uuid, timestamptz, text
) from public, anon, authenticated;

grant execute on function public.kedu_identity_apartments_invite_tenant(
  uuid, text, text, uuid, uuid, uuid, timestamptz, text
) to service_role;

commit;
