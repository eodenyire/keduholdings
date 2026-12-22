-- Start time-based packages when network access is confirmed, not when M-PESA is verified.
-- Additive replacement of the existing activation completion routine.
create or replace function public.kwetu_finish_activation_event(p_event_id uuid, p_worker_id text, p_network_reference text)
returns void language plpgsql security invoker set search_path = public as $$
declare
  v_payment_id uuid;
begin
  update public.kwetu_activation_outbox
  set status = 'delivered', delivered_at = now(), locked_by = null, locked_at = null, last_error = null
  where id = p_event_id and status = 'processing' and locked_by = p_worker_id
  returning payment_id into v_payment_id;
  if not found then raise exception 'Activation event lease was lost'; end if;

  update public.kwetu_subscriptions s
  set status = 'active',
      starts_at = now(),
      expires_at = case when p.duration_minutes is null then null else now() + make_interval(mins => p.duration_minutes) end,
      network_reference = p_network_reference,
      activated_at = now()
  from public.kwetu_packages p
  where s.payment_id = v_payment_id
    and s.package_id = p.id
    and s.status = 'provisioning';
  if not found and not exists (
    select 1 from public.kwetu_subscriptions s where s.payment_id = v_payment_id and s.status = 'active'
  ) then
    raise exception 'Provisioning subscription or package was not found';
  end if;

  update public.kwetu_payments
  set status = 'active', network_reference = p_network_reference, failure_reason = null
  where id = v_payment_id and status = 'paid_awaiting_network';
  if not found and not exists (
    select 1 from public.kwetu_payments p where p.id = v_payment_id and p.status = 'active'
  ) then
    raise exception 'Verified payment was not in the activation state';
  end if;
end;
$$;

revoke all on function public.kwetu_finish_activation_event(uuid, text, text) from public, anon, authenticated;
grant execute on function public.kwetu_finish_activation_event(uuid, text, text) to service_role;
