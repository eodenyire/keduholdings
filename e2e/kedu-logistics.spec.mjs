import { test, expect } from '@playwright/test';

test('shows four vehicle categories, representative images and a quote-only KES rate list', async ({ page }) => {
  await page.goto('/businesses/kedu-logistics');

  await expect(page.getByRole('heading', { name: 'Kedu Logistics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Current KES rates: request a quote.' })).toBeVisible();
  for (const name of ['Tractor with trailer', 'Isuzu FRR', 'Tuk-tuk', 'Double cabin']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  await expect(page.getByText('Quote required', { exact: true })).toHaveCount(4);
  await expect(page.getByText('No approved rate supplied', { exact: true })).toHaveCount(4);
  await expect(page.locator('[class*="vehiclePhoto"] img')).toHaveCount(4);
  const imagesLoaded = await page.locator('[class*="vehiclePhoto"] img').evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0));
  expect(imagesLoaded).toBe(true);
  await expect(page.getByText('Vehicle photos are representative stock images—not photographs of Kedu’s fleet, drivers or operating locations.')).toBeVisible();
});

test('pre-fills a WhatsApp quote request without implying a confirmed booking or payment', async ({ page }) => {
  await page.goto('/businesses/kedu-logistics#logistics-request');

  await page.locator('[name="vehicle"]').selectOption('isuzu-frr');
  await page.locator('[name="name"]').fill('Amina Mwende');
  await page.locator('[name="phone"]').fill('0712345678');
  await page.locator('[name="pickup"]').fill('Chala Town, Taveta');
  await page.locator('[name="destination"]').fill('Voi Town');
  await page.locator('[name="loadDetails"]').fill('General goods, approx. 1 tonne');
  await page.locator('[name="acknowledgement"]').check();

  await page.evaluate(() => {
    window.__openedWhatsAppUrl = null;
    window.open = (url) => { window.__openedWhatsAppUrl = url; return null; };
  });
  await page.getByRole('button', { name: 'Continue to WhatsApp' }).click();
  const requestUrl = await page.evaluate(() => window.__openedWhatsAppUrl);
  expect(requestUrl).toMatch(/^https:\/\/wa\.me\/254115036535\?text=/);
  const message = new URL(requestUrl).searchParams.get('text');
  expect(message).toContain('Vehicle: Isuzu FRR');
  expect(message).toContain('Pickup: Chala Town, Taveta');
  expect(message).toContain('Destination: Voi Town');
  expect(message).toContain('send a written KES quote');
  expect(message).toContain('not a confirmed booking');
  await expect(page.getByRole('status')).toContainText('Review it and press Send there to contact Kedu.');
  await expect(page.getByText('No payment is collected on this page.')).toBeVisible();
});

test('keeps the Logistics page usable at a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/businesses/kedu-logistics');
  await expect(page.getByRole('heading', { name: 'Current KES rates: request a quote.' })).toBeVisible();
  const { pageHasHorizontalOverflow, rateTableRemainsScrollable } = await page.evaluate(() => {
    const tableFrame = document.querySelector('[class*="tableFrame"]');
    return {
      pageHasHorizontalOverflow: document.body.scrollWidth > window.innerWidth,
      rateTableRemainsScrollable: tableFrame.scrollWidth > tableFrame.clientWidth,
    };
  });
  expect(pageHasHorizontalOverflow).toBe(false);
  expect(rateTableRemainsScrollable).toBe(true);
});
