-- Additive performance follow-up for property-scoped operational queues.
-- Each property_id index also supports both FK constraints on that column.
begin;

create index if not exists kedu_apartments_work_items_property_idx
  on public.kedu_apartments_work_items (property_id);

create index if not exists kedu_apartments_security_incidents_property_idx
  on public.kedu_apartments_security_incidents (property_id);

commit;
