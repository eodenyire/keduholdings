import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const tenantPortal = readFileSync(new URL('../kedu-apartments/tenant-portal.js', import.meta.url), 'utf8');
const apartmentsStaff = readFileSync(new URL('./apartments-staff.js', import.meta.url), 'utf8');
const identityServer = readFileSync(new URL('./server.js', import.meta.url), 'utf8');
const identityPage = readFileSync(new URL('../../app/os/identity/IdentityPage.jsx', import.meta.url), 'utf8');
const canonicalIdentityPage = readFileSync(new URL('../../app/OS/identity/page.jsx', import.meta.url), 'utf8');
const identityCallback = readFileSync(new URL('../../app/OS/identity/auth/callback/route.js', import.meta.url), 'utf8');
const staffPage = readFileSync(new URL('../../app/os/apartments-staff/page.jsx', import.meta.url), 'utf8');
const tenantPage = readFileSync(new URL('../../app/os/apartments-tenant/page.jsx', import.meta.url), 'utf8');
const adminPage = readFileSync(new URL('../../app/os/apartments-admin/page.jsx', import.meta.url), 'utf8');
const adminLoginPage = readFileSync(new URL('../../app/os/apartments-admin/login/page.jsx', import.meta.url), 'utf8');

test('tenant portal requires the apartments_tenant role inside the Apartments scope tree', () => {
  assert.match(tenantPortal, /role_key === 'apartments_tenant'/);
  assert.match(tenantPortal, /inApartmentsTree\(a\.scope_id\)/);
  assert.match(tenantPortal, /parent_scope_id/);
  assert.match(tenantPortal, /scope_key.*kedu-apartments|APP_SCOPE = 'kedu-apartments'/);
  // Tenant data stays bound to the signed-in identity principal.
  assert.match(tenantPortal, /eq\('tenant_principal_id', ctx\.principal\.id\)/);
  assert.match(tenantPortal, /eq\('identity_principal_id', ctx\.principal\.id\)/);
});

test('staff portal resolves access from Kedu Identity staff roles in the Apartments tree', () => {
  assert.match(apartmentsStaff, /STAFF_ROLE_KEYS = new Set\(\[[\s\S]*'apartments_admin'[\s\S]*'apartments_security'/);
  assert.match(apartmentsStaff, /inApartmentsTree/);
  assert.match(apartmentsStaff, /getApartmentsWorkerContext/);
  assert.match(apartmentsStaff, /email_confirmed_at/);
  assert.match(apartmentsStaff, /currentLevel !== 'aal2'/);
  assert.match(apartmentsStaff, /canOpenOperationsDashboard/);
});

test('Apartments staff portal exposes the operations dashboard only for the server-authorized read scope', () => {
  assert.match(staffPage, /context\.canOpenOperationsDashboard &&[\s\S]*?href="\/os\/apartments-admin"/);
  assert.match(staffPage, /Open Apartments operations dashboard/);
});

test('both portals send unauthenticated users to Kedu Identity sign-in', () => {
  assert.match(tenantPage, /redirect\('\/OS\/identity\?next=\/os\/apartments-tenant'\)/);
  assert.match(staffPage, /redirect\('\/OS\/identity'\)/);
  assert.match(staffPage, /getApartmentsWorkerContext/);
});

test('Apartments admin sign-in return path is exact and only redirects after Identity authorization', () => {
  assert.match(canonicalIdentityPage, /\['\/businesses\/kedu-apartments', '\/os\/apartments-admin'\]\.includes\(requestedNext\)/);
  assert.match(identityPage, /authorized && safeNextPath/);
  assert.match(identityPage, /router\.replace\(safeNextPath\)/);
  assert.match(adminPage, /getApartmentsIdentityAdminContext\(\)/);
  assert.match(adminPage, /redirect\('\/OS\/identity\?next=\/os\/apartments-admin'\)/);
  assert.match(adminLoginPage, /redirect\('\/OS\/identity\?next=\/os\/apartments-admin'\)/);
});

test('signed-in Identity profile uses neutral copy and only displays server-authorized portal links', () => {
  assert.doesNotMatch(identityPage, /You are signed in as the Kedu Identity administrator/);
  assert.match(identityServer, /getTenantPortalContext\(\)/);
  assert.match(identityServer, /getApartmentsWorkerContext\(\)/);
  assert.match(identityPage, /tenant\.canOpenApartmentsTenant && <p[\s\S]*?href="\/os\/apartments-tenant"/);
  assert.match(identityPage, /tenant\.canOpenApartmentsStaff && <p[\s\S]*?href="\/os\/apartments-staff"/);
  assert.match(identityPage, /No Kedu Apartments portal is currently assigned/);
});

test('Identity directory and invitation tools use separate permission gates', () => {
  assert.match(identityServer, /identity\.members\.read/);
  assert.match(identityServer, /identity\.invites\.create/);
  assert.match(identityPage, /tenant\.canViewDirectory && <IdentityDirectory/);
  assert.match(identityPage, /tenant\.canManageInvitations && <InvitationManager/);
});

test('Identity password recovery uses a verified callback, generic reset response, and local sign-out', () => {
  assert.match(identityPage, /resetPasswordForEmail\(email\.trim\(\), \{ redirectTo \}\)/);
  assert.match(identityPage, /auth\/callback\?mode=recovery/);
  assert.match(identityPage, /If an account exists for that email, password-reset instructions have been sent/);
  assert.match(identityPage, /auth\.updateUser\(\{ password: newPassword \}\)/);
  assert.match(identityPage, /signOut\(\{ scope: 'local' \}\)/);
  assert.match(identityPage, /complete your usual MFA security check/);
  assert.match(identityCallback, /exchangeCodeForSession\(code\)/);
  assert.match(identityCallback, /searchParams\.get\('mode'\) === 'recovery'/);
  assert.match(identityCallback, /recovery_error/);
});

test('staff portal creation card points back to central Kedu Identity management', () => {
  assert.match(staffPage, /Create a tenant or staff account directly in Kedu Identity/);
  assert.match(staffPage, /href="\/OS\/identity">Open Kedu Identity admin/);
});
