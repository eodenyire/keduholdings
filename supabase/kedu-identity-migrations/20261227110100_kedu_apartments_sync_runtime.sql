-- Additive production sync runtime support for the transactional outbox.
-- The recurring job is registered only after the bearer token is stored out-of-band in Vault.
begin;

create schema if not exists extensions;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.kedu_identity_dispatch_apartments_sync_tick()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_worker_token text;
  v_request_id bigint;
begin
  select s.decrypted_secret
    into v_worker_token
  from vault.decrypted_secrets s
  where s.name = 'kedu_apartments_identity_sync_worker_token';

  if v_worker_token is null or btrim(v_worker_token) = '' then
    raise exception 'Apartments sync worker credential is not configured'
      using errcode = '55000';
  end if;

  select net.http_post(
    url := 'https://keduholdings.vercel.app/api/internal/identity-sync/kedu-apartments/dispatch',
    body := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_worker_token
    ),
    timeout_milliseconds := 10000
  ) into v_request_id;

  return v_request_id;
end;
$$;

revoke all on function public.kedu_identity_dispatch_apartments_sync_tick() from public, anon, authenticated, service_role;

commit;
