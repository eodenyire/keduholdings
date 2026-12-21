'use client';

import { useMemo, useState } from 'react';
import { Calculator, Download, RotateCcw, ShieldCheck } from 'lucide-react';
import styles from './PlasticPyrolysisCalculator.module.css';

const fields = [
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

const emptyInputs = Object.fromEntries(fields.map(({ name }) => [name, '']));
const emptySensitivity = { capexChangePercent: '', gateFeeStepPerTonne: '' };
const kesFormat = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 });
const tonnesFormat = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 });
const yearFormat = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 });

const presetScenarios = {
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

const presetOrder = ['conservative', 'baseline', 'optimistic'];

function formatKes(value) {
  return `KES ${kesFormat.format(value)}`;
}

function applyPreset(inputs, presetId) {
  const factors = presetScenarios[presetId].factors;
  const adjusted = { ...inputs };

  Object.entries(factors).forEach(([name, adjustment]) => {
    if (inputs[name] === '') return;
    const value = Number(inputs[name]);
    const adjustedValue = name === 'saleableYieldPercent'
      ? Math.min(100, Math.max(0, value + adjustment))
      : Math.max(0, value * adjustment);
    adjusted[name] = String(adjustedValue);
  });

  return adjusted;
}

function calculateScreen(inputs) {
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
  const operatingCosts = feedstockCost + variableProcessingCost + environmentalSafetyCost + values.annualFixedOperatingCosts;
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
    totalRevenue,
    operatingCosts,
    operatingSurplus,
    breakEvenProductPrice,
    simplePaybackYears,
  };
}

function csvCell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

