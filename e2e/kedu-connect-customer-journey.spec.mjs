import { test, expect } from '@playwright/test';

const paymentId = '11111111-1111-4111-8111-111111111111';
const pollToken = 'a'.repeat(48);
const packageList = {
  configured: true,
  packages: [{
    id: 'package-voi-30m',
    name: '30-minute pass',
    service_type: 'hotspot',
    price_kes: 10,
    duration_minutes: 30,
    download_mbps: 10,
    upload_mbps: 10,
    location: { id: 'location-voi', slug: 'voi', name: 'Voi', ssid: 'Voi Connect' },
  }],
};

async function mockPackages(page) {
  await page.route('**/api/connect/packages', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(packageList),
  }));
}

async function selectOfferAndSubmit(page) {
  await page.getByLabel('M-PESA mobile number').fill('0712 345 678');
  await page.getByRole('button', { name: /30-minute pass/i }).click();
  await page.getByRole('button', { name: /continue to m-pesa/i }).click();
}

test('shows approved guide rates as previews when the site is not purchasable', async ({ page }) => {
  await page.route('**/api/connect/packages', (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ configured: false, packages: [], message: 'Kedu Connect is preparing its service catalogue.' }),
  }));

  await page.goto('/communication/portal?site=voi&ssid=Voi%20Connect');

  await expect(page.getByText('Online purchases are not open at Voi yet.', { exact: true })).toBeVisible();
  await expect(page.getByText('KSh 10', { exact: true })).toBeVisible();
  await expect(page.getByText('KSh 40', { exact: true })).toBeVisible();
  await expect(page.getByText('KSh 700', { exact: true })).toBeVisible();
  await expect(page.getByText('30 minutes · 10 Mbps', { exact: true })).toBeVisible();
  await expect(page.getByText('Taveta', { exact: true }).last()).toBeVisible();
  await expect(page.getByText('Wundanyi', { exact: true }).last()).toBeVisible();
  await expect(page.getByText('Voi', { exact: true }).last()).toBeVisible();
  await expect(page.getByText('Mwatate', { exact: true }).last()).toBeVisible();
  await expect(page.getByRole('button', { name: /continue to m-pesa/i })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /try the simulated customer journey/i })).toHaveAttribute('href', '/communication/demo-hotspot');
});

test('keeps the Voi portal within a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/api/connect/packages', (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ configured: false, packages: [], message: 'Kedu Connect is preparing its service catalogue.' }),
  }));

  await page.goto('/communication/portal?site=voi&ssid=Voi%20Connect');
  await expect(page.getByRole('heading', { name: 'Choose your internet pass' })).toBeVisible();
  const width = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  expect(width.documentWidth).toBeLessThanOrEqual(width.viewportWidth);
});

test('completes a mocked Voi purchase journey and restores a pending request after reload', async ({ page }) => {
  await mockPackages(page);
  let checkoutCalls = 0;
  let statusCalls = 0;
  let allowActivation = false;

  await page.route('**/api/connect/checkout', async (route) => {
    checkoutCalls += 1;
    const body = route.request().postDataJSON();
    expect(body.phone).toBe('254712345678');
    expect(body.packageId).toBe('package-voi-30m');
    expect(body.locationId).toBe('location-voi');
    expect(body).not.toHaveProperty('amount');
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({ paymentId, pollToken, status: 'stk_pending', message: 'Check your phone and approve the M-PESA request.' }),
    });
  });

  await page.route('**/api/connect/status/**', async (route) => {
    statusCalls += 1;
    const payload = !allowActivation
      ? { status: 'stk_pending', message: 'Approve the M-PESA request on your phone.' }
      : { status: 'active', amountKes: 10, receipt: 'TEST123ABC', packageName: '30-minute pass', locationName: 'Voi', ssid: 'Voi Connect', message: 'Payment verified and internet access activated.' };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(payload) });
  });

  await page.goto('/communication/portal?site=voi&ssid=Voi%20Connect');
  await selectOfferAndSubmit(page);
  await expect(page.getByRole('heading', { name: 'Approve the prompt on your phone.' })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByText(/never ask you to enter your PIN on this page/i)).toBeVisible();
  await expect.poll(async () => page.evaluate(() => window.sessionStorage.getItem('kedu-connect-pending-payment'))).toBeTruthy();

  allowActivation = true;
  await page.reload();
  await expect(page.getByRole('heading', { name: 'You’re connected.' })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('TEST123ABC')).toBeVisible();
  expect(checkoutCalls).toBe(1);
  expect(statusCalls).toBeGreaterThanOrEqual(2);
});

test('does not offer another payment after a review-required result', async ({ page }) => {
  await mockPackages(page);
  await page.route('**/api/connect/checkout', (route) => route.fulfill({
    status: 202,
    contentType: 'application/json',
    body: JSON.stringify({ paymentId, pollToken, status: 'stk_pending', message: 'Check your phone.' }),
  }));
  await page.route('**/api/connect/status/**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ status: 'review_required', message: 'This request needs staff review. Do not pay again.' }),
  }));

  await page.goto('/communication/portal?site=voi&ssid=Voi%20Connect');
  await selectOfferAndSubmit(page);

  await expect(page.getByRole('heading', { name: 'Please don’t pay again.' })).toBeVisible();
  await expect(page.getByText(/share reference/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /return to available packages/i })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '0115 036 535', exact: true })).toHaveAttribute('href', 'tel:+254115036535');
});
