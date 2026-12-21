import { test, expect } from '@playwright/test';

function localDatePlusDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

test('shows illustrative campaign tiers and concept-only portfolio', async ({ page }) => {
  await page.goto('/businesses/kedu-adverts');

  await expect(page.getByRole('heading', { name: 'Kedu Adverts', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Make the message travel further.' })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Illustrative Kedu Adverts campaign tier guide' })).toBeVisible();
  await expect(page.getByText('KES 8,000–15,000', { exact: true })).toBeVisible();
  await expect(page.getByText('KES 25,000–45,000', { exact: true })).toBeVisible();
  await expect(page.getByText('From KES 60,000', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Local launch creative' })).toBeVisible();
  await expect(page.getByText(/not a verified client campaign/i)).toBeVisible();
  await expect(page.getByText(/sample prices only/i)).toBeVisible();
});

test('validates consultation booking details and prepares a WhatsApp draft without sending it', async ({ page }) => {
  await page.goto('/businesses/kedu-adverts#adverts-inquiry');

  await page.getByLabel('Request type').selectOption('consultation');
  const dateField = page.getByLabel(/Preferred date/);
  await expect(dateField).toHaveAttribute('required', '');
  await page.getByLabel('Your name').fill('Amina Mwende');
  await page.getByLabel('Phone number').fill('0712345678');
  await page.getByLabel('Preferred date').fill(localDatePlusDays(7));
  await page.getByLabel('Campaign brief').fill('Plan a community launch campaign in Taveta for a new service.');
  await page.getByRole('button', { name: 'Prepare booking request' }).click();

  await expect(page.getByRole('status')).toContainText('Request prepared.');
  const draft = page.getByRole('link', { name: 'Review and send in WhatsApp' });
  await expect(draft).toHaveAttribute('href', /^https:\/\/wa\.me\/254115036535\?text=/);
  const href = await draft.getAttribute('href');
  const message = new URL(href).searchParams.get('text');
  expect(message).toContain('Consultation booking request');
  expect(message).toContain('Amina Mwende');
  expect(message).toContain('0712345678');
  expect(message).toContain('I understand this is a request only');
});

test('supports starting an order brief and keeps the request form free of payment claims', async ({ page }) => {
  await page.goto('/businesses/kedu-adverts#adverts-inquiry');

  await page.getByLabel('Request type').selectOption('order');
  await page.getByLabel('Your name').fill('Moses Mwangangi');
  await page.getByLabel('Phone number').fill('0115036535');
  await page.getByLabel('Service or package').selectOption('Outdoor or media placement');
  await page.getByLabel('Campaign brief').fill('I need an outdoor awareness campaign concept for a Taveta launch.');
  await page.getByRole('button', { name: 'Prepare order request' }).click();

  await expect(page.getByRole('status')).toContainText('Request prepared.');
  const draft = page.getByRole('link', { name: 'Review and send in WhatsApp' });
  const message = new URL(await draft.getAttribute('href')).searchParams.get('text');
  expect(message).toContain('Advertising order brief');
  expect(message).toContain('Outdoor or media placement');
  await expect(page.getByText(/does not confirm an order, payment or booking/i)).toBeVisible();
});

test('rejects whitespace-only names and campaign briefs', async ({ page }) => {
  await page.goto('/businesses/kedu-adverts#adverts-inquiry');

  await page.getByLabel('Your name').fill('   ');
  await page.getByLabel('Phone number').fill('0712345678');
  await page.getByLabel('Campaign brief').fill('A valid campaign brief for testing.');
  await page.getByRole('button', { name: 'Prepare quote request' }).click();
  await expect(page.locator('form [role="alert"]')).toContainText('at least two non-space characters');
  await expect(page.getByRole('link', { name: 'Review and send in WhatsApp' })).toHaveCount(0);

  await page.getByLabel('Your name').fill('Amina Mwende');
  await page.getByLabel('Campaign brief').fill('                    ');
  await page.getByRole('button', { name: 'Prepare quote request' }).click();
  await expect(page.locator('form [role="alert"]')).toContainText('at least 12 non-space characters');
  await expect(page.getByRole('link', { name: 'Review and send in WhatsApp' })).toHaveCount(0);
});

test('clears an old WhatsApp draft when a portfolio idea changes the service', async ({ page }) => {
  await page.goto('/businesses/kedu-adverts#adverts-inquiry');

  await page.getByLabel('Your name').fill('Amina Mwende');
  await page.getByLabel('Phone number').fill('0712345678');
  await page.getByLabel('Campaign brief').fill('Please prepare a social launch campaign for Taveta.');
  await page.getByRole('button', { name: 'Prepare quote request' }).click();
  await expect(page.getByRole('status')).toContainText('Request prepared.');

  await page.getByRole('link', { name: 'Discuss a similar idea' }).first().click();

  await expect(page.getByLabel('Service or package')).toHaveValue('Local launch creative');
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Review and send in WhatsApp' })).toHaveCount(0);
});

test('keeps the Adverts experience usable on narrow mobile screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/businesses/kedu-adverts');

  await expect(page.getByRole('heading', { name: 'Kedu Adverts', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Put a brief in motion.' })).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasHorizontalOverflow).toBe(false);
});
