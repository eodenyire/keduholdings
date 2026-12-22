-- Align only not-yet-launched seed rows with the owner's agreed SSID names.
-- A location row represents one managed captive-portal site/SSID; future SSID variants
-- can be added as separate location rows with unique slugs through the staff admin.
-- Never rename a live or previously approved site through a seed migration.

update public.kwetu_locations
set ssid = case slug
  when 'taveta' then 'Taveta Connect'
  when 'voi' then 'Voi'
  when 'wundanyi' then 'Wundanyi'
  when 'mwatate' then 'Mwatate Connect'
  else ssid
end
where slug in ('taveta', 'voi', 'wundanyi', 'mwatate')
  and status in ('planned', 'setup')
  and go_live_approved_at is null;
