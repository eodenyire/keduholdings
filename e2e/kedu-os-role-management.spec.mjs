import { test, expect } from '@playwright/test';

test('demo administrator can manage fictional roles and scopes without creating real accounts', async ({ page }) => {
  await page.goto('/os/login');
  await page.getByRole('button', { name: 'Enter as Platform administrator' }).click();
  await expect(page).toHaveURL('/os/admin');

  const cashierRole = page.getByLabel('Role for Demo cashier');
  const cashierScope = page.getByLabel('Scope for Demo cashier');
  await cashierRole.selectOption('Auditor');
  await cashierScope.selectOption('Swahili Threads · Taveta');
  await expect(page.getByText('Scope for Demo cashier changed to Swahili Threads · Taveta.', { exact: true })).toBeVisible();

  await page.getByLabel('New demo identity name').fill('Demo procurement reviewer');
  await page.getByLabel('New demo identity role').selectOption('Auditor');
  await page.getByLabel('New demo identity scope').selectOption('Group · Taveta');
  await page.getByRole('button', { name: 'Add to demo register' }).click();
  const invitedRow = page.getByRole('row', { name: /Demo procurement reviewer/ });
  await expect(invitedRow).toContainText('Invitation pending');
  await expect(invitedRow.getByLabel('Role for Demo procurement reviewer')).toHaveValue('Auditor');
  await expect(page.getByText('No email is collected or sent.', { exact: false })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Role for Demo cashier')).toHaveValue('Auditor');
  await expect(page.getByLabel('Scope for Demo cashier')).toHaveValue('Swahili Threads · Taveta');
  await expect(page.getByRole('row', { name: /Demo procurement reviewer/ })).toContainText('Invitation pending');

  await page.getByRole('button', { name: 'Suspend' }).first().click();
  await expect(page.getByText('Demo shop manager suspended in demo.', { exact: true })).toBeVisible();
  await expect(page.getByRole('row', { name: /Demo shop manager/ })).toContainText('Suspended');
});
