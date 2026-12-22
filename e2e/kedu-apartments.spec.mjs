import { expect, test } from '@playwright/test';

test.describe('Kedu Apartments property experience', () => {
  test('guests can browse and open a WhatsApp interest request without signing in', async ({ page }) => {
    await page.goto('/businesses/kedu-apartments');
    await expect(page.getByRole('heading', { name: /A simple room/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Find your place in Taveta.' })).toBeVisible();
    await expect(page.getByText('Studio bedsitters · Taveta Town')).toBeVisible();
    await expect(page.getByText('KSh 4,500', { exact: true })).toBeVisible();
    await expect(page.getByText('Near Jesus Witness in Malukiloriti B', { exact: true })).toBeVisible();
    await expect(page.getByText('Solar-powered lights', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Show Room in daylight' }).click();
    await expect(page.getByRole('img', { name: /Illustrative tidy single room/i })).toBeVisible();

    await page.getByRole('button', { name: 'Register interest' }).first().click();
    await expect(page.getByRole('heading', { name: 'Tell Kedu you’re interested' })).toBeVisible();
    await page.getByLabel('Your name').fill('Test Guest');
    await page.getByLabel('Phone number').fill('+254700000000');
    await page.getByLabel(/I agree to open WhatsApp/i).check();
    await page.evaluate(() => {
      window.__openedWhatsApp = '';
      window.open = (url) => { window.__openedWhatsApp = url; return null; };
    });
    await page.getByRole('button', { name: 'Open WhatsApp message' }).click();
    await expect(page.locator('[role="status"]').filter({ hasText: 'WhatsApp opened with your message' })).toBeVisible();
    const openedUrl = await page.evaluate(() => window.__openedWhatsApp);
    expect(openedUrl).toContain('wa.me/254115036535');
    expect(decodeURIComponent(openedUrl)).toContain('Test Guest');
  });

  test('booking requires sign-in then previews confirmation, a slip, payment and invoice/receipt', async ({ page }) => {
    await page.goto('/businesses/kedu-apartments');
    await page.getByRole('button', { name: 'Book a room' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in to book' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue with demo account' }).click();

    await expect(page.getByRole('heading', { name: 'Review your room request' })).toBeVisible();
    await expect(page.getByText('KSh 1,200', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Request booking confirmation' }).click();
    await expect(page.getByText('Awaiting Kedu confirmation', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Simulate Kedu confirmation' }).click();
    await expect(page.getByText('BOOKING SLIP · DEMO')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Print booking slip' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue to payment step' }).click();
    await page.getByRole('button', { name: 'Simulate successful payment' }).click();

    await expect(page.getByText('INVOICE & RECEIPT · DEMO')).toBeVisible();
    await expect(page.getByText('Simulated · no charge')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Print invoice & receipt' })).toBeVisible();
  });
});
