import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPreset,
  calculateScreen,
  createScenarioCsv,
  makeSensitivityTable,
} from './plasticPyrolysisCalculator.mjs';

const baselineInputs = Object.freeze({
  annualFeedstockTonnes: '1000',
  feedstockCostPerTonne: '2000',
  gateFeePerTonne: '2000',
  saleableYieldPercent: '50',
  realizedPricePerTonne: '60000',
  variableProcessingCostPerTonne: '5000',
  environmentalSafetyCostPerTonne: '1000',
  annualFixedOperatingCosts: '1000000',
  installedCapex: '10000000',
});

function closeTo(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
}

test('baseline preset preserves all user-entered values and baseline screening is reconciled', () => {
  const inputs = applyPreset(baselineInputs, 'baseline');
  assert.deepEqual(inputs, baselineInputs);

  const results = calculateScreen(inputs);
  assert.equal(results.status, 'ready');
  assert.equal(results.saleableOutputTonnes, 500);
  assert.equal(results.productSales, 30_000_000);
  assert.equal(results.gateFeeReceipts, 2_000_000);
  assert.equal(results.totalRevenue, 32_000_000);
  assert.equal(results.operatingCosts, 9_000_000);
  assert.equal(results.operatingSurplus, 23_000_000);
  assert.equal(results.breakEvenProductPrice, 14_000);
  closeTo(results.simplePaybackYears, 10_000_000 / 23_000_000);
});

test('conservative preset applies its documented adjustments and recalculates payback', () => {
  const inputs = applyPreset(baselineInputs, 'conservative');
  assert.deepEqual(inputs, {
    annualFeedstockTonnes: '850',
    feedstockCostPerTonne: '2200',
    gateFeePerTonne: '1000',
    saleableYieldPercent: '45',
    realizedPricePerTonne: '51000',
    variableProcessingCostPerTonne: '5750',
    environmentalSafetyCostPerTonne: '1150',
    annualFixedOperatingCosts: '1100000',
    installedCapex: '12000000',
  });

  const results = calculateScreen(inputs);
  assert.equal(results.saleableOutputTonnes, 382.5);
  assert.equal(results.productSales, 19_507_500);
  assert.equal(results.gateFeeReceipts, 850_000);
  assert.equal(results.totalRevenue, 20_357_500);
  assert.equal(results.feedstockCost, 1_870_000);
  assert.equal(results.variableProcessingCost, 4_887_500);
  assert.equal(results.environmentalSafetyCost, 977_500);
  assert.equal(results.annualFixedOperatingCosts, 1_100_000);
  assert.equal(results.operatingCosts, 8_835_000);
  assert.equal(results.operatingSurplus, 11_522_500);
  closeTo(results.simplePaybackYears, 12_000_000 / 11_522_500);
});

test('optimistic preset applies its documented adjustments and recalculates payback', () => {
  const inputs = applyPreset(baselineInputs, 'optimistic');
  assert.deepEqual(inputs, {
    annualFeedstockTonnes: '1100',
    feedstockCostPerTonne: '1900',
    gateFeePerTonne: '2500',
    saleableYieldPercent: '55',
    realizedPricePerTonne: '69000',
    variableProcessingCostPerTonne: '4500',
    environmentalSafetyCostPerTonne: '900',
    annualFixedOperatingCosts: '950000',
    installedCapex: '9000000',
  });

  const results = calculateScreen(inputs);
  assert.equal(results.saleableOutputTonnes, 605);
  assert.equal(results.productSales, 41_745_000);
  assert.equal(results.gateFeeReceipts, 2_750_000);
  assert.equal(results.totalRevenue, 44_495_000);
  assert.equal(results.operatingCosts, 8_980_000);
  assert.equal(results.operatingSurplus, 35_515_000);
  closeTo(results.simplePaybackYears, 9_000_000 / 35_515_000);
});

