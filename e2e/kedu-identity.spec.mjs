import { test, expect } from '@playwright/test';

test('serves the branded Identity entry at the exact Kedu OS route without exposing provider details', async ({ page }) => {
  await page.goto('/OS/identity');

  await expect(page).toHaveURL(/\/OS\/identity$/);
  await expect(page.getByRole('heading', { name: /One identity/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sign-in unavailable' })).toBeVisible();
  await expect(page.getByText(/Supabase|provider|service key/i)).toHaveCount(0);
});

test('redirects the lowercase Identity alias to the uppercase canonical route', async ({ page }) => {
  await page.goto('/os/identity');

  await expect(page).toHaveURL(/\/OS\/identity$/);
  await expect(page.getByRole('heading', { name: 'Sign-in unavailable' })).toBeVisible();
});
