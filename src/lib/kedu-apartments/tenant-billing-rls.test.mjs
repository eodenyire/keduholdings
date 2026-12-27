import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migrationUrl = new URL('../../../supabase/migrations/20261227181352_mama_susan_half_london_tenant_billing_seed.sql', import.meta.url);
const tables = [
  'kedu_apartments_tenant_payment_ledger',
  'kedu_apartments_tenant_invoices',
  'kedu_apartments_tenant_invoice_lines',
];

const migrationSql = readFile(migrationUrl, 'utf8');

function tableListPattern() {
  return tables.map((table) => `public\\.${table}`).join('\\s*,\\s*');
}

test('creates each tenant billing table with RLS enabled', async () => {
  const sql = await migrationSql;

  for (const table of tables) {
    assert.match(sql, new RegExp(`create\\s+table\\s+public\\.${table}\\s*\\(`, 'i'), `missing exact table ${table}`);
    assert.match(sql, new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security\\s*;`, 'i'), `RLS missing for ${table}`);
  }
});

test('revokes all table privileges and grants only SELECT, INSERT, and UPDATE to service_role', async () => {
  const sql = await migrationSql;
  const tableList = tableListPattern();

  assert.match(
    sql,
    new RegExp(`revoke\\s+all\\s+on\\s+table\\s+${tableList}\\s+from\\s+public\\s*,\\s*anon\\s*,\\s*authenticated\\s*,\\s*service_role\\s*;`, 'i'),
    'all privileges must be revoked from public, anon, authenticated, and service_role on exactly these tables',
  );
  assert.match(
    sql,
    new RegExp(`grant\\s+select\\s*,\\s*insert\\s*,\\s*update\\s+on\\s+table\\s+${tableList}\\s+to\\s+service_role\\s*;`, 'i'),
    'service_role must receive only SELECT, INSERT, and UPDATE on exactly these tables',
  );
  assert.doesNotMatch(sql, /\bgrant\b[^;]*\bto\s+(?:anon|authenticated)\b/i, 'browser roles must not receive table grants');
  assert.doesNotMatch(sql, /\bgrant\b[^;]*\bdelete\b[^;]*\bto\s+service_role\b/i, 'service_role must not receive DELETE');
});

test('does not create policies for client access', async () => {
  const sql = await migrationSql;
  assert.doesNotMatch(sql, /\bcreate\s+policy\b/i, 'the migration must remain fail-closed with no policy creation');
});
