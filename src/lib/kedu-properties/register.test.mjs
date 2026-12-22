import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationUrl = new URL('../../../supabase/migrations/20261222130000_kedu_properties_register.sql', import.meta.url);

test('Kedu Properties register is separate, has no invented seed data, and supports archival/audit', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /create table if not exists public\.kedu_properties_register/i);
  assert.match(migration, /property_type in \('residential', 'commercial', 'land', 'mixed_use', 'development', 'other'\)/i);
  assert.match(migration, /development_status in \('planned', 'under_development', 'operational', 'other'\)/i);
  assert.match(migration, /create table if not exists public\.kedu_properties_audit_log/i);
  assert.match(migration, /set is_active = false, is_public = false, archived_at = now\(\)/i);
  assert.match(migration, /kedu_apartments_properties \/ kedu_apartments_inventory/i);
  const schemaSetup = migration.split('create or replace function public.kedu_properties_create_record')[0];
  assert.doesNotMatch(schemaSetup, /insert into public\.kedu_properties_register/i);
});

test('Kedu Properties RPCs require dedicated active staff and only allow public operational records', async () => {
  const migration = await readFile(migrationUrl, 'utf8');
  assert.match(migration, /role = 'properties_admin'/i);
  assert.match(migration, /p_property_type is null/i);
  assert.match(migration, /p_development_status is null/i);
  assert.match(migration, /p_is_public and p_development_status <> 'operational'/i);
  assert.match(migration, /set_config\('request\.jwt\.claim\.sub', p_actor::text, true\)/i);
  assert.match(migration, /grant execute on function public\.kedu_properties_create_record[\s\S]*?to service_role/i);
  assert.match(migration, /grant execute on function public\.kedu_properties_update_record[\s\S]*?to service_role/i);
  assert.match(migration, /grant execute on function public\.kedu_properties_archive_record[\s\S]*?to service_role/i);
  assert.match(migration, /revoke all on public\.kedu_properties_staff_access, public\.kedu_properties_register, public\.kedu_properties_audit_log from public, anon, authenticated/i);
});

test('public endpoint filters to active, public, operational records and excludes internal flags', async () => {
  const route = await readFile(new URL('../../app/api/kedu-properties/listings/route.js', import.meta.url), 'utf8');
  assert.match(route, /\.eq\('is_active', true\)/);
  assert.match(route, /\.eq\('is_public', true\)/);
  assert.match(route, /\.eq\('development_status', 'operational'\)/);
  const publicProjection = route.slice(route.indexOf('return json({ properties:'));
  assert.doesNotMatch(publicProjection, /staff_access|archived_at|is_active|is_public/);
});
