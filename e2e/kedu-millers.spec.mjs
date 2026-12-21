import { test, expect } from '@playwright/test';

test('captures a customer-specified milling brief as a page-session preview only', async ({ page }) => {
  await page.goto('/businesses/kedu-millers#millers-service-preview');
  await expect(page.getByRole('heading', { name: 'Preview a production brief.' })).toBeVisible();

  await page.getByLabel('Grain type').selectOption('Customer-specified blend');
  await page.getByLabel('Intended use').selectOption('Porridge flour concept');
  await page.getByLabel('Sample batch size').selectOption('50 kg');
  await page.getByLabel('Pack format').selectOption('5 kg bags');
  await page.getByLabel('Product or milling notes').fill('Sample test preference: finely sifted');
  await page.getByRole('button', { name: 'Create sample brief preview' }).click();

  const preview = page.getByRole('status').filter({ hasText: 'Demo brief preview created' });
  await expect(preview).toContainText('KDM-DEMO-');
  await expect(preview).toContainText('Customer-specified blend · Porridge flour concept');
  await expect(preview).toContainText('50 kg · 5 kg bags');
  await expect(preview).toContainText('This is not a production order or confirmed appointment.');
  await expect(preview).toContainText('Nothing was submitted, scheduled, saved to Kedu systems or charged.');
});

test('renders the Millers route at a mobile viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/businesses/kedu-millers');
  await expect(page.getByRole('heading', { name: 'Grain into flour. Oilseeds into oil.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore flour, oils & milling' })).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasHorizontalOverflow).toBe(false);
});

test('simulates a Millers delivery order without payment and exposes demo tracking', async ({ page }) => {
  await page.goto('/businesses/kedu-millers#millers-catalogue');
  await expect(page.getByRole('heading', { name: 'Explore sample flour, oils & milling' })).toBeVisible();
  await expect(page.getByText('Demo maize flour for ugali', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Sign in to add to demo cart' }).first().click();
  const signInDialog = page.getByRole('dialog', { name: 'Sign in to continue' });
  await signInDialog.getByRole('button', { name: 'Continue with demo customer account' }).click();
  await expect(page.getByText('Demo customer signed in')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to demo cart' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Add to demo cart' }).first().click();
  await expect(page.getByRole('status')).toContainText('added to the demo cart');

  await page.getByRole('button', { name: 'Continue to demo checkout' }).click();
  const checkout = page.getByRole('dialog', { name: 'Review your demo order' });
  await expect(checkout).toContainText('M-PESA SIMULATION');
  await expect(checkout).toContainText('This demo sends no STK prompt, collects no PIN and charges nothing.');
  await expect(checkout.getByText('Kedu Millers product dispatch → Kedu Logistics delivery')).toBeVisible();
  await checkout.getByLabel('Demo delivery location').fill('Sample area only');
  await checkout.getByRole('button', { name: 'Simulate demo payment — no charge' }).click();

  const receipt = page.getByRole('dialog', { name: 'Demo reference created' });
  await expect(receipt).toContainText('SIMULATION COMPLETE · NOTHING WAS CHARGED');
  await expect(receipt).toContainText('KD-DEMO-');
  await expect(receipt).toContainText('Kedu Millers dispatch → Kedu Logistics handoff · simulated only');
  await receipt.getByRole('button', { name: 'Return to demo storefront' }).click();

  const tracking = page.getByRole('heading', { name: 'From Millers dispatch to customer handoff.' });
  await expect(tracking).toBeVisible();
  await expect(page.getByText('DEMO ORDER REFERENCE')).toBeVisible();
  await expect(page.getByText('KEDU LOGISTICS SAMPLE CODE')).toBeVisible();
});
