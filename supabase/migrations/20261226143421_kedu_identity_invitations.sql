-- Invitation lifecycle for the dedicated Kedu Identity pilot only.
-- Raw bearer tokens are generated and delivered by the server; only SHA-256 hashes persist.
create or replace function public.kedu_identity_create_invitation(
  p_tenant_id uuid, p_email text, p_token_hash text, p_role_id uuid,
  p_scope_id uuid, p_inviter_id uuid, p_expires_at timestamptz
) returns uuid
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_id uuid;
begin
  if p_tenant_id is null or p_inviter_id is null or p_role_id is null or p_scope_id is null
    or p_email is null or pg_catalog.length(pg_catalog.btrim(p_email)) not between 3 and 320
    or p_token_hash !~ '^[a-f0-9]{64}$'
    or p_expires_at <= pg_catalog.now() or p_expires_at > pg_catalog.now() + interval '14 days' then
    raise exception 'Invalid invitation' using errcode = '22023';
  end if;
  if not exists (select 1 from public.kedu_identity_roles r where r.tenant_id=p_tenant_id and r.id=p_role_id and r.status='active')
    or not exists (select 1 from public.kedu_identity_scopes s where s.tenant_id=p_tenant_id and s.id=p_scope_id and s.status='active') then
    raise exception 'Invalid role or scope' using errcode = '23503';
  end if;
  insert into public.kedu_identity_invitations(tenant_id,invitee_email,token_hash,role_id,scope_id,invited_by_principal_id,expires_at)
  values(p_tenant_id,pg_catalog.lower(pg_catalog.btrim(p_email)),p_token_hash,p_role_id,p_scope_id,p_inviter_id,p_expires_at)
  returning id into v_id;
  insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,source,details)
  values(p_tenant_id,p_inviter_id,'identity.invite.created','invitation',v_id::text,p_scope_id,'kedu-identity',pg_catalog.jsonb_build_object('email',pg_catalog.lower(pg_catalog.btrim(p_email))));
  return v_id;
end $$;

create or replace function public.kedu_identity_revoke_invitation(p_invitation_id uuid,p_tenant_id uuid,p_actor_id uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog
as $$
declare v_scope uuid; v_changed integer;
begin
  update public.kedu_identity_invitations set status='revoked',revoked_at=pg_catalog.now()
  where id=p_invitation_id and tenant_id=p_tenant_id and status='pending' and expires_at>pg_catalog.now()
  returning scope_id into v_scope;
  get diagnostics v_changed=row_count;
  if v_changed=1 then
    insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,source)
    values(p_tenant_id,p_actor_id,'identity.invite.revoked','invitation',p_invitation_id::text,v_scope,'kedu-identity');
  end if;
  return v_changed=1;
end $$;

