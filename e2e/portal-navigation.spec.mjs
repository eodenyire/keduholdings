import { test, expect } from '@playwright/test';

test('initializes the captive portal from the requested location and SSID', async ({ page }) => {
  await page.goto('/communication/portal?site=voi&ssid=Voi%20Connect');

  await expect(page.getByLabel('Location')).toHaveValue('voi');
  await expect(page.getByText('Voi Connect', { exact: true })).toBeVisible();
});

test('signs out of the OS demo through internal route navigation', async ({ page }) => {
  await page.goto('/os/login');
  await page.getByRole('button', { name: /^Enter as/ }).first().click();
  await expect(page).toHaveURL(/\/os\/[^/]+$/);

  await page.getByRole('button', { name: 'Exit' }).click();
  await expect(page).toHaveURL(/\/os\/?$/);
});