test('preset application clamps yield and leaves empty fields empty without mutating the baseline', () => {
  const sparse = Object.freeze({
    ...baselineInputs,
    saleableYieldPercent: '98',
    gateFeePerTonne: '',
  });
  const optimistic = applyPreset(sparse, 'optimistic');
  const conservative = applyPreset({ ...sparse, saleableYieldPercent: '4' }, 'conservative');

  assert.equal(optimistic.saleableYieldPercent, '100');
  assert.equal(optimistic.gateFeePerTonne, '');
  assert.equal(conservative.saleableYieldPercent, '0');
  assert.equal(sparse.saleableYieldPercent, '98');
  assert.equal(sparse.gateFeePerTonne, '');
});

test('screening validates incomplete and invalid input cases', () => {
  assert.deepEqual(calculateScreen({ annualFeedstockTonnes: '' }), { status: 'incomplete' });
  assert.equal(calculateScreen({ ...baselineInputs, annualFeedstockTonnes: '0' }).status, 'invalid');
  assert.equal(calculateScreen({ ...baselineInputs, saleableYieldPercent: '101' }).status, 'invalid');
  assert.throws(() => applyPreset(baselineInputs, 'unknown'), RangeError);
});

test('sensitivity table varies only CAPEX and gate fee and returns a 3 by 3 payback grid', () => {
  const scenario = applyPreset(baselineInputs, 'conservative');
  const table = makeSensitivityTable(scenario, 20, 1000);

  assert.deepEqual(table.capexValues, [9_600_000, 12_000_000, 14_400_000]);
  assert.deepEqual(table.gateFeeValues, [0, 1000, 2000]);
  assert.equal(table.cells.length, 3);
  assert.ok(table.cells.every((row) => row.length === 3));
  closeTo(table.cells[1][1].simplePaybackYears, calculateScreen(scenario).simplePaybackYears);
  assert.ok(table.cells[0][0].simplePaybackYears < table.cells[2][2].simplePaybackYears);
  assert.equal(scenario.gateFeePerTonne, '1000');
  assert.equal(scenario.installedCapex, '12000000');
});

test('CSV contains baseline assumptions, adjusted scenario inputs, outputs and sensitivity results', () => {
  const scenarioInputs = applyPreset(baselineInputs, 'conservative');
  const results = calculateScreen(scenarioInputs);
  const sensitivityTable = makeSensitivityTable(scenarioInputs, 20, 1000);
  const csv = createScenarioCsv({
    baselineInputs,
    scenarioInputs,
    results,
    presetId: 'conservative',
    sensitivityTable,
    exportedAt: '2026-12-21T11:00:00.000Z',
  });

  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"Selected scenario","Conservative"'));
  assert.ok(csv.includes('"Annual feedstock processed","1000","tonnes / year"'));
  assert.ok(csv.includes('"Annual feedstock processed","850","tonnes / year"'));
  assert.ok(csv.includes('"Operating surplus before exclusions","11522500","KES / year"'));
  assert.ok(csv.includes('"Simple payback sensitivity (years)"'));
  assert.ok(csv.includes('"CAPEX base · KES 12,000,000"'));
  assert.ok(csv.includes('"Gate fee lower · KES 0 / input tonne"'));
  assert.ok(csv.includes('"Exported at (UTC)","2026-12-21T11:00:00.000Z"'));
});

test('CSV escapes quotes and commas in a field and rejects incomplete results', () => {
  const scenarioInputs = applyPreset(baselineInputs, 'baseline');
  const results = calculateScreen(scenarioInputs);
  const csv = createScenarioCsv({
    baselineInputs,
    scenarioInputs,
    results,
    presetId: 'baseline',
    exportedAt: 'QA "case", generated locally',
  });

  assert.ok(csv.includes('"Exported at (UTC)","QA ""case"", generated locally"'));
  assert.ok(!csv.includes('"Simple payback sensitivity (years)"'));
  assert.throws(() => createScenarioCsv({
    baselineInputs,
    scenarioInputs,
    results: { status: 'incomplete' },
    presetId: 'baseline',
  }), TypeError);
});
