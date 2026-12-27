import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';

function accountFor(role) {
  const prefix = `KEDU_E2E_${role}`;
  const account = {
    email: process.env[`${prefix}_EMAIL`],
    password: process.env[`${prefix}_PASSWORD`],
    totpSecret: process.env[`${prefix}_TOTP_SECRET`],
  };
  const missing = Object.entries(account).filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) test.skip(true, `Configure ${prefix}_${missing.join(', ')} in the secure test environment.`);
  return account;
}

function decodeBase32(input) {
  const value = input.replace(/[\s=-]/g, '').toUpperCase();
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of value) {
    const digit = alphabet.indexOf(char);
    if (digit < 0) throw new Error('The configured MFA seed must be a Base32 TOTP secret.');
    bits += digit.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let offset = 0; offset + 8 <= bits.length; offset += 8) bytes.push(Number.parseInt(bits.slice(offset, offset + 8), 2));
  if (!bytes.length) throw new Error('The configured MFA seed is empty or invalid.');
  return Buffer.from(bytes);
}

function currentTotp(secret) {
  const counter = BigInt(Math.floor(Date.now() / 30_000));
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);
  const digest = createHmac('sha1', decodeBase32(secret)).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = ((digest[offset] & 0x7f) << 24)
    | ((digest[offset + 1] & 0xff) << 16)
    | ((digest[offset + 2] & 0xff) << 8)
    | (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

async function signInWithMfa(page, role) {
  const account = accountFor(role);
  await page.goto('/OS/identity');
  await page.locator('#identity-email').fill(account.email);
  await page.locator('#identity-password').fill(account.password);
  await page.getByRole('button', { name: 'Continue securely' }).click();

  const codeField = page.locator('#identity-mfa-code');
  await expect(codeField).toBeVisible({ timeout: 20_000 });
  await codeField.fill(currentTotp(account.totpSecret));
  await page.getByRole('button', { name: 'Verify and continue' }).click();
  await expect(page.getByRole('heading', { name: /Welcome,/ })).toBeVisible({ timeout: 25_000 });
}

test('Apartments administrator can sign in and reach staff-access controls', async ({ page }) => {
  await signInWithMfa(page, 'ADMIN');
  await expect(page.getByRole('link', { name: 'Open Kedu Apartments staff portal' })).toBeVisible();
  await page.goto('/os/apartments-staff');
  await expect(page.getByRole('heading', { name: 'Your active assignments' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Staff access' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Invite Apartments staff' })).toBeVisible();
});

test('scoped staff user can sign in and open the work queue', async ({ page }) => {
  await signInWithMfa(page, 'STAFF');
  await page.goto('/os/apartments-staff');
  await expect(page.getByRole('heading', { name: 'Your active assignments' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Work queue' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Staff access' })).toHaveCount(0);
});

test('assigned tenant can sign in and see only the tenant portal view', async ({ page }) => {
  await signInWithMfa(page, 'TENANT');
  await page.goto('/os/apartments-tenant');
  await expect(page.getByText('KEDU APARTMENTS · TENANT PORTAL')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Welcome,/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Notices' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Maintenance requests' })).toBeVisible();
});
