-- Allow authorized Apartments staff to edit the public property listing details.
-- The existing property audit trigger records the before/after values.

create or replace function public.kedu_apartments_update_property(
  p_actor uuid,
  p_property_id uuid,
  p_property_name text,
  p_directions text,
  p_shared_amenities text[] default array[]::text[]
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_role text;
  v_amenities text[];
begin
  select role into v_role
    from public.kedu_apartment_staff_access
    where user_id = p_actor and is_active and role in ('group_admin', 'property_manager');
  if v_role is null then
    raise exception 'Active property manager or group admin required' using errcode = '42501';
  end if;

  if p_property_id is null
    or p_property_name is null or char_length(btrim(p_property_name)) not between 1 and 120
    or p_directions is null or char_length(btrim(p_directions)) not between 1 and 500
    or coalesce(cardinality(p_shared_amenities), 0) > 12
    or exists (
      select 1 from unnest(coalesce(p_shared_amenities, array[]::text[])) as amenity
      where amenity is null or char_length(btrim(amenity)) not between 1 and 80
    ) then
    raise exception 'Invalid property details or amenities' using errcode = '22023';
  end if;

  select coalesce(array_agg(btrim(amenity) order by ordinal), array[]::text[])
    into v_amenities
    from unnest(coalesce(p_shared_amenities, array[]::text[])) with ordinality as item(amenity, ordinal);

  perform set_config('request.jwt.claim.sub', p_actor::text, true);
  update public.kedu_apartments_properties
    set property_name = btrim(p_property_name),
        directions = btrim(p_directions),
        shared_amenities = v_amenities,
        updated_at = now()
    where id = p_property_id and is_active;
  if not found then
    raise exception 'Active property not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.kedu_apartments_update_property(uuid, uuid, text, text, text[]) from public, anon, authenticated;
grant execute on function public.kedu_apartments_update_property(uuid, uuid, text, text, text[]) to service_role;
