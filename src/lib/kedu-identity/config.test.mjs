import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const directory = dirname(fileURLToPath(import.meta.url));
const read = (path) => readFileSync(resolve(directory, path), 'utf8');

const server = read('./server.js');
const browser = read('./browser.js');
const canonicalRoute = read('../../app/OS/identity/page.jsx');
const lowercaseAlias = read('../../app/os/identity/page.jsx');

test('Identity uses its own project environment and keeps the secret key server-only', () => {
  assert.match(server, /NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL/);
  assert.match(server, /NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY/);
  assert.match(server, /KEDU_IDENTITY_SUPABASE_SECRET_KEY/);
  assert.doesNotMatch(server, /process\.env\.(?:NEXT_PUBLIC_)?SUPABASE_(?:URL|ANON_KEY|PUBLISHABLE_KEY|SECRET_KEY)/);
  assert.doesNotMatch(browser, /KEDU_IDENTITY_SUPABASE_SECRET_KEY|SUPABASE_SECRET_KEY|SERVICE_ROLE/);
  assert.match(browser, /NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY/);
});

test('the uppercase Kedu OS route is canonical and the lowercase alias redirects to it', () => {
  assert.match(canonicalRoute, /getIdentityRequestContext/);
  assert.match(canonicalRoute, /force-dynamic/);
  assert.match(lowercaseAlias, /redirect\(['"]\/OS\/identity['"]\)/);
});
