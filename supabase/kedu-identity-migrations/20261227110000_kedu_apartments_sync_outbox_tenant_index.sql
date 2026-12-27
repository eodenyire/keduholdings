-- Additive performance follow-up for the Apartments Identity sync outbox.
-- The tenant FK is queried during tenant-scoped reconciliation and should be indexed.
begin;

create index if not exists kedu_identity_apartments_outbox_tenant_idx
  on public.kedu_identity_apartments_sync_outbox (tenant_id);

commit;