function makeSensitivityTable(scenarioInputs, capexChangePercent, gateFeeStepPerTonne) {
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

export default function PlasticPyrolysisCalculator() {
  const [inputs, setInputs] = useState(emptyInputs);
  const [activePreset, setActivePreset] = useState('baseline');
  const [sensitivitySteps, setSensitivitySteps] = useState(emptySensitivity);
  const baselineResults = useMemo(() => calculateScreen(inputs), [inputs]);
  const scenarioInputs = useMemo(() => applyPreset(inputs, activePreset), [inputs, activePreset]);
  const results = useMemo(() => calculateScreen(scenarioInputs), [scenarioInputs]);
  const capexChangePercent = sensitivitySteps.capexChangePercent === ''
    ? null
    : Number(sensitivitySteps.capexChangePercent);
  const gateFeeStepPerTonne = sensitivitySteps.gateFeeStepPerTonne === ''
    ? null
    : Number(sensitivitySteps.gateFeeStepPerTonne);
  const sensitivityStatus = useMemo(() => {
    if (baselineResults.status !== 'ready') return 'needs-baseline';
    if (capexChangePercent === null || gateFeeStepPerTonne === null) return 'needs-steps';
    if (!Number.isFinite(capexChangePercent) || capexChangePercent <= 0 || capexChangePercent > 90
        || !Number.isFinite(gateFeeStepPerTonne) || gateFeeStepPerTonne <= 0) {
      return 'invalid';
    }
    return 'ready';
  }, [baselineResults.status, capexChangePercent, gateFeeStepPerTonne]);
  const sensitivityTable = useMemo(() => (
    sensitivityStatus === 'ready'
      ? makeSensitivityTable(scenarioInputs, capexChangePercent, gateFeeStepPerTonne)
      : null
  ), [sensitivityStatus, scenarioInputs, capexChangePercent, gateFeeStepPerTonne]);

  function updateInput(event) {
    const { name, value } = event.target;
    setInputs((current) => ({ ...current, [name]: value }));
  }

  function updateSensitivity(event) {
    const { name, value } = event.target;
    setSensitivitySteps((current) => ({ ...current, [name]: value }));
  }

  function clearInputs() {
    setInputs(emptyInputs);
    setActivePreset('baseline');
    setSensitivitySteps(emptySensitivity);
  }

  function downloadCsv() {
    if (results.status !== 'ready') return;

    const rows = [
      ['Kedu Holdings — Plastic Pyrolysis Economic Screening'],
      ['Status', 'Illustrative screening only; not Kedu data, an investment decision or proof of feasibility'],
      ['Selected scenario', presetScenarios[activePreset].label],
      ['Scenario adjustments', presetScenarios[activePreset].details],
      ['Exported at (UTC)', new Date().toISOString()],
      [],
      ['Entered baseline assumptions', 'Value', 'Unit'],
      ...fields.map(({ name, label, unit }) => [label, inputs[name], unit]),
      [],
      ['Assumptions used for selected scenario', 'Value', 'Unit'],
      ...fields.map(({ name, label, unit }) => [label, scenarioInputs[name], unit]),
      [],
      ['Screening output', 'Value', 'Unit'],
      ['Saleable output', results.saleableOutputTonnes, 'tonnes / year'],
      ['Product sales and gate-fee receipts', results.totalRevenue, 'KES / year'],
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

    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
    const blobUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const downloadLink = document.createElement('a');
    downloadLink.href = blobUrl;
    downloadLink.download = `kedu-pyrolysis-screen-${activePreset}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
  }

  return (
    <section className={styles.calculator} aria-labelledby="plastic-pyrolysis-calculator-title">
      <div className={styles.heading}>
        <span className={styles.headingIcon}><Calculator size={21} aria-hidden="true" /></span>
        <div>
          <p className={styles.eyebrow}>PLASTIC PYROLYSIS · EARLY SCREEN ONLY</p>
          <h4 id="plastic-pyrolysis-calculator-title">Explore the economics with your assumptions.</h4>
          <p className={styles.headingText}>This calculator contains no Kedu, supplier, market or plant data. Enter sourced estimates to see a simple steady-state operating screen.</p>
        </div>
      </div>

      <div className={styles.notice} role="note">
        <ShieldCheck size={17} aria-hidden="true" />
        <p><strong>Not an investment decision or proof of feasibility.</strong> A positive result does not establish technical performance, permits, environmental acceptability, customer demand or project viability.</p>
      </div>

      <form className={styles.calculatorGrid} noValidate onSubmit={(event) => event.preventDefault()}>
        <div className={styles.inputPanel}>
          <div className={styles.inputPanelHeading}>
            <div><p className={styles.panelLabel}>USER-ENTERED BASELINE</p><p className={styles.panelHint}>All nine fields are required. Enter 0 only when a cost or receipt is genuinely zero.</p></div>
            <button className={styles.clearButton} type="button" onClick={clearInputs}><RotateCcw size={13} aria-hidden="true" /> Clear</button>
          </div>
          <div className={styles.fieldGrid}>
            {fields.map(({ name, label, unit, help, max }) => {
              const inputId = `pyrolysis-${name}`;
              return (
                <div className={styles.field} key={name}>
                  <div className={styles.fieldHeading}>
                    <label htmlFor={inputId}>{label}</label>
                    <span>{unit}</span>
                  </div>
                  <input
                    id={inputId}
                    name={name}
                    type="number"
                    min="0"
                    max={max}
                    step="any"
                    inputMode="decimal"
                    autoComplete="off"
                    value={inputs[name]}
                    onChange={updateInput}
                    aria-describedby={`${inputId}-help`}
                  />
                  <small id={`${inputId}-help`}>{help}</small>
                </div>
              );
            })}
          </div>
          <p className={styles.inputFootnote}>The input fields remain your baseline. A selected stress preset changes results and exports only; it does not overwrite these values. Inputs are not sent to Kedu and reset when you leave or reload this page.</p>
        </div>

        <div className={styles.resultsPanel} aria-live="polite" aria-atomic="true">
          <p className={styles.resultsLabel}>SCREENING OUTPUT · {presetScenarios[activePreset].label.toUpperCase()}</p>
          {results.status === 'incomplete' && (
            <div className={styles.emptyState}>
              <strong>Enter a complete scenario</strong>
              <p>Results will appear when all fields have values. Use a verified assumption or enter 0 only where appropriate.</p>
            </div>
          )}
          {results.status === 'invalid' && (
            <div className={styles.errorState} role="alert">
              <strong>Check the entered values</strong>
              <p>Annual throughput and CAPEX must be above zero; costs and receipts cannot be negative; yield must be between 0% and 100%.</p>
            </div>
          )}
          {results.status === 'ready' && (
            <>
              <dl className={styles.resultsList}>
                <div><dt>Saleable output</dt><dd>{tonnesFormat.format(results.saleableOutputTonnes)} t / year</dd></div>
                <div><dt>Product sales + gate-fee receipts</dt><dd>{formatKes(results.totalRevenue)}</dd></div>
                <div><dt>Stated annual operating costs</dt><dd>{formatKes(results.operatingCosts)}</dd></div>
                <div className={styles.surplusRow}><dt>Operating surplus before exclusions</dt><dd>{formatKes(results.operatingSurplus)}</dd></div>
                <div><dt>Break-even net product price</dt><dd>{results.breakEvenProductPrice === null ? 'Not calculable at 0 output' : `${formatKes(results.breakEvenProductPrice)} / output tonne`}</dd></div>
                <div><dt>Simple payback at steady state</dt><dd>{results.simplePaybackYears === null ? 'Not achieved in this case' : `${yearFormat.format(results.simplePaybackYears)} years`}</dd></div>
                <div className={styles.resultsSubtext}><dt>Basis</dt><dd>Undiscounted annual screen; not net profit or a forecast.</dd></div>
              </dl>
              <button className={styles.downloadButton} type="button" onClick={downloadCsv}><Download size={14} aria-hidden="true" /> Download scenario CSV</button>
            </>
          )}
        </div>
      </form>

      <div className={styles.presetPanel}>
        <div className={styles.presetHeading}>
          <div><p className={styles.panelLabel}>QUICK STRESS PRESETS</p><h5>Compare a few what-if cases.</h5></div>
          <p>Choose a preset after entering a valid baseline. Adjustments are illustrative overlays, not sourced market forecasts.</p>
        </div>
        <div className={styles.presetChoices} role="group" aria-label="Choose a what-if scenario preset">
          {presetOrder.map((presetId) => {
            const preset = presetScenarios[presetId];
            return (
              <button
                className={`${styles.presetButton} ${activePreset === presetId ? styles.activePreset : ''}`}
                type="button"
                key={presetId}
                aria-pressed={activePreset === presetId}
                disabled={presetId !== 'baseline' && baselineResults.status !== 'ready'}
                onClick={() => setActivePreset(presetId)}
              >
                <strong>{preset.label}</strong>
                <small>{preset.short}</small>
              </button>
            );
          })}
        </div>
        <p className={styles.presetDetails}><strong>{presetScenarios[activePreset].label} adjustments:</strong> {presetScenarios[activePreset].details}</p>
        <p className={styles.presetNote}>Presets are transparent stress-test examples, not estimates of actual plastic, product, gate-fee or equipment markets. They apply only to the results and exported scenario; compare against locally verified data before relying on any output.</p>
      </div>

      <section className={styles.sensitivityPanel} aria-labelledby="pyrolysis-sensitivity-title">
        <div className={styles.sensitivityHeading}>
          <div><p className={styles.panelLabel}>TWO-FACTOR SENSITIVITY</p><h5 id="pyrolysis-sensitivity-title">CAPEX and gate-fee effect on payback.</h5></div>
          <p>Enter the change sizes to build a 3 × 3 table. It changes only CAPEX and gate-fee receipt from the selected scenario; all other assumptions stay fixed.</p>
        </div>
        <div className={styles.sensitivityControls}>
          <label>
            <span>CAPEX change either side of base</span>
            <small>Percent · 0–90</small>
            <input type="number" min="0.01" max="90" step="any" inputMode="decimal" value={sensitivitySteps.capexChangePercent} name="capexChangePercent" onChange={updateSensitivity} aria-label="CAPEX sensitivity percentage" />
          </label>
          <label>
            <span>Gate-fee step either side of base</span>
            <small>KES / input tonne</small>
            <input type="number" min="0.01" step="any" inputMode="decimal" value={sensitivitySteps.gateFeeStepPerTonne} name="gateFeeStepPerTonne" onChange={updateSensitivity} aria-label="Gate fee sensitivity step in Kenyan shillings per input tonne" />
          </label>
        </div>
        <div className={styles.sensitivityTableWrap}>
          {sensitivityStatus === 'needs-baseline' && <p className={styles.sensitivityMessage}>Enter a complete, valid baseline to calculate sensitivity.</p>}
          {sensitivityStatus === 'needs-steps' && <p className={styles.sensitivityMessage}>Enter a positive CAPEX percentage and gate-fee step to generate the payback table.</p>}
          {sensitivityStatus === 'invalid' && <p className={styles.sensitivityMessage} role="alert">Use a CAPEX change above 0% and no greater than 90%, plus a positive gate-fee step.</p>}
          {sensitivityTable && (
            <table className={styles.sensitivityTable}>
              <caption>Simple payback at steady state · years</caption>
              <thead>
                <tr>
                  <th scope="col">Gate fee / CAPEX</th>
                  <th scope="col">−{sensitivityTable.capexChangePercent}%<small>{formatKes(sensitivityTable.capexValues[0])}</small></th>
                  <th scope="col">Baseline<small>{formatKes(sensitivityTable.capexValues[1])}</small></th>
                  <th scope="col">+{sensitivityTable.capexChangePercent}%<small>{formatKes(sensitivityTable.capexValues[2])}</small></th>
                </tr>
              </thead>
              <tbody>
                {sensitivityTable.gateFeeValues.map((gateFee, rowIndex) => (
                  <tr key={`${rowIndex}-${gateFee}`}>
                    <th scope="row">{rowIndex === 0 ? 'Lower' : rowIndex === 1 ? 'Baseline' : 'Higher'}<small>{formatKes(gateFee)} / input tonne</small></th>
                    {sensitivityTable.cells[rowIndex].map((cell, columnIndex) => (
                      <td key={`${rowIndex}-${columnIndex}`}>
                        {cell?.simplePaybackYears === null || !cell
                          ? 'Not achieved'
                          : `${yearFormat.format(cell.simplePaybackYears)} y`}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <p className={styles.sensitivityFootnote}>A gate-fee reduction is floored at KES 0 per input tonne. Payback is undiscounted and shown only when the entered case has positive annual operating surplus; this sensitivity is not a feasibility verdict.</p>
      </section>

      <div className={styles.formulaNote}>
        <strong>Formula used</strong>
        <p>Annual operating surplus = product sales + gate-fee receipts − feedstock cost − variable processing cost − environmental, residue and safety cost − fixed annual operating costs. Break-even price covers these stated costs before the exclusions below. Simple payback = installed CAPEX ÷ positive annual operating surplus.</p>
      </div>
      <p className={styles.limitations}>This is not a full project-finance model. It excludes financing, tax, depreciation, working capital, ramp-up, downtime, closure liabilities, contingency, and any costs not entered. Validate inputs with technical studies, supplier quotations, environmental and safety review, and credible off-take evidence before relying on results.</p>
    </section>
  );
}
