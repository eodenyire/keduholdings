export const fields = [
  {
    name: 'annualFeedstockTonnes',
    label: 'Annual feedstock processed',
    unit: 'tonnes / year',
    help: 'Enter expected tonnes actually processed, not nameplate capacity.',
  },
  {
    name: 'feedstockCostPerTonne',
    label: 'Delivered feedstock cost',
    unit: 'KES / input tonne',
    help: 'Include purchase, collection, sorting and delivery costs where applicable.',
  },
  {
    name: 'gateFeePerTonne',
    label: 'Gate-fee receipt',
    unit: 'KES / input tonne',
    help: 'Use 0 unless a fee received by the operator is supported by a credible agreement.',
  },
  {
    name: 'saleableYieldPercent',
    label: 'Saleable output yield',
    unit: '% of input mass',
    help: 'Your scenario assumption only; no Kedu yield has been measured or confirmed.',
    max: 100,
  },
  {
    name: 'realizedPricePerTonne',
    label: 'Net realized product price',
    unit: 'KES / saleable output tonne',
    help: 'Use a sourced or contracted net price; do not treat an asking price as a sale.',
  },
  {
    name: 'variableProcessingCostPerTonne',
    label: 'Variable processing cost',
    unit: 'KES / input tonne',
    help: 'Include power, labor, maintenance, consumables and transport; avoid double counting.',
  },
  {
    name: 'environmentalSafetyCostPerTonne',
    label: 'Environmental, residue & safety cost',
    unit: 'KES / input tonne',
    help: 'Include monitoring, control, testing, residue handling and safety costs using sourced estimates.',
  },
  {
    name: 'annualFixedOperatingCosts',
    label: 'Annual fixed operating costs',
    unit: 'KES / year',
    help: 'Include fixed staff, site, insurance, administration and recurring service costs.',
  },
  {
    name: 'installedCapex',
    label: 'Installed project CAPEX',
    unit: 'KES total',
    help: 'Use a sourced project estimate including site, equipment, installation and controls.',
  },
];

export const presetScenarios = {
  conservative: {
    label: 'Conservative',
    short: 'Lower throughput and sales; higher costs and CAPEX.',
    details: 'Illustrative overlay: throughput −15%; feedstock cost +10%; gate-fee receipt −50%; saleable yield −5 percentage points; product price −15%; variable and environmental/safety costs +15%; fixed costs +10%; CAPEX +20%.',
    factors: {
      annualFeedstockTonnes: .85,
      feedstockCostPerTonne: 1.10,
      gateFeePerTonne: .50,
      saleableYieldPercent: -5,
      realizedPricePerTonne: .85,
      variableProcessingCostPerTonne: 1.15,
      environmentalSafetyCostPerTonne: 1.15,
      annualFixedOperatingCosts: 1.10,
      installedCapex: 1.20,
    },
  },
  baseline: {
    label: 'Baseline',
    short: 'Uses your entered assumptions unchanged.',
    details: 'No adjustments are applied. This is the user-entered baseline scenario.',
    factors: {},
  },
  optimistic: {
    label: 'Optimistic',
    short: 'Higher throughput and sales; lower costs and CAPEX.',
    details: 'Illustrative overlay: throughput +10%; feedstock cost −5%; gate-fee receipt +25%; saleable yield +5 percentage points; product price +15%; variable and environmental/safety costs −10%; fixed costs −5%; CAPEX −10%.',
    factors: {
      annualFeedstockTonnes: 1.10,
      feedstockCostPerTonne: .95,
      gateFeePerTonne: 1.25,
      saleableYieldPercent: 5,
      realizedPricePerTonne: 1.15,
      variableProcessingCostPerTonne: .90,
      environmentalSafetyCostPerTonne: .90,
      annualFixedOperatingCosts: .95,
      installedCapex: .90,
    },
  },
};

export const presetOrder = ['conservative', 'baseline', 'optimistic'];

const kesFormat = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 });

function formatKes(value) {
  return `KES ${kesFormat.format(value)}`;
}

function csvCell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

export function applyPreset(inputs, presetId) {
  const preset = presetScenarios[presetId];
  if (!preset) throw new RangeError(`Unknown pyrolysis scenario preset: ${presetId}`);

  const adjusted = { ...inputs };
  Object.entries(preset.factors).forEach(([name, adjustment]) => {
    if (inputs[name] === '') return;
    const value = Number(inputs[name]);
    const adjustedValue = name === 'saleableYieldPercent'
      ? Math.min(100, Math.max(0, value + adjustment))
      : Math.max(0, value * adjustment);
    adjusted[name] = String(adjustedValue);
  });
  return adjusted;
}

