import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const baselineInputs = [
  ['Annual feedstock processed', '1000'],
  ['Delivered feedstock cost', '2000'],
  ['Gate-fee receipt', '2000'],
  ['Saleable output yield', '50'],
  ['Net realized product price', '60000'],
  ['Variable processing cost', '5000'],
  ['Environmental, residue & safety cost', '1000'],
  ['Annual fixed operating costs', '1000000'],
  ['Installed project CAPEX', '10000000'],
];

async function openCalculator(page) {
  await page.goto('/businesses/kedu-industries#plastic-pyrolysis-calculator-title');
  await expect(page.getByRole('heading', {
    name: 'Explore the economics with your assumptions.',
  })).toBeVisible();
}

async function enterBaseline(page) {
  for (const [label, value] of baselineInputs) {
    await page.getByLabel(label).fill(value);
  }
}

function resultValue(page, label) {
  return page.getByText(label, { exact: true }).locator('xpath=following-sibling::dd');
}

test('calculator gates incomplete inputs and updates output from the selected preset', async ({ page }) => {
  await openCalculator(page);

  const presetGroup = page.getByRole('group', { name: 'Choose a what-if scenario preset' });
  const conservativePreset = presetGroup.getByRole('button', { name: /^Conservative/ });
  await expect(page.getByText('Enter a complete scenario')).toBeVisible();
  await expect(conservativePreset).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Download scenario CSV' })).toHaveCount(0);

  await enterBaseline(page);
  await expect(conservativePreset).toBeEnabled();
  await expect(resultValue(page, 'Saleable output')).toHaveText('500 t / year');
  await expect(resultValue(page, 'Operating surplus before exclusions')).toHaveText('KES 23,000,000');

  await conservativePreset.click();
  await expect(conservativePreset).toHaveAttribute('aria-pressed', 'true');
  await expect(resultValue(page, 'Operating surplus before exclusions')).toHaveText('KES 11,522,500');
  await expect(page.getByLabel('Annual feedstock processed')).toHaveValue('1000');

  await presetGroup.getByRole('button', { name: /^Baseline/ }).click();
  await expect(resultValue(page, 'Operating surplus before exclusions')).toHaveText('KES 23,000,000');
});

test('downloads the selected scenario CSV with assumptions, outputs, and sensitivity data', async ({ page }) => {
  await openCalculator(page);
  await enterBaseline(page);

  await page.getByLabel('CAPEX sensitivity percentage').fill('20');
  await page.getByLabel('Gate fee sensitivity step in Kenyan shillings per input tonne').fill('1000');
  await page.getByRole('group', { name: 'Choose a what-if scenario preset' })
    .getByRole('button', { name: /^Conservative/ })
    .click();

  const sensitivityTable = page.getByRole('table', {
    name: 'Simple payback at steady state · years',
  });
  await expect(sensitivityTable.locator('tbody tr')).toHaveCount(3);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download scenario CSV' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^kedu-pyrolysis-screen-conservative-\d{4}-\d{2}-\d{2}\.csv$/,
  );

  const csv = await readFile(await download.path(), 'utf8');
  expect(csv.charCodeAt(0)).toBe(0xFEFF);
  expect(csv).toContain('"Selected scenario","Conservative"');
  expect(csv).toContain('"Annual feedstock processed","1000","tonnes / year"');
  expect(csv).toContain('"Annual feedstock processed","850","tonnes / year"');
  expect(csv).toContain('"Operating surplus before exclusions","11522500","KES / year"');
  expect(csv).toContain('"Simple payback sensitivity (years)"');
  expect(csv).toContain('"CAPEX base · KES 12,000,000"');
  expect(csv).toContain('"Gate fee lower · KES 0 / input tonne"');
});