create or replace function public.kedu_identity_accept_invitation(p_token_hash text,p_auth_user_id uuid,p_email text,p_issuer text,p_display_name text)
returns jsonb language plpgsql security definer set search_path = pg_catalog
as $$
declare v_inv public.kedu_identity_invitations%rowtype; v_principal uuid; v_membership uuid;
begin
  if p_token_hash !~ '^[a-f0-9]{64}$' or p_auth_user_id is null or p_email is null then
    raise exception 'Invalid invitation' using errcode='22023';
  end if;
  select * into v_inv from public.kedu_identity_invitations where token_hash=p_token_hash for update;
  if not found or v_inv.status <> 'pending' then return pg_catalog.jsonb_build_object('status','unavailable'); end if;
  if v_inv.expires_at <= pg_catalog.now() then
    update public.kedu_identity_invitations set status='expired' where id=v_inv.id;
    insert into public.kedu_identity_audit_events(tenant_id,event_key,target_type,target_id,scope_id,source)
    values(v_inv.tenant_id,'identity.invite.expired','invitation',v_inv.id::text,v_inv.scope_id,'kedu-identity');
    return pg_catalog.jsonb_build_object('status','unavailable');
  end if;
  if pg_catalog.lower(pg_catalog.btrim(p_email)) <> pg_catalog.lower(v_inv.invitee_email) then
    insert into public.kedu_identity_audit_events(tenant_id,event_key,target_type,target_id,scope_id,source,details)
    values(v_inv.tenant_id,'identity.invite.accept_denied','invitation',v_inv.id::text,v_inv.scope_id,'kedu-identity',pg_catalog.jsonb_build_object('reason','email_mismatch'));
    return pg_catalog.jsonb_build_object('status','unavailable');
  end if;
  if exists(select 1 from public.kedu_identity_provider_identities where issuer=p_issuer and subject=p_auth_user_id::text) then
    select principal_id into v_principal from public.kedu_identity_provider_identities where issuer=p_issuer and subject=p_auth_user_id::text;
    if not exists(select 1 from public.kedu_identity_principals where id=v_principal and pg_catalog.lower(primary_email)=pg_catalog.lower(v_inv.invitee_email) and status='active') then
      insert into public.kedu_identity_audit_events(tenant_id,event_key,target_type,target_id,scope_id,source,details)
      values(v_inv.tenant_id,'identity.invite.accept_denied','invitation',v_inv.id::text,v_inv.scope_id,'kedu-identity',pg_catalog.jsonb_build_object('reason','linked_identity_mismatch'));
      return pg_catalog.jsonb_build_object('status','unavailable');
    end if;
  else
    select id into v_principal from public.kedu_identity_principals where pg_catalog.lower(primary_email)=pg_catalog.lower(v_inv.invitee_email) for update;
    if v_principal is null then
      insert into public.kedu_identity_principals(display_name,primary_email,email_verified_at,status)
      values(pg_catalog.left(pg_catalog.btrim(coalesce(p_display_name,'Kedu user')),160),pg_catalog.lower(v_inv.invitee_email),pg_catalog.now(),'active') returning id into v_principal;
    else
      update public.kedu_identity_principals set status='active',email_verified_at=pg_catalog.now() where id=v_principal and status in ('invited','active');
      if not found then return pg_catalog.jsonb_build_object('status','unavailable'); end if;
    end if;
    insert into public.kedu_identity_provider_identities(principal_id,issuer,subject,provider_key,last_authenticated_at)
    values(v_principal,pg_catalog.btrim(p_issuer),p_auth_user_id::text,'google',pg_catalog.now());
  end if;
  insert into public.kedu_identity_memberships(tenant_id,principal_id,status,valid_from,invited_by_principal_id)
  values(v_inv.tenant_id,v_principal,'active',pg_catalog.now(),v_inv.invited_by_principal_id)
  on conflict(tenant_id,principal_id) do update set status='active',valid_from=coalesce(public.kedu_identity_memberships.valid_from,pg_catalog.now())
  where public.kedu_identity_memberships.status='invited'
    and (public.kedu_identity_memberships.valid_until is null or public.kedu_identity_memberships.valid_until>pg_catalog.now())
  returning id into v_membership;
  if v_membership is null then return pg_catalog.jsonb_build_object('status','unavailable'); end if;
  insert into public.kedu_identity_role_assignments(tenant_id,membership_id,role_id,scope_id,status,effective_from,assigned_by_principal_id,reason)
  values(v_inv.tenant_id,v_membership,v_inv.role_id,v_inv.scope_id,'active',pg_catalog.now(),v_inv.invited_by_principal_id,'Accepted Kedu Identity invitation');
  update public.kedu_identity_invitations set status='accepted',accepted_at=pg_catalog.now(),membership_id=v_membership where id=v_inv.id and status='pending';
  if not found then return pg_catalog.jsonb_build_object('status','unavailable'); end if;
  insert into public.kedu_identity_audit_events(tenant_id,actor_principal_id,event_key,target_type,target_id,scope_id,source)
  values(v_inv.tenant_id,v_principal,'identity.invite.accepted','invitation',v_inv.id::text,v_inv.scope_id,'kedu-identity');
  return pg_catalog.jsonb_build_object('status','accepted');
end $$;

revoke all on function public.kedu_identity_create_invitation(uuid,text,text,uuid,uuid,uuid,timestamptz) from public,anon,authenticated;
revoke all on function public.kedu_identity_revoke_invitation(uuid,uuid,uuid) from public,anon,authenticated;
revoke all on function public.kedu_identity_accept_invitation(text,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.kedu_identity_create_invitation(uuid,text,text,uuid,uuid,uuid,timestamptz) to service_role;
grant execute on function public.kedu_identity_revoke_invitation(uuid,uuid,uuid) to service_role;
grant execute on function public.kedu_identity_accept_invitation(text,uuid,text,text,text) to service_role;
