-- Durable fixed-window rate limiting for public endpoints.
--
-- Serverless functions are ephemeral, so counters must live in Postgres.
-- Buckets are keyed by a SHA-256 hash of "<scope>:<identifier>" so raw IPs
-- are never stored. The consume RPC performs window rollover, pruning and
-- the increment atomically, and is executable only by service_role.

create table if not exists public.kedu_rate_limit_buckets (
  bucket_key text primary key,
  scope text not null check (char_length(btrim(scope)) between 1 and 80),
  request_count integer not null default 0 check (request_count >= 0),
  window_started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists kedu_rate_limit_buckets_updated_idx
  on public.kedu_rate_limit_buckets (updated_at);

alter table public.kedu_rate_limit_buckets enable row level security;

revoke all on public.kedu_rate_limit_buckets from public, anon, authenticated;
grant select, insert, update, delete on public.kedu_rate_limit_buckets to service_role;

comment on table public.kedu_rate_limit_buckets is 'Hashed fixed-window rate-limit counters for public endpoints. Identifiers are SHA-256 hashes; raw IPs are never stored.';

create or replace function public.kedu_rate_limit_consume(
  p_bucket_key text,
  p_scope text,
  p_limit integer,
  p_window_seconds integer,
  p_now timestamptz default now()
)
returns table (
  allowed boolean,
  limit_value integer,
  remaining integer,
  retry_after_seconds integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_now timestamptz := coalesce(p_now, now());
  v_limit integer := greatest(1, coalesce(p_limit, 1));
  v_window interval := make_interval(secs => greatest(1, coalesce(p_window_seconds, 60)));
  v_count integer;
  v_window_start timestamptz;
  v_reset_at timestamptz;
begin
  if p_bucket_key is null or char_length(btrim(p_bucket_key)) not between 1 and 128
     or p_scope is null or char_length(btrim(p_scope)) not between 1 and 80 then
    raise exception 'Invalid rate-limit bucket' using errcode = '22023';
  end if;

  -- Opportunistic pruning keeps the table small without a scheduler.
  delete from public.kedu_rate_limit_buckets
   where updated_at < v_now - interval '1 day';

  insert into public.kedu_rate_limit_buckets (bucket_key, scope, request_count, window_started_at, updated_at)
  values (p_bucket_key, btrim(p_scope), 1, v_now, v_now)
  on conflict (bucket_key) do update
    set request_count = case
          when public.kedu_rate_limit_buckets.window_started_at <= v_now - v_window
               or v_now < public.kedu_rate_limit_buckets.window_started_at
            then 1
          else public.kedu_rate_limit_buckets.request_count + 1
        end,
        window_started_at = case
          when public.kedu_rate_limit_buckets.window_started_at <= v_now - v_window
               or v_now < public.kedu_rate_limit_buckets.window_started_at
            then v_now
          else public.kedu_rate_limit_buckets.window_started_at
        end,
        updated_at = v_now
  returning request_count, window_started_at into v_count, v_window_start;

  v_reset_at := v_window_start + v_window;

  if v_count <= v_limit then
    return query select true, v_limit, v_limit - v_count, 0, v_reset_at;
  else
    return query select
      false,
      v_limit,
      0,
      greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer),
      v_reset_at;
  end if;
end;
$$;

revoke all on function public.kedu_rate_limit_consume(text, text, integer, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.kedu_rate_limit_consume(text, text, integer, integer, timestamptz) to service_role;