export function calculateScreen(inputs) {
  if (fields.some(({ name }) => inputs[name] === '')) {
    return { status: 'incomplete' };
  }

  const values = Object.fromEntries(fields.map(({ name }) => [name, Number(inputs[name])]));
  if (Object.values(values).some((value) => !Number.isFinite(value) || value < 0)
      || values.annualFeedstockTonnes <= 0
      || values.installedCapex <= 0
      || values.saleableYieldPercent > 100) {
    return { status: 'invalid' };
  }

  const saleableOutputTonnes = values.annualFeedstockTonnes * values.saleableYieldPercent / 100;
  const productSales = saleableOutputTonnes * values.realizedPricePerTonne;
  const gateFeeReceipts = values.annualFeedstockTonnes * values.gateFeePerTonne;
  const feedstockCost = values.annualFeedstockTonnes * values.feedstockCostPerTonne;
  const variableProcessingCost = values.annualFeedstockTonnes * values.variableProcessingCostPerTonne;
  const environmentalSafetyCost = values.annualFeedstockTonnes * values.environmentalSafetyCostPerTonne;
  const annualFixedOperatingCosts = values.annualFixedOperatingCosts;
  const operatingCosts = feedstockCost + variableProcessingCost + environmentalSafetyCost + annualFixedOperatingCosts;
  const totalRevenue = productSales + gateFeeReceipts;
  const operatingSurplus = totalRevenue - operatingCosts;
  const breakEvenProductPrice = saleableOutputTonnes > 0
    ? (operatingCosts - gateFeeReceipts) / saleableOutputTonnes
    : null;
  const simplePaybackYears = operatingSurplus > 0 ? values.installedCapex / operatingSurplus : null;
  const calculatedValues = [
    saleableOutputTonnes, productSales, gateFeeReceipts, feedstockCost,
    variableProcessingCost, environmentalSafetyCost, operatingCosts,
    totalRevenue, operatingSurplus, breakEvenProductPrice, simplePaybackYears,
  ].filter((value) => value !== null);

  if (calculatedValues.some((value) => !Number.isFinite(value))) {
    return { status: 'invalid' };
  }

  return {
    status: 'ready',
    saleableOutputTonnes,
    productSales,
    gateFeeReceipts,
    feedstockCost,
    variableProcessingCost,
    environmentalSafetyCost,
    annualFixedOperatingCosts,
    totalRevenue,
    operatingCosts,
    operatingSurplus,
    breakEvenProductPrice,
    simplePaybackYears,
  };
}

export function makeSensitivityTable(scenarioInputs, capexChangePercent, gateFeeStepPerTonne) {
  const values = Object.fromEntries(fields.map(({ name }) => [name, Number(scenarioInputs[name])]));
  const capexFactors = [1 - capexChangePercent / 100, 1, 1 + capexChangePercent / 100];
  const gateFeeValues = [
    Math.max(0, values.gateFeePerTonne - gateFeeStepPerTonne),
    values.gateFeePerTonne,
    values.gateFeePerTonne + gateFeeStepPerTonne,
  ];
  const capexValues = capexFactors.map((factor) => values.installedCapex * factor);
  const cells = gateFeeValues.map((gateFeePerTonne) => capexValues.map((installedCapex) => {
    const result = calculateScreen({
      ...scenarioInputs,
      gateFeePerTonne: String(gateFeePerTonne),
      installedCapex: String(installedCapex),
    });
    return result.status === 'ready' ? result : null;
  }));

  return {
    capexChangePercent,
    gateFeeStepPerTonne,
    capexValues,
    gateFeeValues,
    cells,
  };
}

export function createScenarioCsv({
  baselineInputs,
  scenarioInputs,
  results,
  presetId,
  sensitivityTable = null,
  exportedAt = new Date().toISOString(),
}) {
  if (results?.status !== 'ready') {
    throw new TypeError('CSV export requires complete, valid screening results.');
  }
  const preset = presetScenarios[presetId];
  if (!preset) throw new RangeError(`Unknown pyrolysis scenario preset: ${presetId}`);

  const rows = [
    ['Kedu Holdings — Plastic Pyrolysis Economic Screening'],
    ['Status', 'Illustrative screening only; not Kedu data, an investment decision or proof of feasibility'],
    ['Selected scenario', preset.label],
    ['Scenario adjustments', preset.details],
    ['Exported at (UTC)', exportedAt],
    [],
    ['Entered baseline assumptions', 'Value', 'Unit'],
    ...fields.map(({ name, label, unit }) => [label, baselineInputs[name], unit]),
    [],
    ['Assumptions used for selected scenario', 'Value', 'Unit'],
    ...fields.map(({ name, label, unit }) => [label, scenarioInputs[name], unit]),
    [],
    ['Screening output', 'Value', 'Unit'],
    ['Saleable output', results.saleableOutputTonnes, 'tonnes / year'],
    ['Product sales', results.productSales, 'KES / year'],
    ['Gate-fee receipts', results.gateFeeReceipts, 'KES / year'],
    ['Total revenue', results.totalRevenue, 'KES / year'],
    ['Feedstock cost', results.feedstockCost, 'KES / year'],
    ['Variable processing cost', results.variableProcessingCost, 'KES / year'],
    ['Environmental, residue and safety cost', results.environmentalSafetyCost, 'KES / year'],
    ['Annual fixed operating costs', results.annualFixedOperatingCosts, 'KES / year'],
    ['Stated annual operating costs', results.operatingCosts, 'KES / year'],
    ['Operating surplus before exclusions', results.operatingSurplus, 'KES / year'],
    ['Break-even net product price', results.breakEvenProductPrice ?? 'Not calculable at 0 output', 'KES / output tonne'],
    ['Simple payback at steady state', results.simplePaybackYears ?? 'Not achieved in this case', 'years'],
    [],
    ['Model note', 'Undiscounted steady-state screen; excludes financing, tax, depreciation, working capital, ramp-up, downtime, closure liabilities, contingency and any cost not entered.'],
  ];

  if (sensitivityTable) {
    rows.push(
      [],
      ['Simple payback sensitivity (years)', `CAPEX −${sensitivityTable.capexChangePercent}% · ${formatKes(sensitivityTable.capexValues[0])}`, `CAPEX base · ${formatKes(sensitivityTable.capexValues[1])}`, `CAPEX +${sensitivityTable.capexChangePercent}% · ${formatKes(sensitivityTable.capexValues[2])}`],
      ...sensitivityTable.gateFeeValues.map((gateFee, index) => [
        `Gate fee ${index === 0 ? 'lower' : index === 1 ? 'base' : 'higher'} · ${formatKes(gateFee)} / input tonne`,
        ...sensitivityTable.cells[index].map((cell) => cell?.simplePaybackYears ?? 'Not achieved'),
      ]),
    );
  }

  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}
