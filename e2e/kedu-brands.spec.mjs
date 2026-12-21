import { test, expect } from '@playwright/test';

test('shows Kedu Brands services, disclosed guide prices and illustrative portfolio concepts', async ({ page }) => {
  await page.goto('/businesses/kedu-brands');

  await expect(page.getByRole('heading', { name: 'Kedu Brands', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Put your name to work.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start with a guide. Finish with a clear quote.' })).toBeVisible();
  await expect(page.getByText('KES 700–1,200', { exact: true })).toBeVisible();
  await expect(page.getByText('KES 600–900', { exact: true })).toBeVisible();
  await expect(page.getByText('not completed Kedu client work', { exact: false })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Staff apparel concept' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Prepare WhatsApp quote request' })).toBeVisible();
});

test('renders the branding and pricing guide on mobile without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/businesses/kedu-brands');

  await expect(page.getByRole('heading', { name: 'Kedu Brands', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tell us what you have in mind.' })).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasHorizontalOverflow).toBe(false);
});
